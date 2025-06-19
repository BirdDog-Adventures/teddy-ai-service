import { Request, Response, NextFunction } from 'express';
import { v4 as uuidv4 } from 'uuid';

/**
 * Middleware to assign a unique request ID to each incoming request
 * This should be one of the first middleware in the chain to ensure
 * request IDs are available throughout the request lifecycle.
 */
export const requestIdMiddleware = (req: Request, res: Response, next: NextFunction): void => {
  // Generate a unique ID for this request if not already present
  // Format: req-{uuid}
  const requestId = `req-${uuidv4()}`;
  req.id = requestId;
  
  // Add the request ID to response headers for client-side correlation
  res.set('x-request-id', requestId);
  
  // Store start time for performance tracking
  req.startTime = Date.now();
  
  next();
};