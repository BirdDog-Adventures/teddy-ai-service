import { Request, Response, NextFunction } from 'express';
import { BirdDogError, ErrorCode } from '../utils/errors';
import { Logger } from '../utils/logger';
import { config } from '../../config';

/**
 * Middleware to protect admin-only endpoints
 * Uses API key authentication for simplicity
 */
export const adminMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  try {
    // Check for admin API key in header or query string
    const apiKey = req.headers['x-admin-api-key'] || req.query.api_key;
    const expectedApiKey = process.env.ADMIN_API_KEY || config.adminApiKey;
    
    // Skip in development if no key is set
    if (config.environment === 'development' && !expectedApiKey) {
      return next();
    }
    
    // Validate API key
    if (!apiKey || apiKey !== expectedApiKey) {
      throw new BirdDogError(
        ErrorCode.AUTHENTICATION_ERROR,
        'Invalid admin API key',
        { context: { path: req.path } }
      );
    }
    
    // API key is valid
    next();
  } catch (error) {
    Logger.warn('Unauthorized admin access attempt', {
      path: req.path,
      ip: req.ip,
      error: error instanceof Error ? error.message : 'Unknown error'
    });
    
    if (error instanceof BirdDogError) {
      return next(error);
    }
    
    return next(new BirdDogError(
      ErrorCode.AUTHENTICATION_ERROR,
      'Admin authentication failed',
      { originalError: error as Error }
    ));
  }
};