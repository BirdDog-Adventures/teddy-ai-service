import { Request, Response, NextFunction } from 'express';
import { RouteConfig } from '../routes/routeConfig';
import { getCircuitBreaker } from '../services/circuitBreakerService';
import { ServiceState } from '../types';
import { BirdDogError, ErrorCode } from '../utils/errors';
import { Logger } from '../utils/logger';
import { config } from '../../config';
import { getRedisClient } from '../services/redisService';
import { 
  circuitStateGauge, 
  shortCircuitedRequestsCounter, 
  circuitTripsCounter,
  serviceFailuresCounter,
  serviceSuccessesCounter
} from '../utils/metrics';

/**
 * Circuit breaker middleware
 * Prevents requests to failing services and implements graceful degradation
 */
export const circuitBreakerMiddleware = (routeConfig: RouteConfig) => async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  const serviceName = routeConfig.service;
  
  // Skip circuit breaker if not configured for this route
  if (routeConfig.circuitBreaker === false) {
    return next();
  }
  
  // Get Redis client - if null, Redis is unavailable
  const redisClient = getRedisClient();
  if (!redisClient) {
    // In development, if Redis is unavailable, we'll log a warning but continue
    if (config.environment === 'development') {
      Logger.debug('Redis unavailable, circuit breaker disabled for this request', {
        service: serviceName,
        path: req.path
      });
      return next();
    }
  }
  
  const circuitBreaker = getCircuitBreaker(serviceName);
  
  try {
    const state = await circuitBreaker.getState();
    
    // Update metrics based on circuit state
    const stateValue = state === ServiceState.CLOSED ? 0 : 
                      state === ServiceState.HALF_OPEN ? 1 : 2;
    circuitStateGauge.set({ service: serviceName }, stateValue);
    
    // Add circuit state to response headers (useful for debugging)
    res.set('X-Circuit-State', state);
    
    switch (state) {
      case ServiceState.CLOSED:
        // Circuit is closed, requests can flow through
        // Store circuit breaker in request for error handling
        req.circuitBreaker = circuitBreaker;
        return next();
        
      case ServiceState.HALF_OPEN:
        // In half-open state, allow limited requests through
        // Use a random sampling approach for test requests
        // We could also implement a more sophisticated approach like a token bucket
        req.circuitBreaker = circuitBreaker;
        return next();
        
      case ServiceState.OPEN:
        // Circuit is open, fail fast with appropriate error
        // Track metrics for short-circuited requests
        shortCircuitedRequestsCounter.inc({ 
          service: serviceName,
          route: req.path
        });
        
        const error = new BirdDogError(
          ErrorCode.CIRCUIT_OPEN,
          `Service ${serviceName} is temporarily unavailable`,
          {
            context: {
              service: serviceName,
              path: req.path
            }
          }
        );
        
        // Return a 503 Service Unavailable with an appropriate error
        res.status(error.httpStatus).json(error.toJSON());
        return; // Don't call next();
        
      default:
        // Unexpected state - let request through as a fallback
        Logger.warn(`Unknown circuit state: ${state} for service ${serviceName}`, {
          service: serviceName,
          state
        });
        req.circuitBreaker = circuitBreaker;
        return next();
    }
  } catch (error) {
    // If the error is already a BirdDogError (circuit open), pass it through
    if (error instanceof BirdDogError) {
      return next(error);
    }
    
    // For other errors (like Redis connection issues), allow the request
    // It's better to potentially overload the service than block all requests
    Logger.error('Circuit breaker error', {
      service: serviceName,
      error: (error as Error).message
    });
    
    // Add circuit breaker to request for error handling
    req.circuitBreaker = circuitBreaker;
    return next();
  }
};

/**
 * Response handler for circuit breaker
 * This inspects responses to determine if the circuit should be opened or closed
 */
export const circuitBreakerResponseHandler = () => (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  // Store original end method to wrap it
  const originalEnd = res.end;
  
  // Get the circuit breaker if attached in the request
  const circuitBreaker = req.circuitBreaker;
  
  if (!circuitBreaker) {
    // No circuit breaker attached, continue normally
    return next();
  }
  
  // Wrap the response end method to monitor status codes
  res.end = function(chunk?: any, encoding?: any, callback?: any): Response {
    // Check if response indicates a failure
    const statusCode = res.statusCode;
    const serviceName = req.route?.path || 'unknown';
    const routePath = req.path || 'unknown';
    
    if (statusCode >= 500) {
      // Server errors indicate a service failure
      serviceFailuresCounter.inc({
        service: serviceName,
        route: routePath
      });
      
      // Record failure in circuit breaker
      circuitBreaker.recordFailure().catch((err: Error) => {
        Logger.error('Error recording circuit failure', {
          error: err.message
        });
      });
      
      // When a circuit first trips, increment the trips counter
      circuitBreaker.getState().then((state: ServiceState) => {
        if (state === ServiceState.OPEN) {
          circuitTripsCounter.inc({ service: serviceName });
        }
      }).catch((err: Error) => {
        Logger.error('Error checking circuit state', {
          error: err.message
        });
      });
    } else {
      // Non-500 responses are considered successful
      serviceSuccessesCounter.inc({
        service: serviceName,
        route: routePath
      });
      
      // Record success in circuit breaker
      circuitBreaker.recordSuccess().catch((err: Error) => {
        Logger.error('Error recording circuit success', {
          error: err.message
        });
      });
    }
    
    // Call the original end method
    return originalEnd.call(this, chunk, encoding, callback);
  };
  
  next();
};

// Extend the Express Request interface to include circuit breaker
declare global {
  namespace Express {
    interface Request {
      circuitBreaker?: any;
    }
  }
}