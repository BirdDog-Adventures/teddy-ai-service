import { Request, Response, NextFunction } from 'express';
import { 
  requestCounter, 
  requestDurationHistogram, 
  errorCounter,
  tracedRequestsCounter
} from '../utils/metrics';

/**
 * Middleware to collect metrics for all API requests
 */
export const metricsMiddleware = (req: Request, res: Response, next: NextFunction): void => {
  // Capture start time
  const startTime = Date.now();
  
  // Store original end method
  const originalEnd = res.end;
  
  // Override end method to capture metrics before response is sent
  // @ts-ignore - Typescript has issues with the exact type signature of Response.end
  res.end = function(...args: any[]): any {
    // Calculate duration in seconds
    const duration = (Date.now() - startTime) / 1000;
    
    // Get route path (or use the URL if no route match was found)
    let route = req.route?.path || req.path || 'unknown';
    
    // For parameterized routes like /users/:id, we want to capture just the pattern
    // not the specific ID value to avoid high cardinality metrics
    if (req.route && req.params) {
      route = req.route.path;
    }
    
    // Increment request counter
    requestCounter.inc({
      method: req.method,
      route,
      status: res.statusCode
    });
    
    // Record request duration
    requestDurationHistogram.observe({
      method: req.method,
      route,
      status: res.statusCode
    }, duration);
    
    // For error responses, add to error counter
    if (res.statusCode >= 400) {
      let errorType = 'client_error';
      if (res.statusCode >= 500) {
        errorType = 'server_error';
      }
      
      errorCounter.inc({
        method: req.method,
        route,
        error_type: errorType,
        status: res.statusCode
      });
    }
    
    // Increment traced requests counter if we have a correlation ID
    if (req.headers['x-correlation-id']) {
      tracedRequestsCounter.inc({
        correlation_id: req.headers['x-correlation-id'] as string
      });
    }
    
    // Call original end method
    // @ts-ignore - Typescript has issues with the exact type signature of Response.end
    return originalEnd.apply(this, args);
  };
  
  next();
};