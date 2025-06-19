import {
  ApiError,
  ValidationError,
  AuthenticationError,
  PermissionError,
  NotFoundError,
  ConflictError,
  ExternalServiceError,
  Auth0Error,
  RedisError,
  ConfigurationError,
  RateLimitError,
  createErrorHandler
} from '../src/utils/errors';

describe('Custom Error Classes', () => {
  describe('ApiError', () => {
    it('should create an ApiError with default values', () => {
      const error = new ApiError('Test error');
      expect(error.message).toBe('Test error');
      expect(error.name).toBe('ApiError');
      expect(error.status).toBe(500);
      expect(error.code).toBe('server_error');
    });

    it('should create an ApiError with custom values', () => {
      const error = new ApiError('Test error', 400, 'custom_code');
      expect(error.message).toBe('Test error');
      expect(error.status).toBe(400);
      expect(error.code).toBe('custom_code');
    });

    it('should provide a proper JSON representation', () => {
      const error = new ApiError('Test error', 400, 'custom_code');
      const json = error.toJSON();
      
      expect(json).toEqual({
        error: 'custom_code',
        error_description: 'Test error',
        status: 400
      });
    });
  });

  describe('Specific Error Types', () => {
    it('should create a ValidationError with correct default status and code', () => {
      const error = new ValidationError('Invalid input');
      expect(error.message).toBe('Invalid input');
      expect(error.status).toBe(400);
      expect(error.code).toBe('validation_error');
    });

    it('should create an AuthenticationError with correct default status and code', () => {
      const error = new AuthenticationError('Authentication failed');
      expect(error.message).toBe('Authentication failed');
      expect(error.status).toBe(401);
      expect(error.code).toBe('authentication_error');
    });

    it('should create a PermissionError with correct default status and code', () => {
      const error = new PermissionError('Permission denied');
      expect(error.message).toBe('Permission denied');
      expect(error.status).toBe(403);
      expect(error.code).toBe('permission_denied');
    });

    it('should create a NotFoundError with correct default status and code', () => {
      const error = new NotFoundError('Resource not found');
      expect(error.message).toBe('Resource not found');
      expect(error.status).toBe(404);
      expect(error.code).toBe('not_found');
    });

    it('should create a ConflictError with correct default status and code', () => {
      const error = new ConflictError('Resource already exists');
      expect(error.message).toBe('Resource already exists');
      expect(error.status).toBe(409);
      expect(error.code).toBe('conflict');
    });

    it('should create an ExternalServiceError with correct default status and code', () => {
      const error = new ExternalServiceError('External service failed');
      expect(error.message).toBe('External service failed');
      expect(error.status).toBe(502);
      expect(error.code).toBe('external_service_error');
    });

    it('should create a RedisError with correct default status and code', () => {
      const error = new RedisError('Redis connection failed');
      expect(error.message).toBe('Redis connection failed');
      expect(error.status).toBe(500);
      expect(error.code).toBe('redis_error');
    });

    it('should create a ConfigurationError with correct default status and code', () => {
      const error = new ConfigurationError('Invalid configuration');
      expect(error.message).toBe('Invalid configuration');
      expect(error.status).toBe(500);
      expect(error.code).toBe('configuration_error');
    });

    it('should create a RateLimitError with correct default status and code', () => {
      const error = new RateLimitError('Rate limit exceeded');
      expect(error.message).toBe('Rate limit exceeded');
      expect(error.status).toBe(429);
      expect(error.code).toBe('rate_limit_exceeded');
    });
  });

  describe('Auth0Error', () => {
    it('should create an Auth0Error with default values', () => {
      const error = new Auth0Error('Auth0 service error');
      expect(error.message).toBe('Auth0 service error');
      expect(error.status).toBe(502);
      expect(error.code).toBe('auth0_error');
    });

    it('should create an Auth0Error with custom values', () => {
      const error = new Auth0Error('Auth0 service error', 'custom_auth0_error', 400);
      expect(error.message).toBe('Auth0 service error');
      expect(error.status).toBe(400);
      expect(error.code).toBe('custom_auth0_error');
    });

    it('should properly create error from Auth0 response with invalid_grant', () => {
      const response = {
        status: 400,
        data: {
          error: 'invalid_grant',
          error_description: 'Invalid refresh token'
        }
      };

      const error = Auth0Error.fromAuth0Response(response);
      expect(error.message).toBe('Invalid refresh token');
      expect(error.status).toBe(400);
      expect(error.code).toBe('auth0_invalid_grant');
    });

    it('should properly create error from Auth0 response with access_denied', () => {
      const response = {
        status: 403,
        data: {
          error: 'access_denied',
          error_description: 'Access denied'
        }
      };

      const error = Auth0Error.fromAuth0Response(response);
      expect(error.message).toBe('Access denied');
      expect(error.status).toBe(403);
      expect(error.code).toBe('auth0_access_denied');
    });

    it('should use default message when response has no error description', () => {
      const response = {
        status: 400,
        data: {
          error: 'invalid_request'
        }
      };

      const error = Auth0Error.fromAuth0Response(response, 'Default error message');
      expect(error.message).toBe('Default error message');
      expect(error.status).toBe(400);
      expect(error.code).toBe('auth0_invalid_request');
    });
  });

  describe('Error Handler', () => {
    let mockLogger: any;
    let mockRequest: any;
    let mockResponse: any;
    let mockNext: any;
    let errorHandler: any;

    beforeEach(() => {
      mockLogger = {
        error: jest.fn()
      };
      
      mockRequest = {};
      
      mockResponse = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn()
      };
      
      mockNext = jest.fn();
      
      errorHandler = createErrorHandler(mockLogger);
    });

    it('should handle ApiError properly', () => {
      const error = new ApiError('Test error', 400, 'test_error');
      
      errorHandler(error, mockRequest, mockResponse, mockNext);
      
      expect(mockLogger.error).toHaveBeenCalled();
      expect(mockResponse.status).toHaveBeenCalledWith(400);
      expect(mockResponse.json).toHaveBeenCalledWith({
        error: 'test_error',
        error_description: 'Test error',
        status: 400,
        allowed: false,
        success: false
      });
    });

    it('should handle UnauthorizedError properly', () => {
      const error = new Error('Invalid token');
      error.name = 'UnauthorizedError';
      
      errorHandler(error, mockRequest, mockResponse, mockNext);
      
      expect(mockLogger.error).toHaveBeenCalled();
      expect(mockResponse.status).toHaveBeenCalledWith(401);
      expect(mockResponse.json).toHaveBeenCalledWith({
        error: 'invalid_token',
        error_description: 'Invalid token',
        status: 401,
        allowed: false,
        success: false
      });
    });

    it('should handle unexpected errors properly', () => {
      const error = new Error('Unexpected error');
      
      errorHandler(error, mockRequest, mockResponse, mockNext);
      
      expect(mockLogger.error).toHaveBeenCalled();
      expect(mockResponse.status).toHaveBeenCalledWith(500);
      expect(mockResponse.json).toHaveBeenCalledWith({
        error: 'server_error',
        error_description: 'An unexpected error occurred',
        status: 500,
        allowed: false,
        success: false
      });
    });
    
    it('should handle ValidationError properly', () => {
      const error = new ValidationError('Invalid input', 'validation_error');
      
      errorHandler(error, mockRequest, mockResponse, mockNext);
      
      expect(mockLogger.error).toHaveBeenCalled();
      expect(mockResponse.status).toHaveBeenCalledWith(400);
      expect(mockResponse.json).toHaveBeenCalledWith({
        error: 'validation_error',
        error_description: 'Invalid input',
        status: 400,
        allowed: false,
        success: false
      });
    });
    
    it('should handle PermissionError properly', () => {
      const error = new PermissionError('Permission denied', 'insufficient_permissions');
      
      errorHandler(error, mockRequest, mockResponse, mockNext);
      
      expect(mockLogger.error).toHaveBeenCalled();
      expect(mockResponse.status).toHaveBeenCalledWith(403);
      expect(mockResponse.json).toHaveBeenCalledWith({
        error: 'insufficient_permissions',
        error_description: 'Permission denied',
        status: 403,
        allowed: false,
        reason: 'insufficient_permissions'
      });
    });
  });
});