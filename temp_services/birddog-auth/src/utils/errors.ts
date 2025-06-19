/**
 * Custom error classes for consistent error handling across the service
 * These classes provide standardized error formatting and HTTP status codes
 */

/**
 * Base API Error class
 * All custom errors should extend this class
 */
export class ApiError extends Error {
  status: number;
  code: string;
  
  constructor(message: string, status = 500, code = 'server_error') {
    super(message);
    this.name = this.constructor.name;
    this.status = status;
    this.code = code;
    
    // Maintain proper stack trace in Node.js environments
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, this.constructor);
    }
  }
  
  /**
   * Convert error to a standardized JSON format for API responses
   */
  toJSON() {
    return {
      error: this.code,
      error_description: this.message,
      status: this.status
    };
  }
}

/**
 * Validation Error - 400 Bad Request
 * Used for input validation failures
 */
export class ValidationError extends ApiError {
  constructor(message: string, code = 'validation_error') {
    super(message, 400, code);
  }
}

/**
 * Authentication Error - 401 Unauthorized
 * Used for token validation failures
 */
export class AuthenticationError extends ApiError {
  constructor(message: string, code = 'authentication_error') {
    super(message, 401, code);
  }
}

/**
 * Permission Error - 403 Forbidden
 * Used for authorization failures
 */
export class PermissionError extends ApiError {
  constructor(message: string, code = 'permission_denied') {
    super(message, 403, code);
  }
}

/**
 * Not Found Error - 404 Not Found
 * Used when a requested resource doesn't exist
 */
export class NotFoundError extends ApiError {
  constructor(message: string, code = 'not_found') {
    super(message, 404, code);
  }
}

/**
 * Conflict Error - 409 Conflict
 * Used for resource conflicts
 */
export class ConflictError extends ApiError {
  constructor(message: string, code = 'conflict') {
    super(message, 409, code);
  }
}

/**
 * External Service Error - 502 Bad Gateway
 * Used for errors from external services (Auth0, etc)
 */
export class ExternalServiceError extends ApiError {
  constructor(message: string, code = 'external_service_error', status = 502) {
    super(message, status, code);
  }
}

/**
 * Auth0 Specific Error - Extends External Service Error
 * Used for Auth0-specific error handling
 */
export class Auth0Error extends ExternalServiceError {
  constructor(message: string, code = 'auth0_error', status = 502) {
    super(message, code, status);
  }
  
  /**
   * Create an Auth0Error from an Auth0 API error response
   * @param response - Auth0 error response object
   * @param defaultMessage - Default message if none in response
   */
  static fromAuth0Response(response: any, defaultMessage = 'Auth0 service error'): Auth0Error {
    // Extract Auth0-specific error information if available
    const statusCode = response?.status || 502;
    const errorType = response?.data?.error || 'auth0_error';
    const errorMessage = response?.data?.error_description || defaultMessage;
    
    // Map common Auth0 error types to appropriate HTTP status codes
    let mappedStatus = statusCode;
    let mappedCode = `auth0_${errorType}`;
    
    switch (errorType) {
      case 'invalid_grant':
        mappedStatus = 400;
        // Keeping the auth0_ prefix for consistency in testing
        mappedCode = 'auth0_invalid_grant';
        break;
      case 'access_denied':
        mappedStatus = 403;
        mappedCode = 'auth0_access_denied';
        break;
      case 'unauthorized_client':
        mappedStatus = 401;
        mappedCode = 'auth0_unauthorized_client';
        break;
      case 'invalid_client':
        mappedStatus = 401;
        mappedCode = 'auth0_invalid_client';
        break;
    }
    
    return new Auth0Error(errorMessage, mappedCode, mappedStatus);
  }
}

/**
 * Redis Error - Extends External Service Error
 * Used for Redis-specific error handling
 */
export class RedisError extends ExternalServiceError {
  constructor(message: string, code = 'redis_error', status = 500) {
    super(message, code, status);
  }
}

/**
 * Configuration Error - 500 Internal Server Error
 * Used when there's a configuration issue
 */
export class ConfigurationError extends ApiError {
  constructor(message: string, code = 'configuration_error') {
    super(message, 500, code);
  }
}

/**
 * Rate Limit Error - 429 Too Many Requests
 * Used when a client has sent too many requests
 */
export class RateLimitError extends ApiError {
  constructor(message: string, code = 'rate_limit_exceeded') {
    super(message, 429, code);
  }
}

/**
 * Create an error handler middleware for Express
 * @param logger - Logger instance for error logging
 */
export function createErrorHandler(logger: any) {
  return (err: Error, req: any, res: any, next: any): void => {
    // If the error is one of our custom API errors
    if (err instanceof ApiError) {
      logger.error(`API Error: ${err.message}`, { 
        errorName: err.name,
        errorCode: err.code,
        status: err.status,
        stack: err.stack
      });
      
      const errorJson = err.toJSON();
      
      // Handle validation errors
      if (err instanceof ValidationError) {
        res.status(err.status).json({
          ...errorJson,
          allowed: false, // For permission check endpoints
          success: false  // For token endpoints
        });
        return;
      }
      
      // Handle permission errors
      if (err instanceof PermissionError) {
        res.status(err.status).json({
          ...errorJson,
          allowed: false,
          reason: err.code
        });
        return;
      }
      
      // Handle other API errors
      res.status(err.status).json({
        ...errorJson,
        allowed: false, // For permission check endpoints
        success: false  // For token endpoints
      });
      return;
    }
    
    // Handle JWT unauthorized errors from express-jwt
    if (err.name === 'UnauthorizedError') {
      logger.error(`Authentication Error: ${err.message}`, { error: err.stack });
      
      res.status(401).json({
        error: 'invalid_token',
        error_description: err.message,
        status: 401,
        allowed: false,
        success: false
      });
      return;
    }
    
    // Default error handler for unexpected errors
    logger.error(`Unhandled error: ${err.message}`, { error: err.stack });
    
    res.status(500).json({
      error: 'server_error',
      error_description: 'An unexpected error occurred',
      status: 500,
      allowed: false, // For permission check endpoints
      success: false  // For token endpoints
    });
  };
}

/**
 * Helper function to handle async errors in Express routes
 * @param fn - Async route handler function
 */
export function asyncHandler(fn: Function) {
  return (req: any, res: any, next: any) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}