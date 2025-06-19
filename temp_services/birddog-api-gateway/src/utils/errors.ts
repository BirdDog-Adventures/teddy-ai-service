// Re-export ErrorCode from types
import { ErrorCode } from '../types';
export { ErrorCode };

// Map error codes to HTTP status codes
export const ErrorHttpStatusMap: Record<ErrorCode, number> = {
  [ErrorCode.VALIDATION_ERROR]: 400,
  [ErrorCode.INVALID_REQUEST]: 400,
  [ErrorCode.SCHEMA_ERROR]: 400,

  [ErrorCode.ROUTING_ERROR]: 404,
  [ErrorCode.REQUEST_TIMEOUT]: 504,
  [ErrorCode.SERVICE_UNAVAILABLE]: 503,
  [ErrorCode.CIRCUIT_OPEN]: 503,

  [ErrorCode.AUTHENTICATION_ERROR]: 401,
  [ErrorCode.AUTHORIZATION_ERROR]: 403,
  [ErrorCode.TOKEN_VALIDATION_ERROR]: 401,
  [ErrorCode.RATE_LIMIT_EXCEEDED]: 429,

  [ErrorCode.DEPENDENCY_ERROR]: 502,
  [ErrorCode.INTEGRATION_ERROR]: 502,

  [ErrorCode.CONFIGURATION_ERROR]: 500,
  [ErrorCode.RUNTIME_ERROR]: 500,

  [ErrorCode.UNKNOWN_ERROR]: 500
};

export class BirdDogError extends Error {
  code: ErrorCode;
  context?: Record<string, any>;
  originalError?: Error;
  httpStatus: number;

  constructor(
    code: ErrorCode,
    message: string,
    options?: {
      context?: Record<string, any>;
      originalError?: Error | unknown;
    }
  ) {
    super(message);
    this.name = 'BirdDogError';
    this.code = code;
    this.context = options?.context;

    // Store original error if provided
    if (options?.originalError instanceof Error) {
      this.originalError = options.originalError;
    }

    // Map error code to HTTP status
    this.httpStatus = ErrorHttpStatusMap[code] || 500;

    // Capture stack trace
    Error.captureStackTrace(this, this.constructor);
  }

  toJSON(): Record<string, any> {
    return {
      success: false,
      code: this.code,
      message: this.message,
      status: this.httpStatus,
      timestamp: new Date().toISOString(),
      ...(this.context && { context: this.context })
    };
  }
}