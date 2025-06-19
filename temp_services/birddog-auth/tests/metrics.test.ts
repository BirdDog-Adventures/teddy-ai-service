// Test suite for metrics.ts
import { Request, Response, NextFunction } from 'express';
import { HealthStatus } from '../src/types';

// Mock logger with direct references we can use in tests
const mockLogger = {
  debug: jest.fn(),
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn()
};

jest.mock('../src/utils/logger', () => ({
  createLogger: jest.fn().mockReturnValue(mockLogger)
}));

// Import the actual module - we're going to test the real implementation
import { metrics, getMetrics, resetMetrics, updateHealthMetrics, httpMetricsMiddleware } from '../src/utils/metrics';

// Define interface for mock response
interface MockResponse extends Partial<Response> {
  statusCode: number;
  on: jest.Mock;
  finishCallback?: () => void;
}

describe('Metrics Module', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });
  
  describe('Metrics Exports', () => {
    it('should export all expected metrics', () => {
      // Check that all metrics are defined
      expect(metrics.tokenValidations).toBeDefined();
      expect(metrics.tokenValidationDuration).toBeDefined();
      expect(metrics.tokenRefreshes).toBeDefined();
      expect(metrics.tokenRefreshDuration).toBeDefined();
      expect(metrics.tokenExchanges).toBeDefined();
      expect(metrics.tokenExchangeDuration).toBeDefined();
      expect(metrics.cacheSize).toBeDefined();
      expect(metrics.cacheOperations).toBeDefined();
      expect(metrics.cacheOperationDuration).toBeDefined();
      expect(metrics.httpRequests).toBeDefined();
      expect(metrics.httpRequestDuration).toBeDefined();
      expect(metrics.jwksHealth).toBeDefined();
      expect(metrics.redisHealth).toBeDefined();
      expect(metrics.tokenRevocations).toBeDefined();
      expect(metrics.permissionChecks).toBeDefined();
      expect(metrics.permissionCheckDuration).toBeDefined();
      expect(metrics.permissionCacheOperations).toBeDefined();
      expect(metrics.redisConnections).toBeDefined();
      expect(metrics.redisOperations).toBeDefined();
      expect(metrics.redisLatency).toBeDefined();
    });
    
    it('should have correctly named metric identifiers', () => {
      // Check counter naming pattern follows conventions
      expect(metrics.tokenValidations.name).toMatch(/.*_total$/);
      expect(metrics.httpRequests.name).toMatch(/.*_total$/);
      expect(metrics.redisOperations.name).toMatch(/.*_total$/);
      
      // Check histogram naming pattern follows conventions
      expect(metrics.tokenValidationDuration.name).toMatch(/.*_seconds$/);
      expect(metrics.httpRequestDuration.name).toMatch(/.*_seconds$/);
      expect(metrics.cacheOperationDuration.name).toMatch(/.*_seconds$/);
      
      // Check prefix is applied
      Object.values(metrics).forEach((metric: any) => {
        expect(metric.name).toContain('birddog_auth_');
      });
    });
  });
  
  describe('getMetrics', () => {
    it('should return metrics from Prometheus registry', async () => {
      const result = await getMetrics();
      expect(typeof result).toBe('string');
    });
  });
  
  describe('resetMetrics', () => {
    it('should reset metrics without errors', () => {
      expect(() => resetMetrics()).not.toThrow();
    });
  });
  
  describe('updateHealthMetrics', () => {
    it('should update JWKS health metric when healthy', () => {
      // Create mock health status
      const status: HealthStatus = {
        status: 'healthy',
        timestamp: new Date().toISOString(),
        components: {
          jwks: 'healthy',
          redis: 'degraded'
        }
      };
      
      // This shouldn't throw
      expect(() => updateHealthMetrics(status)).not.toThrow();
    });
    
    it('should handle missing component status', () => {
      // Create mock health status with missing components
      const status: HealthStatus = {
        status: 'degraded',
        timestamp: new Date().toISOString(),
        components: {
          // jwks is missing
          redis: 'healthy'
        }
      };
      
      // This shouldn't throw
      expect(() => updateHealthMetrics(status)).not.toThrow();
    });
    
    it('should handle errors gracefully', () => {
      // Mock invalid status
      const invalidStatus = {} as any;
      
      // Should not throw, but should log error
      expect(() => updateHealthMetrics(invalidStatus)).not.toThrow();
      expect(mockLogger.error).toHaveBeenCalledWith(
        expect.stringContaining('Error updating health metrics'),
        expect.anything()
      );
    });
  });
  
  describe('httpMetricsMiddleware', () => {
    it('should set up finish event handler and call next', () => {
      // Mock request and response objects
      const req: Partial<Request> = {
        route: { path: '/test' },
        method: 'GET',
        path: '/test'
      };
      
      // Create mock response with finish event emitter
      const res: MockResponse = {
        statusCode: 200,
        on: jest.fn()
      };
      
      const next = jest.fn() as NextFunction;
      
      // Call the middleware
      httpMetricsMiddleware(req as Request, res as Response, next);
      
      // Middleware should call next
      expect(next).toHaveBeenCalled();
      expect(res.on).toHaveBeenCalledWith('finish', expect.any(Function));
    });
  });
  
  // Test basic validation of metrics functionality
  describe('Metric Objects', () => {
    it('should allow Counter operations', () => {
      // Test increment operations don't throw
      expect(() => metrics.tokenValidations.inc({ 
        result: 'valid', 
        error_type: 'none' 
      })).not.toThrow();
      
      expect(() => metrics.httpRequests.inc({ 
        method: 'GET', 
        path: '/test', 
        status: 200 
      })).not.toThrow();
    });
    
    it('should allow Gauge operations', () => {
      // Test set operations don't throw
      expect(() => metrics.jwksHealth.set(1)).not.toThrow();
      expect(() => metrics.redisHealth.set(0)).not.toThrow();
      expect(() => metrics.cacheSize.set(42)).not.toThrow();
    });
    
    it('should allow Histogram operations', () => {
      // Test observe operations don't throw
      expect(() => metrics.httpRequestDuration.observe({
        method: 'GET',
        path: '/test',
        status: 200
      }, 0.42)).not.toThrow();
      
      expect(() => metrics.tokenValidationDuration.observe(0.123)).not.toThrow();
    });
  });
  
  // Test specific metrics for token operations
  describe('Token Metrics', () => {
    it('should have correct label structure for token validation', () => {
      // This should not throw with proper label structure
      expect(() => metrics.tokenValidations.inc({ 
        result: 'valid', 
        error_type: 'none' 
      })).not.toThrow();
      
      expect(() => metrics.tokenValidations.inc({ 
        result: 'invalid', 
        error_type: 'expired' 
      })).not.toThrow();
    });
    
    it('should have correct label structure for token refresh', () => {
      // This should not throw with proper label structure
      expect(() => metrics.tokenRefreshes.inc({ 
        result: 'success', 
        error_type: 'none' 
      })).not.toThrow();
      
      expect(() => metrics.tokenRefreshes.inc({ 
        result: 'failure', 
        error_type: 'invalid_refresh_token' 
      })).not.toThrow();
    });
  });
  
  // Test specific metrics for permission operations
  describe('Permission Metrics', () => {
    it('should have correct label structure for permission checks', () => {
      // This should not throw with proper label structure
      expect(() => metrics.permissionChecks.inc({ 
        result: 'allowed', 
        resource: 'document', 
        action: 'read',
        cached: 'true'
      })).not.toThrow();
      
      expect(() => metrics.permissionChecks.inc({ 
        result: 'denied', 
        resource: 'admin', 
        action: 'write',
        cached: 'false'
      })).not.toThrow();
    });
  });
});