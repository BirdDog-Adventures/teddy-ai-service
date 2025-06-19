import * as client from 'prom-client';
import { Request, Response } from 'express';
import { Logger } from './logger';
import * as redisService from '../services/redisService';
import { ServiceState } from '../types';

// Initialize the Prometheus registry
export const registry = new client.Registry();

// Add default metrics (CPU, memory, event loop, etc.)
client.collectDefaultMetrics({ register: registry });

// Circuit breaker metrics
export const circuitStateGauge = registerMetric(
  new client.Gauge({
    name: 'gateway_circuit_state',
    help: 'Current state of circuit breakers (0 = closed, 1 = half-open, 2 = open)',
    labelNames: ['service']
  })
);

export const circuitTripsCounter = registerMetric(
  new client.Counter({
    name: 'gateway_circuit_trips_total',
    help: 'Total number of times a circuit breaker has tripped open',
    labelNames: ['service']
  })
);

export const shortCircuitedRequestsCounter = registerMetric(
  new client.Counter({
    name: 'gateway_short_circuited_requests_total',
    help: 'Total number of requests prevented due to open circuit',
    labelNames: ['service', 'route']
  })
);

export const serviceFailuresCounter = registerMetric(
  new client.Counter({
    name: 'gateway_service_failures_total',
    help: 'Total number of service failures detected',
    labelNames: ['service', 'route']
  })
);

export const serviceSuccessesCounter = registerMetric(
  new client.Counter({
    name: 'gateway_service_successes_total',
    help: 'Total number of service successes',
    labelNames: ['service', 'route'] 
  })
);

// Request metrics
export const requestCounter = registerMetric(
  new client.Counter({
    name: 'gateway_requests_total',
    help: 'Total count of API Gateway requests',
    labelNames: ['method', 'route', 'status']
  })
);

export const requestDurationHistogram = registerMetric(
  new client.Histogram({
    name: 'gateway_request_duration_seconds',
    help: 'Duration of API Gateway requests in seconds',
    labelNames: ['method', 'route', 'status'],
    buckets: [0.01, 0.05, 0.1, 0.5, 1, 2, 5, 10]
  })
);

export const errorCounter = registerMetric(
  new client.Counter({
    name: 'gateway_errors_total',
    help: 'Total count of API Gateway errors',
    labelNames: ['method', 'route', 'error_type', 'status']
  })
);

// Rate limiting metrics
export const rateLimitedRequestsCounter = registerMetric(
  new client.Counter({
    name: 'gateway_rate_limited_requests_total',
    help: 'Total number of rate limited requests',
    labelNames: ['route', 'client_id']
  })
);

// Redis pool metrics
export const redisPoolCreatedClientsGauge = registerMetric(
  new client.Gauge({
    name: 'redis_pool_created_clients',
    help: 'Number of Redis clients created by the connection pool'
  })
);

export const redisPoolFreeClientsGauge = registerMetric(
  new client.Gauge({
    name: 'redis_pool_free_clients',
    help: 'Number of free Redis clients in the connection pool'
  })
);

export const redisPoolWaitingClientsGauge = registerMetric(
  new client.Gauge({
    name: 'redis_pool_waiting_clients',
    help: 'Number of clients waiting for a Redis connection'
  })
);

export const redisCommandDurationHistogram = registerMetric(
  new client.Histogram({
    name: 'redis_command_duration_seconds',
    help: 'Duration of Redis commands in seconds',
    labelNames: ['command'],
    buckets: [0.001, 0.005, 0.01, 0.05, 0.1, 0.5, 1]
  })
);

// Tracing metrics
export const tracedRequestsCounter = registerMetric(
  new client.Counter({
    name: 'gateway_traced_requests_total',
    help: 'Total number of traced requests',
    labelNames: ['correlation_id']
  })
);

export const spanCounter = registerMetric(
  new client.Counter({
    name: 'gateway_spans_total',
    help: 'Total number of spans created',
    labelNames: ['correlation_id', 'span_type']
  })
);

/**
 * Expose all Prometheus metrics
 */
export const metricsEndpoint = async (req: Request, res: Response): Promise<void | Response> => {
  try {
    res.set('Content-Type', registry.contentType);
    res.end(await registry.metrics());
  } catch (error) {
    Logger.error('Error generating metrics', { 
      error: (error as Error).message 
    });
    res.status(500).end('Error generating metrics');
  }
};

/**
 * Register metric with Prometheus registry
 */
export function registerMetric<T extends client.Metric<any>>(metric: T): T {
  registry.registerMetric(metric);
  return metric;
}

/**
 * Updates Redis metrics from pool stats
 */
export async function updateRedisMetrics(): Promise<void> {
  try {
    const stats = await redisService.getPoolStats();
    if (stats) {
      redisPoolCreatedClientsGauge.set(stats.created || 0);
      redisPoolFreeClientsGauge.set(stats.free || 0);
      redisPoolWaitingClientsGauge.set(stats.pending || 0);
    }
  } catch (error) {
    Logger.error('Error updating Redis metrics', {
      error: (error as Error).message
    });
  }
}

/**
 * Get rate limit statistics for monitoring dashboards
 */
export const rateLimitStats = async (req: Request, res: Response): Promise<void | Response> => {
  try {
    const redisClient = redisService.getRedisClient();
    
    if (!redisClient) {
      return res.status(503).json({
        success: false,
        message: 'Redis unavailable',
        timestamp: new Date().toISOString()
      });
    }
    
    // Get all rate limit keys (Casting to any as 'keys' is not on IRedisClient type)
    const rateLimitKeys = await (redisClient as any).keys('ratelimit:*:tokens');
    
    // Group by route
    const routeStats: Record<string, { 
      total: number;
      limited: number;
      avgRemaining: number;
      minRemaining: number; 
      routes: Record<string, {
        total: number;
        limited: number;
        clients: number;
      }>
    }> = {};
    
    // Process each rate limit key (Casting to any as 'pipeline' is not on IRedisClient type)
    const pipeline = (redisClient as any).pipeline();
    for (const key of rateLimitKeys) {
      pipeline.get(key);
    }
    
    const results = await pipeline.exec();
    
    if (!results) {
      return res.status(500).json({
        success: false,
        message: 'Failed to retrieve rate limit statistics',
        timestamp: new Date().toISOString()
      });
    }
    
    // Process results to build statistics
    results.forEach((result: [Error | null, string | null], index: number) => {
      if (!result[0] && result[1] !== null) { // Check for error first, then if value exists
        const key = rateLimitKeys[index];
        const tokens = parseFloat(result[1]); // Value is already string | null
        
        // Extract route from key (format: ratelimit:route:clientId:tokens)
        const keyParts = key.split(':');
        if (keyParts.length >= 3) {
          const route = keyParts[1];
          
          if (!routeStats[route]) {
            routeStats[route] = {
              total: 0,
              limited: 0,
              avgRemaining: 0,
              minRemaining: Infinity,
              routes: {}
            };
          }
          
          // Increment client count for this route
          routeStats[route].total++;
          
          // Track remaining tokens
          routeStats[route].avgRemaining += tokens;
          
          if (tokens < routeStats[route].minRemaining) {
            routeStats[route].minRemaining = tokens;
          }
          
          // If very low on tokens, consider it rate limited
          if (tokens < 1) {
            routeStats[route].limited++;
          }
        }
      }
    });
    
    // Calculate averages
    Object.keys(routeStats).forEach(route => {
      if (routeStats[route].total > 0) {
        routeStats[route].avgRemaining /= routeStats[route].total;
      }
      if (routeStats[route].minRemaining === Infinity) {
        routeStats[route].minRemaining = 0;
      }
    });
    
    // Return the statistics
    res.json({
      success: true,
      timestamp: new Date().toISOString(),
      stats: routeStats,
      totalKeys: rateLimitKeys.length
    });
    
  } catch (error) {
    Logger.error('Error generating rate limit statistics', { 
      error: (error as Error).message 
    });
    res.status(500).json({
      success: false,
      message: 'Error generating rate limit statistics',
      error: (error as Error).message,
      timestamp: new Date().toISOString()
    });
  }
};
