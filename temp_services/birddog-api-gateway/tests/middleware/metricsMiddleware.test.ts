import { Request, Response } from 'express';
import { metricsMiddleware } from '../../src/middleware/metricsMiddleware';
import * as metrics from '../../src/utils/metrics';

// Mock metrics module
jest.mock('../../src/utils/metrics', () => ({
  requestCounter: {
    inc: jest.fn(),
  },
  requestDurationHistogram: {
    observe: jest.fn(),
  },
  errorCounter: {
    inc: jest.fn(),
  },
  tracedRequestsCounter: {
    inc: jest.fn(),
  },
}));

describe('Metrics Middleware', () => {
  let mockRequest: Partial<Request>;
  let mockResponse: Partial<Response>;
  let nextFunction: jest.Mock;
  let originalDateNow: () => number;
  
  beforeEach(() => {
    // Store original Date.now to restore later
    originalDateNow = Date.now;
    
    // Mock Date.now to control time
    Date.now = jest.fn(() => 1000); // Start time
    
    // Reset mocks
    jest.clearAllMocks();
    
    // Setup request mock
    mockRequest = {
      method: 'GET',
      path: '/api/test',
      route: { path: '/api/test' },
      headers: {},
      params: {},
    };
    
    // Setup response mock with end method
    mockResponse = {
      statusCode: 200,
      setHeader: jest.fn(),
      getHeader: jest.fn(),
      end: jest.fn().mockImplementation(function(this: any, chunk: any, encoding: any, callback: any) {
        if (callback) callback();
        return this;
      }),
    };
    
    // Setup next function
    nextFunction = jest.fn();
  });
  
  afterEach(() => {
    // Restore original Date.now
    Date.now = originalDateNow;
  });
  
  it('should record metrics for successful requests', () => {
    // Call middleware
    metricsMiddleware(mockRequest as Request, mockResponse as Response, nextFunction);
    
    // Simulate request completion
    Date.now = jest.fn(() => 1200); // 200ms later
    
    // Call the end method
    mockResponse.end!();
    
    // Verify next was called
    expect(nextFunction).toHaveBeenCalled();
    
    // Verify metrics were recorded
    expect(metrics.requestCounter.inc).toHaveBeenCalledWith({
      method: 'GET',
      route: '/api/test',
      status: 200,
    });
    
    expect(metrics.requestDurationHistogram.observe).toHaveBeenCalledWith({
      method: 'GET',
      route: '/api/test',
      status: 200,
    }, 0.2); // 200ms duration
    
    // Error counter should not be called for successful requests
    expect(metrics.errorCounter.inc).not.toHaveBeenCalled();
  });
  
  it('should record metrics for error responses', () => {
    // Set response status to error
    mockResponse.statusCode = 500;
    
    // Call middleware
    metricsMiddleware(mockRequest as Request, mockResponse as Response, nextFunction);
    
    // Simulate request completion
    Date.now = jest.fn(() => 1200); // 200ms later
    
    // Call the end method
    mockResponse.end!();
    
    // Verify next was called
    expect(nextFunction).toHaveBeenCalled();
    
    // Verify metrics were recorded
    expect(metrics.requestCounter.inc).toHaveBeenCalledWith({
      method: 'GET',
      route: '/api/test',
      status: 500,
    });
    
    expect(metrics.requestDurationHistogram.observe).toHaveBeenCalledWith({
      method: 'GET',
      route: '/api/test',
      status: 500,
    }, 0.2); // 200ms duration
    
    // Error counter should be called for 5xx responses
    expect(metrics.errorCounter.inc).toHaveBeenCalledWith({
      method: 'GET',
      route: '/api/test',
      error_type: 'server_error',
      status: 500,
    });
  });
  
  it('should record metrics for client error responses', () => {
    // Set response status to client error
    mockResponse.statusCode = 400;
    
    // Call middleware
    metricsMiddleware(mockRequest as Request, mockResponse as Response, nextFunction);
    
    // Simulate request completion
    Date.now = jest.fn(() => 1200); // 200ms later
    
    // Call the end method
    mockResponse.end!();
    
    // Verify error counter was called with client_error
    expect(metrics.errorCounter.inc).toHaveBeenCalledWith({
      method: 'GET',
      route: '/api/test',
      error_type: 'client_error',
      status: 400,
    });
  });
  
  it('should record traced requests when correlation ID is present', () => {
    // Add correlation ID to request headers
    mockRequest.headers = {
      'x-correlation-id': 'test-correlation-id',
    };
    
    // Call middleware
    metricsMiddleware(mockRequest as Request, mockResponse as Response, nextFunction);
    
    // Simulate request completion
    mockResponse.end!();
    
    // Verify traced requests counter was called
    expect(metrics.tracedRequestsCounter.inc).toHaveBeenCalledWith({
      correlation_id: 'test-correlation-id',
    });
  });
  
  it('should handle requests without route object', () => {
    // Remove route object
    mockRequest.route = undefined;
    
    // Call middleware
    metricsMiddleware(mockRequest as Request, mockResponse as Response, nextFunction);
    
    // Simulate request completion
    mockResponse.end!();
    
    // Verify metrics were recorded with path as fallback
    expect(metrics.requestCounter.inc).toHaveBeenCalledWith({
      method: 'GET',
      route: '/api/test', // path is used when route is unavailable
      status: 200,
    });
  });
});