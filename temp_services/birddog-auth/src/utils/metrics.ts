import * as promClient from 'prom-client';
import { Request, Response, NextFunction } from 'express';
import { createLogger } from './logger';
import { HealthStatus } from '../types';

const logger = createLogger('metrics');

// Initialize the Prometheus Registry
const register = new promClient.Registry();

// Add default metrics (CPU, memory usage, etc.)
promClient.collectDefaultMetrics({
  register,
  prefix: 'birddog_auth_'
});

// Define metric types
interface ValidationLabels {
  result: 'valid' | 'invalid' | 'success' | 'failure';
  error_type: string;
}

// Define permissions check labels separately
interface PermissionCheckLabels {
  result: string;
  resource: string;
  action: string;
  cached: string;
}

interface CacheLabels {
  operation: 'get' | 'set' | 'delete' | 'invalidate';
  result: 'success' | 'failure';
}

interface HttpLabels {
  method: string;
  path: string;
  status: number;
}

interface RedisOperationLabels {
  operation: string;
  status: string;
}

interface PermissionOperationLabels {
  operation: string;
  result: string;
}

// Define custom metrics
export const metrics = {
  // Redis specific metrics
  redisConnections: new promClient.Gauge({
    name: 'birddog_auth_redis_connections',
    help: 'Current number of active Redis connections'
  }),
  
  redisConnectionErrors: new promClient.Counter({
    name: 'birddog_auth_redis_connection_errors_total',
    help: 'Total Redis connection errors'
  }),
  
  redisPoolSize: new promClient.Gauge({
    name: 'birddog_auth_redis_pool_size',
    help: 'Configured Redis connection pool size'
  }),
  
  redisPoolUtilization: new promClient.Gauge({
    name: 'birddog_auth_redis_pool_utilization',
    help: 'Current utilization of the Redis connection pool (0.0-1.0)'
  }),
  
  redisOperations: new promClient.Counter<keyof RedisOperationLabels>({
    name: 'birddog_auth_redis_operations_total',
    help: 'Total number of Redis operations',
    labelNames: ['operation', 'status']
  }),
  
  redisLatency: new promClient.Histogram({
    name: 'birddog_auth_redis_operation_latency_seconds',
    help: 'Redis operation latency in seconds',
    buckets: [0.001, 0.005, 0.01, 0.05, 0.1, 0.5]
  }),
  // Counter for token validations
  tokenValidations: new promClient.Counter<keyof ValidationLabels>({
    name: 'birddog_auth_token_validations_total',
    help: 'Total number of token validation attempts',
    labelNames: ['result', 'error_type']
  }),

  // Histogram for token validation latency
  tokenValidationDuration: new promClient.Histogram({
    name: 'birddog_auth_token_validation_duration_seconds',
    help: 'Token validation duration in seconds',
    buckets: [0.01, 0.05, 0.1, 0.5, 1, 2, 5]
  }),

  // Counter for token refreshes
  tokenRefreshes: new promClient.Counter<keyof ValidationLabels>({
    name: 'birddog_auth_token_refreshes_total',
    help: 'Total number of token refresh attempts',
    labelNames: ['result', 'error_type']
  }),

  // Histogram for token refresh latency
  tokenRefreshDuration: new promClient.Histogram({
    name: 'birddog_auth_token_refresh_duration_seconds',
    help: 'Token refresh duration in seconds',
    buckets: [0.05, 0.1, 0.5, 1, 2, 5, 10]
  }),
  
  // Counter for code to token exchanges
  tokenExchanges: new promClient.Counter<keyof ValidationLabels>({
    name: 'birddog_auth_token_exchanges_total',
    help: 'Total number of authorization code to token exchange attempts',
    labelNames: ['result', 'error_type']
  }),

  // Histogram for token exchange latency
  tokenExchangeDuration: new promClient.Histogram({
    name: 'birddog_auth_token_exchange_duration_seconds',
    help: 'Token exchange duration in seconds',
    buckets: [0.05, 0.1, 0.5, 1, 2, 5, 10]
  }),

  // Gauge for cache size
  cacheSize: new promClient.Gauge({
    name: 'birddog_auth_cache_size',
    help: 'Number of items in the token cache'
  }),

  // Counter for cache operations
  cacheOperations: new promClient.Counter<keyof CacheLabels>({
    name: 'birddog_auth_cache_operations_total',
    help: 'Total number of cache operations',
    labelNames: ['operation', 'result']
  }),

  // Histogram for cache operation latency
  cacheOperationDuration: new promClient.Histogram<'operation'>({
    name: 'birddog_auth_cache_operation_duration_seconds',
    help: 'Cache operation duration in seconds',
    labelNames: ['operation'],
    buckets: [0.001, 0.005, 0.01, 0.05, 0.1, 0.5]
  }),

  // Counter for HTTP requests
  httpRequests: new promClient.Counter<keyof HttpLabels>({
    name: 'birddog_auth_http_requests_total',
    help: 'Total number of HTTP requests',
    labelNames: ['method', 'path', 'status']
  }),

  // Histogram for HTTP request duration
  httpRequestDuration: new promClient.Histogram<keyof HttpLabels>({
    name: 'birddog_auth_http_request_duration_seconds',
    help: 'HTTP request duration in seconds',
    labelNames: ['method', 'path', 'status'],
    buckets: [0.01, 0.05, 0.1, 0.5, 1, 2, 5]
  }),

  // Gauge for JWKS client health
  jwksHealth: new promClient.Gauge({
    name: 'birddog_auth_jwks_health',
    help: 'JWKS client health status (1 = healthy, 0 = unhealthy)'
  }),

  // Gauge for Redis connection health
  redisHealth: new promClient.Gauge({
    name: 'birddog_auth_redis_health',
    help: 'Redis connection health status (1 = healthy, 0 = unhealthy)'
  }),

  // Counter for token revocations
  tokenRevocations: new promClient.Counter<'result'>({
    name: 'birddog_auth_token_revocations_total',
    help: 'Total number of token revocation attempts',
    labelNames: ['result']
  }),

  // Counter for permission checks
  permissionChecks: new promClient.Counter<keyof PermissionCheckLabels>({
    name: 'birddog_auth_permission_checks_total',
    help: 'Total number of permission check attempts',
    labelNames: ['result', 'resource', 'action', 'cached']
  }),

  // Histogram for permission check duration
  permissionCheckDuration: new promClient.Histogram({
    name: 'birddog_auth_permission_check_duration_seconds',
    help: 'Permission check duration in seconds',
    buckets: [0.01, 0.05, 0.1, 0.5, 1, 2, 5]
  }),

  // Counter for permission cache operations
  permissionCacheOperations: new promClient.Counter<keyof PermissionOperationLabels>({
    name: 'birddog_auth_permission_cache_operations_total',
    help: 'Total number of permission cache operations',
    labelNames: ['operation', 'result']
  })
};

// Register all metrics
Object.values(metrics).forEach(metric => {
  // Type assertion to satisfy TypeScript
  register.registerMetric(metric as promClient.Metric<string>);
});

/**
 * Update health metrics based on component status
 * @param status - Health status object 
 */
export const updateHealthMetrics = (status: HealthStatus): void => {
  try {
    // Update JWKS health metric
    if (typeof status.components['jwks'] === 'string') {
      metrics.jwksHealth.set(status.components['jwks'] === 'healthy' ? 1 : 0);
    }

    // Update Redis health metric
    if (typeof status.components['redis'] === 'string') {
      metrics.redisHealth.set(status.components['redis'] === 'healthy' ? 1 : 0);
    }
  } catch (error) {
    const err = error as Error;
    logger.error(`Error updating health metrics: ${err.message}`, { error: err.stack });
  }
};

/**
 * HTTP middleware to track request metrics
 */
export const httpMetricsMiddleware = (req: Request, res: Response, next: NextFunction): void => {
  // Record start time
  const start = Date.now();

  // Add response finish listener to record metrics after request completes
  res.on('finish', () => {
    const duration = (Date.now() - start) / 1000; // Convert to seconds
    const path = req.route ? req.route.path : req.path;
    const method = req.method;
    const status = res.statusCode;

    // Increment request counter
    metrics.httpRequests.inc({ method, path, status });

    // Record request duration
    metrics.httpRequestDuration.observe(
      { method, path, status },
      duration
    );
  });

  next();
};

/**
 * Get all metrics in Prometheus format
 * @returns Metrics in Prometheus format
 */
export const getMetrics = async (): Promise<string> => {
  try {
    return await register.metrics();
  } catch (error) {
    const err = error as Error;
    logger.error(`Error collecting metrics: ${err.message}`, { error: err.stack });
    throw error;
  }
};

/**
 * Reset all metrics (mainly for testing)
 */
export const resetMetrics = (): void => {
  try {
    register.resetMetrics();
  } catch (error) {
    const err = error as Error;
    logger.error(`Error resetting metrics: ${err.message}`, { error: err.stack });
  }
};