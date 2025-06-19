import { Request, Response, NextFunction } from 'express';
import { BirdDogError, ErrorCode } from '../utils/errors';
import { Logger } from '../utils/logger';
import { isDevelopment } from '../../config';

export const errorMiddleware = (
  error: Error,
  req: Request,
  res: Response,
  next: NextFunction
): Response | void => {
  // Log the error
  const logData = {
    path: req.path,
    method: req.method,
    error: error.message,
    stack: isDevelopment() ? error.stack : undefined
  };

  if (req.logger) {
    req.logger.error('Request error', logData);
  } else {
    Logger.error('Request error', logData);
  }

  // Check if it's our custom error type
  if (error instanceof BirdDogError) {
    // Add additional context for circuit breaker errors
    if (error.code === ErrorCode.CIRCUIT_OPEN) {
      const errorResponse = error.toJSON();
      errorResponse.retryAfter = 30; // Suggest retry after 30 seconds
      
      // Add Retry-After header as per HTTP standards
      res.set('Retry-After', '30');
      
      return res.status(error.httpStatus).json(errorResponse);
    }
    
    return res.status(error.httpStatus).json(error.toJSON());
  }

  // Handle specific known error types
  if (error.name === 'SyntaxError') {
    const badRequestError = new BirdDogError(
      ErrorCode.VALIDATION_ERROR,
      'Invalid JSON in request body',
      { originalError: error }
    );

    return res.status(400).json(badRequestError.toJSON());
  }

  if (error.name === 'URIError') {
    const badRequestError = new BirdDogError(
      ErrorCode.VALIDATION_ERROR,
      'Invalid URI in request',
      { originalError: error }
    );

    return res.status(400).json(badRequestError.toJSON());
  }

  // Handle timeout errors
  if (error.name === 'TimeoutError' || error.message?.includes('timeout')) {
    const timeoutError = new BirdDogError(
      ErrorCode.REQUEST_TIMEOUT,
      'Request to service timed out',
      { originalError: error }
    );

    return res.status(504).json(timeoutError.toJSON());
  }

  // Generic error handler for unhandled errors
  const genericError = new BirdDogError(
    ErrorCode.UNKNOWN_ERROR,
    isDevelopment() ? error.message : 'An unexpected error occurred',
    { originalError: error }
  );

  return res.status(500).json(genericError.toJSON());
};