import { Request, Response, NextFunction } from 'express';
import { routingMiddleware } from '../../src/middleware/routingMiddleware';
import { findMatchingRoute } from '../../src/routes/routeConfig';
import { HttpClient } from '../../src/utils/httpClient';
import { ErrorCode } from '../../src/utils/errors';

// Mock dependencies
jest.mock('../../src/routes/routeConfig', () => ({
  findMatchingRoute: jest.fn()
}));

jest.mock('../../src/utils/httpClient', () => {
  return {
    HttpClient: jest.fn().mockImplementation(() => {
      return {
        request: jest.fn()
      };
    })
  };
});

describe('routingMiddleware', () => {
  let req: Partial<Request>;
  let res: Partial<Response>;
  let next: jest.Mock<NextFunction>;
  let mockRequest: jest.Mock;
  let mockHttpClient: jest.Mock;

  beforeEach(() => {
    req = {
      path: '/api/v1/test',
      method: 'GET',
      body: {},
      query: {},
      headers: {},
      logger: {
        info: jest.fn(),
        error: jest.fn(),
        debug: jest.fn(),
        warn: jest.fn()
      }
    };
    
    res = {
      status: jest.fn().mockReturnThis(),
      set: jest.fn().mockReturnThis(),
      send: jest.fn().mockReturnThis()
    };
    
    next = jest.fn();
    
    // Reset mocks
    (findMatchingRoute as jest.Mock).mockReset();
    mockHttpClient = HttpClient as jest.Mock;
    mockRequest = jest.fn();
    mockHttpClient.mockImplementation(() => {
      return {
        request: mockRequest
      };
    });
  });

  it('should forward requests to the correct service', async () => {
    // Mock route
    const mockRoute = {
      path: '/api/v1/test',
      service: 'test-service',
      port: 8080,
      timeout: 5000
    };
    
    (findMatchingRoute as jest.Mock).mockReturnValue(mockRoute);
    
    // Mock successful response
    const mockResponse = {
      status: 200,
      headers: { 'content-type': 'application/json' },
      data: { success: true },
      duration: 100
    };
    
    mockRequest.mockResolvedValue(mockResponse);
    
    // Call middleware
    await routingMiddleware(req as Request, res as Response, next);
    
    // Verify route was found and request was made
    expect(findMatchingRoute).toHaveBeenCalledWith(req.path);
    expect(mockHttpClient).toHaveBeenCalledWith(expect.objectContaining({
      baseURL: 'http://test-service:8080',
      timeout: 5000
    }));
    
    // Verify response was sent
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.set).toHaveBeenCalledWith({ 'content-type': 'application/json' });
    expect(res.send).toHaveBeenCalledWith({ success: true });
    
    // Verify logger was called
    expect(req.logger?.info).toHaveBeenCalledWith('Request forwarded successfully', expect.any(Object));
  });

  it('should pass retry configuration to HttpClient when enabled', async () => {
    // Mock route with retry config
    const mockRoute = {
      path: '/api/v1/test',
      service: 'test-service',
      port: 8080,
      timeout: 5000,
      retry: {
        attempts: 3,
        methods: ['GET']
      }
    };
    
    (findMatchingRoute as jest.Mock).mockReturnValue(mockRoute);
    
    // Mock successful response
    const mockResponse = {
      status: 200,
      headers: {},
      data: {},
      duration: 100,
      retries: 2 // Request was retried 2 times
    };
    
    mockRequest.mockResolvedValue(mockResponse);
    
    // Call middleware
    await routingMiddleware(req as Request, res as Response, next);
    
    // Verify HttpClient was created with retry config
    expect(mockHttpClient).toHaveBeenCalledWith(expect.objectContaining({
      baseURL: 'http://test-service:8080',
      timeout: 5000,
      retry: {
        attempts: 3,
        methods: ['GET']
      }
    }));
    
    // Verify logger was called with retry info
    expect(req.logger?.info).toHaveBeenCalledWith('Request retried successfully', expect.objectContaining({
      retries: 2
    }));
  });

  it('should handle errors and pass them to the next middleware', async () => {
    // Mock route
    const mockRoute = {
      path: '/api/v1/test',
      service: 'test-service',
      port: 8080
    };
    
    (findMatchingRoute as jest.Mock).mockReturnValue(mockRoute);
    
    // Mock error
    const error = new Error('Connection failed');
    mockRequest.mockRejectedValue(error);
    
    // Call middleware
    await routingMiddleware(req as Request, res as Response, next);
    
    // Verify next was called with error
    expect(next).toHaveBeenCalledWith(expect.objectContaining({
      code: ErrorCode.SERVICE_UNAVAILABLE,
      message: 'Error connecting to the service'
    }));

    // Reset for timeout test
    next.mockReset();
    const timeoutError: any = new Error('Timeout');
    timeoutError.timeout = true;
    mockRequest.mockRejectedValue(timeoutError);
    
    // Call middleware again
    await routingMiddleware(req as Request, res as Response, next);
    
    // Verify next was called with timeout error
    expect(next).toHaveBeenCalledWith(expect.objectContaining({
      code: ErrorCode.REQUEST_TIMEOUT,
      message: 'The service took too long to respond'
    }));
  });

  it('should handle case when no route is found', async () => {
    // Mock no route found
    (findMatchingRoute as jest.Mock).mockReturnValue(undefined);
    
    // Call middleware
    await routingMiddleware(req as Request, res as Response, next);
    
    // Verify next was called with routing error
    expect(next).toHaveBeenCalledWith(expect.objectContaining({
      code: ErrorCode.ROUTING_ERROR,
      message: 'The requested API endpoint does not exist'
    }));
  });
});