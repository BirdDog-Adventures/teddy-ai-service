import { Request, Response } from 'express';
import { rateLimitMiddleware } from '../../src/middleware/rateLimitMiddleware';
import { RouteConfig } from '../../src/routes/routeConfig';
import { ErrorCode } from '../../src/utils/errors';
import * as redisService from '../../src/services/redisService';

// Mock Redis service
jest.mock('../../src/services/redisService', () => ({
  getRedisClient: jest.fn(),
}));

// Mock logger to prevent console output during tests
jest.mock('../../src/utils/logger', () => ({
  Logger: {
    error: jest.fn(),
    warn: jest.fn(),
    info: jest.fn(),
    debug: jest.fn(),
  },
  requestLoggingMiddleware: jest.fn().mockImplementation((req, res, next) => next()),
}));

// Mock metrics and registerMetric function
jest.mock('../../src/utils/metrics', () => ({
  rateLimitedRequestsCounter: {
    inc: jest.fn(),
  },
  registerMetric: jest.fn().mockImplementation(metric => metric),
}));

describe('Rate Limit Middleware', () => {
  let mockRequest: Partial<Request>;
  let mockResponse: Partial<Response>;
  let nextFunction: jest.Mock;
  let mockRedisClient: any;
  
  beforeEach(() => {
    // Reset mocks
    jest.clearAllMocks();
    
    // Setup request mock
    mockRequest = {
      path: '/api/test',
      headers: {
        'x-forwarded-for': '192.168.1.1',
      },
      socket: {
        remoteAddress: '192.168.1.1',
      } as any, // Cast to any to fix typescript errors with Socket
      user: {
        'https://birddogit.com/user_id': 'test-user-id',
      },
    };
    
    // Setup response mock
    mockResponse = {
      setHeader: jest.fn(),
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
    };
    
    // Setup next function
    nextFunction = jest.fn();
    
    // Setup Redis client mock
    mockRedisClient = {
      eval: jest.fn(),
    };
  });
  
  it('should skip rate limiting if not configured for route', async () => {
    const routeConfig: RouteConfig = {
      path: '/api/test/*',
      service: 'test-service',
      port: 80,
      // No rate limit config
    };
    
    await rateLimitMiddleware(routeConfig)(
      mockRequest as Request,
      mockResponse as Response,
      nextFunction
    );
    
    expect(nextFunction).toHaveBeenCalled();
    expect(mockResponse.setHeader).not.toHaveBeenCalled();
  });
  
  it('should skip rate limiting if Redis is unavailable', async () => {
    const routeConfig: RouteConfig = {
      path: '/api/test/*',
      service: 'test-service',
      port: 80,
      rateLimit: {
        requestsPerMinute: 60,
        burstSize: 10,
      },
    };
    
    // Mock Redis client as unavailable
    (redisService.getRedisClient as jest.Mock).mockReturnValue(null);
    
    await rateLimitMiddleware(routeConfig)(
      mockRequest as Request,
      mockResponse as Response,
      nextFunction
    );
    
    expect(nextFunction).toHaveBeenCalled();
    expect(mockResponse.setHeader).not.toHaveBeenCalled();
  });
  
  it('should allow request if under rate limit', async () => {
    const routeConfig: RouteConfig = {
      path: '/api/test/*',
      service: 'test-service',
      port: 80,
      rateLimit: {
        requestsPerMinute: 60,
        burstSize: 10,
      },
    };
    
    // Mock Redis client and eval result (1 = allowed, 9 = remaining, 0 = reset seconds, 10 = capacity)
    (redisService.getRedisClient as jest.Mock).mockReturnValue(mockRedisClient);
    mockRedisClient.eval.mockResolvedValue([1, 9, 0, 10]);
    
    await rateLimitMiddleware(routeConfig)(
      mockRequest as Request,
      mockResponse as Response,
      nextFunction
    );
    
    // Verify Redis eval was called with correct args
    expect(mockRedisClient.eval).toHaveBeenCalled();
    
    // Verify headers were set
    expect(mockResponse.setHeader).toHaveBeenCalledWith('X-RateLimit-Limit', '10');
    expect(mockResponse.setHeader).toHaveBeenCalledWith('X-RateLimit-Remaining', '9');
    expect(mockResponse.setHeader).toHaveBeenCalledWith('X-RateLimit-Reset', expect.any(String));
    
    // Verify next was called (request allowed)
    expect(nextFunction).toHaveBeenCalled();
  });
  
  it('should block request if rate limit exceeded', async () => {
    const routeConfig: RouteConfig = {
      path: '/api/test/*',
      service: 'test-service',
      port: 80,
      rateLimit: {
        requestsPerMinute: 60,
        burstSize: 10,
      },
    };
    
    // Mock Redis client and eval result (0 = not allowed, 0 = remaining, 60 = reset seconds, 10 = capacity)
    (redisService.getRedisClient as jest.Mock).mockReturnValue(mockRedisClient);
    mockRedisClient.eval.mockResolvedValue([0, 0, 60, 10]);
    
    await rateLimitMiddleware(routeConfig)(
      mockRequest as Request,
      mockResponse as Response,
      nextFunction
    );
    
    // Verify Redis eval was called
    expect(mockRedisClient.eval).toHaveBeenCalled();
    
    // Verify headers were set
    expect(mockResponse.setHeader).toHaveBeenCalledWith('X-RateLimit-Limit', '10');
    expect(mockResponse.setHeader).toHaveBeenCalledWith('X-RateLimit-Remaining', '0');
    expect(mockResponse.setHeader).toHaveBeenCalledWith('X-RateLimit-Reset', expect.any(String));
    
    // Verify next was called with error
    expect(nextFunction).toHaveBeenCalledWith(
      expect.objectContaining({
        code: ErrorCode.RATE_LIMIT_EXCEEDED,
        message: 'Rate limit exceeded',
      })
    );
  });
  
  it('should handle Redis errors gracefully', async () => {
    const routeConfig: RouteConfig = {
      path: '/api/test/*',
      service: 'test-service',
      port: 80,
      rateLimit: {
        requestsPerMinute: 60,
        burstSize: 10,
      },
    };
    
    // Mock Redis client that throws an error
    (redisService.getRedisClient as jest.Mock).mockReturnValue(mockRedisClient);
    mockRedisClient.eval.mockRejectedValue(new Error('Redis connection error'));
    
    await rateLimitMiddleware(routeConfig)(
      mockRequest as Request,
      mockResponse as Response,
      nextFunction
    );
    
    // Verify next was called with error
    expect(nextFunction).toHaveBeenCalledWith(
      expect.objectContaining({
        code: ErrorCode.RATE_LIMIT_EXCEEDED,
        message: 'Rate limit check failed',
      })
    );
  });
  
  it('should use IP address if user is not authenticated', async () => {
    const routeConfig: RouteConfig = {
      path: '/api/test/*',
      service: 'test-service',
      port: 80,
      rateLimit: {
        requestsPerMinute: 60,
        burstSize: 10,
      },
    };
    
    // Remove user from request
    mockRequest.user = undefined;
    
    // Mock Redis client and eval result
    (redisService.getRedisClient as jest.Mock).mockReturnValue(mockRedisClient);
    mockRedisClient.eval.mockResolvedValue([1, 9, 0, 10]);
    
    await rateLimitMiddleware(routeConfig)(
      mockRequest as Request,
      mockResponse as Response,
      nextFunction
    );
    
    // Verify Redis eval was called with the correct signature and a key containing the IP
    expect(mockRedisClient.eval).toHaveBeenCalledWith(
      expect.any(String), // Lua script
      expect.arrayContaining([expect.stringContaining('192.168.1.1')]), // Keys array containing the IP-based key
      expect.any(Array) // Arguments array
    );
    
    // Verify next was called (request allowed)
    expect(nextFunction).toHaveBeenCalled();
  });
});
