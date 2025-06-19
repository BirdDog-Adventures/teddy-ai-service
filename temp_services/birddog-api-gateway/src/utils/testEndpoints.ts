/**
 * Test endpoints for load testing and resilience pattern testing
 * These endpoints are only enabled in development and test environments
 */

// Define custom global variable for testing only
declare global {
  var rateLimitTestCounters: Record<string, number>;
}

import { Request, Response, Router } from 'express';
import { Logger } from './logger';
import { config } from '../../config';

// Only enable test endpoints in development or test environments
const isTestEndpointsEnabled = ['development', 'test'].includes(config.environment);

export const testEndpointsRouter = Router();

// Skip all test endpoints in production
if (!isTestEndpointsEnabled) {
  Logger.info('Test endpoints are disabled in this environment');
  
  testEndpointsRouter.all('/test/*', (req: Request, res: Response) => {
    return res.status(404).json({
      success: false,
      code: 'ENDPOINT_NOT_FOUND',
      message: 'Test endpoints are not available in this environment'
    });
  });
} else {
  Logger.info('Test endpoints are enabled for development/testing');
  
  /**
   * Endpoint to test timeout and retry logic
   * Uses X-Test-Timeout-Scenario header to control behavior
   */
  testEndpointsRouter.get('/test/timeout', (req: Request, res: Response) => {
    // Get retry count if this is a retry
    const retryCount = parseInt(req.headers['x-retry-count'] as string, 10) || 0;
    
    // Get timeout scenario
    const scenario = req.headers['x-test-timeout-scenario'] || 'success';
    
    // Log the request
    Logger.info('Timeout test endpoint called', {
      scenario,
      retryCount,
      path: req.path
    });
    
    // Send retry count in response headers for testing
    res.set('X-Retry-Count', retryCount.toString());
    
    // Different scenarios to test retry and timeout logic
    switch (scenario) {
      case 'timeout':
        // Just never respond (will trigger timeout)
        return;
        
      case 'fail-then-succeed':
        // Fail on first attempt, succeed on retry
        if (retryCount === 0) {
          return res.status(500).json({
            success: false,
            code: 'TEST_ERROR',
            message: 'Test error - should be retried',
            retryCount
          });
        }
        return res.status(200).json({
          success: true,
          message: 'Success after retry',
          retryCount
        });
        
      case 'always-fail':
        // Always fail to test circuit breaker
        return res.status(500).json({
          success: false,
          code: 'PERSISTENT_ERROR',
          message: 'This endpoint always fails',
          retryCount
        });
        
      case 'slow':
        // Simulate slow response
        setTimeout(() => {
          res.status(200).json({
            success: true,
            message: 'Slow response',
            delay: '500ms',
            retryCount
          });
        }, 500);
        return;
        
      case 'success':
      default:
        // Normal success case
        return res.status(200).json({
          success: true,
          message: 'Success',
          retryCount
        });
    }
  });

  /**
   * Endpoint to test circuit breaker logic
   * Uses X-Failure-Percentage header to simulate partial failures
   */
  testEndpointsRouter.get('/test/circuit-breaker', (req: Request, res: Response) => {
    // Get failure percentage from header (0-100)
    const failurePercentage = parseInt(req.headers['x-failure-percentage'] as string, 10) || 0;
    
    // Log the request
    Logger.info('Circuit breaker test endpoint called', {
      failurePercentage,
      path: req.path
    });
    
    // Randomly fail based on failure percentage
    if (Math.random() * 100 < failurePercentage) {
      return res.status(500).json({
        success: false,
        code: 'SIMULATED_FAILURE',
        message: `Simulated failure (${failurePercentage}% failure rate)`,
        failurePercentage
      });
    }
    
    // Success case
    return res.status(200).json({
      success: true,
      message: 'Success',
      failurePercentage
    });
  });

  /**
   * Endpoint to test rate limiting
   * Returns the number of times it's been called with the same key
   */
  // Initialize if needed
  if (!global.rateLimitTestCounters) {
    global.rateLimitTestCounters = {};
  }
    
  testEndpointsRouter.get('/test/rate-limit', (req: Request, res: Response) => {
    // Use a simple counter in memory for testing
    // In a real implementation, this would use Redis
    const rateLimitTestCounters = global.rateLimitTestCounters as Record<string, number>;
    
    // Get rate limit key (user ID or test key)
    const rateLimitKey = req.headers['x-rate-limit-key'] as string || 'default';
    
    // Increment counter
    rateLimitTestCounters[rateLimitKey] = (rateLimitTestCounters[rateLimitKey] || 0) + 1;
    const count = rateLimitTestCounters[rateLimitKey];
    
    // Log the request
    Logger.info('Rate limit test endpoint called', {
      rateLimitKey,
      count,
      path: req.path
    });
    
    // Set rate limit headers for testing
    res.set('X-RateLimit-Limit', '100');
    res.set('X-RateLimit-Remaining', Math.max(0, 100 - count).toString());
    res.set('X-RateLimit-Reset', '60');
    
    // If over limit, return 429
    if (count > 100) {
      return res.status(429).json({
        success: false,
        code: 'RATE_LIMIT_EXCEEDED',
        message: 'Rate limit exceeded',
        count,
        limit: 100
      });
    }
    
    // Normal response
    return res.status(200).json({
      success: true,
      message: 'Success',
      count,
      limit: 100
    });
  });

  /**
   * Health check test endpoint
   * Used for basic load testing
   */
  testEndpointsRouter.get('/test/health', (req: Request, res: Response) => {
    return res.status(200).json({
      status: 'healthy',
      timestamp: new Date().toISOString()
    });
  });
}