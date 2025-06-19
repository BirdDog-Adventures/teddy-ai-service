import { Request, Response, NextFunction } from 'express';
import { circuitBreakerMiddleware, circuitBreakerResponseHandler } from '../../src/middleware/circuitBreakerMiddleware';
import { getCircuitBreaker } from '../../src/services/circuitBreakerService';
import { ServiceState } from '../../src/types';
import { BirdDogError, ErrorCode } from '../../src/utils/errors';

// Mock Redis service
jest.mock('../../src/services/redisService', () => ({
  getRedisClient: jest.fn().mockReturnValue({}), // Mock a valid Redis client
  hgetall: jest.fn(),
  hmset: jest.fn(),
}));

// Mock logger
jest.mock('../../src/utils/logger', () => ({
  Logger: {
    debug: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn()
  }
}));

// Mock config for tests
jest.mock('../../config', () => ({
  environment: 'test',
  logging: {
    level: 'error'
  }
}));

// Mock circuit breaker metrics
jest.mock('../../src/utils/metrics', () => ({
  circuitStateGauge: { set: jest.fn() },
  shortCircuitedRequestsCounter: { inc: jest.fn() },
  circuitTripsCounter: { inc: jest.fn() },
  serviceFailuresCounter: { inc: jest.fn() },
  serviceSuccessesCounter: { inc: jest.fn() },
}));

// Mock circuit breaker service
jest.mock('../../src/services/circuitBreakerService', () => ({
  getCircuitBreaker: jest.fn().mockReturnValue({
    getState: jest.fn(),
    recordSuccess: jest.fn().mockResolvedValue(undefined),
    recordFailure: jest.fn().mockResolvedValue(undefined),
  }),
}));

describe('Circuit Breaker Middleware', () => {
  let mockRequest: Partial<Request>;
  let mockResponse: Partial<Response>;
  let nextFunction: jest.Mock;
  let mockCircuitBreaker: any;

  beforeEach(() => {
    mockRequest = {
      path: '/api/v1/test',
      route: { path: '/api/v1/test' },
    };
    
    mockResponse = {
      set: jest.fn().mockReturnThis(),
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
      end: jest.fn(),
      statusCode: 200,
    };
    
    nextFunction = jest.fn();
    
    mockCircuitBreaker = {
      getState: jest.fn(),
      recordSuccess: jest.fn().mockResolvedValue(undefined),
      recordFailure: jest.fn().mockResolvedValue(undefined),
    };
    
    (getCircuitBreaker as jest.Mock).mockReturnValue(mockCircuitBreaker);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('circuitBreakerMiddleware', () => {
    it('should allow requests when circuit is CLOSED', async () => {
      const routeConfig = {
        path: '/api/v1/test/*',
        service: 'test-service',
        port: 80,
        circuitBreaker: {
          enabled: true,
        },
      };
      
      mockCircuitBreaker.getState.mockResolvedValue(ServiceState.CLOSED);
      
      await circuitBreakerMiddleware(routeConfig)(
        mockRequest as Request,
        mockResponse as Response,
        nextFunction
      );
      
      expect(mockResponse.set).toHaveBeenCalledWith('X-Circuit-State', ServiceState.CLOSED);
      expect(nextFunction).toHaveBeenCalled();
      expect(mockRequest.circuitBreaker).toBe(mockCircuitBreaker);
    });

    it('should allow requests when circuit is HALF_OPEN', async () => {
      const routeConfig = {
        path: '/api/v1/test/*',
        service: 'test-service',
        port: 80,
        circuitBreaker: {
          enabled: true,
        },
      };
      
      mockCircuitBreaker.getState.mockResolvedValue(ServiceState.HALF_OPEN);
      
      await circuitBreakerMiddleware(routeConfig)(
        mockRequest as Request,
        mockResponse as Response,
        nextFunction
      );
      
      expect(mockResponse.set).toHaveBeenCalledWith('X-Circuit-State', ServiceState.HALF_OPEN);
      expect(nextFunction).toHaveBeenCalled();
      expect(mockRequest.circuitBreaker).toBe(mockCircuitBreaker);
    });

    it('should block requests when circuit is OPEN', async () => {
      const routeConfig = {
        path: '/api/v1/test/*',
        service: 'test-service',
        port: 80,
        circuitBreaker: {
          enabled: true,
        },
      };
      
      mockCircuitBreaker.getState.mockResolvedValue(ServiceState.OPEN);
      
      // The middleware now catches errors instead of letting them propagate
      await circuitBreakerMiddleware(routeConfig)(
        mockRequest as Request,
        mockResponse as Response,
        nextFunction
      );
      
      expect(mockResponse.set).toHaveBeenCalledWith('X-Circuit-State', ServiceState.OPEN);
      expect(nextFunction).not.toHaveBeenCalled(); // Should not call next when circuit is open
    });

    it('should skip circuit breaker if disabled in route config', async () => {
      const routeConfig = {
        path: '/api/v1/test/*',
        service: 'test-service',
        port: 80,
        circuitBreaker: false,
      };
      
      await circuitBreakerMiddleware(routeConfig)(
        mockRequest as Request,
        mockResponse as Response,
        nextFunction
      );
      
      expect(getCircuitBreaker).not.toHaveBeenCalled();
      expect(nextFunction).toHaveBeenCalled();
    });

    it('should allow requests if circuit breaker fails', async () => {
      const routeConfig = {
        path: '/api/v1/test/*',
        service: 'test-service',
        port: 80,
        circuitBreaker: {
          enabled: true,
        },
      };
      
      mockCircuitBreaker.getState.mockRejectedValue(new Error('Redis error'));
      
      await circuitBreakerMiddleware(routeConfig)(
        mockRequest as Request,
        mockResponse as Response,
        nextFunction
      );
      
      expect(nextFunction).toHaveBeenCalled();
      expect(mockRequest.circuitBreaker).toBe(mockCircuitBreaker);
    });
  });

  describe('circuitBreakerResponseHandler', () => {
    it('should record success on 2xx responses', () => {
      mockRequest.circuitBreaker = mockCircuitBreaker;
      mockResponse.statusCode = 200;
      
      const originalEnd = jest.fn().mockReturnValue('original result');
      mockResponse.end = originalEnd;
      
      circuitBreakerResponseHandler()(
        mockRequest as Request,
        mockResponse as Response,
        nextFunction
      );
      
      // Call the wrapped end method
      const result = mockResponse.end();
      
      expect(mockCircuitBreaker.recordSuccess).toHaveBeenCalled();
      expect(mockCircuitBreaker.recordFailure).not.toHaveBeenCalled();
      expect(result).toBe('original result');
      expect(nextFunction).toHaveBeenCalled();
    });

    it('should record failure on 5xx responses', () => {
      mockRequest = {
        ...mockRequest,
        circuitBreaker: mockCircuitBreaker,
        path: '/test',
        route: { path: '/test' }
      };
      mockResponse.statusCode = 500;
      
      // Set up mock for getState() to support new implementation
      mockCircuitBreaker.getState = jest.fn().mockResolvedValue(ServiceState.CLOSED);
      
      const originalEnd = jest.fn().mockReturnValue('original result');
      mockResponse.end = originalEnd;
      
      circuitBreakerResponseHandler()(
        mockRequest as Request,
        mockResponse as Response,
        nextFunction
      );
      
      // Call the wrapped end method
      const result = mockResponse.end();
      
      expect(mockCircuitBreaker.recordSuccess).not.toHaveBeenCalled();
      expect(mockCircuitBreaker.recordFailure).toHaveBeenCalled();
      expect(result).toBe('original result');
      expect(nextFunction).toHaveBeenCalled();
    });

    it('should pass through when no circuit breaker is attached', () => {
      mockRequest.circuitBreaker = undefined;
      
      circuitBreakerResponseHandler()(
        mockRequest as Request,
        mockResponse as Response,
        nextFunction
      );
      
      expect(mockCircuitBreaker.recordSuccess).not.toHaveBeenCalled();
      expect(mockCircuitBreaker.recordFailure).not.toHaveBeenCalled();
      expect(nextFunction).toHaveBeenCalled();
    });
  });
});