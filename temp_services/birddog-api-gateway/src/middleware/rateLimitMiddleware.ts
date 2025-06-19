import { Request, Response, NextFunction } from 'express';
import { RouteConfig } from '../routes/routeConfig';
import { BirdDogError, ErrorCode } from '../utils/errors';
import { Logger } from '../utils/logger';
import * as redisService from '../services/redisService';
import * as client from 'prom-client';
import { registerMetric } from '../utils/metrics';

// Define Prometheus metrics
const rateLimitExceededCounter = registerMetric(new client.Counter({
  name: 'gateway_rate_limit_exceeded_total',
  help: 'Total number of rate limit exceeded events',
  labelNames: ['route', 'clientType']
}));

const rateLimitRemainingGauge = registerMetric(new client.Gauge({
  name: 'gateway_rate_limit_remaining',
  help: 'Remaining rate limit tokens',
  labelNames: ['route', 'clientType']
}));

// Histogram for tracking rate limit token consumption patterns
const rateLimitConsumptionHistogram = registerMetric(new client.Histogram({
  name: 'gateway_rate_limit_consumption',
  help: 'Rate limit token consumption patterns',
  labelNames: ['route'],
  buckets: [0.1, 0.25, 0.5, 0.75, 0.9, 0.95, 0.99, 1.0]
}));

// Summary for tracking rate limit reset times
const rateLimitResetSummary = registerMetric(new client.Summary({
  name: 'gateway_rate_limit_reset_seconds',
  help: 'Time until rate limit reset in seconds',
  labelNames: ['route'],
  percentiles: [0.5, 0.9, 0.99]
}));

// Import rateLimitedRequestsCounter from metrics.ts instead of creating a duplicate
import { rateLimitedRequestsCounter } from '../utils/metrics';

// Alias to maintain compatibility with the rest of this file
const rateLimitRequestCounter = rateLimitedRequestsCounter;

/**
 * Client type for rate limiting metrics
 */
type ClientType = 'authenticated' | 'anonymous' | 'internal';

/**
 * Get client identifier and type for rate limiting
 * Uses authenticated user ID if available, otherwise IP address
 */
function getClientInfo(req: Request): { id: string; type: ClientType } {
  // If user is authenticated, use their user ID
  if (req.user && req.user['https://birddogit.com/user_id']) {
    // Check if it's an internal client
    const roles = req.user['https://birddogit.com/roles'] || [];
    const isInternal = roles.includes('admin') || roles.includes('internal');
    
    return {
      id: req.user['https://birddogit.com/user_id'],
      type: isInternal ? 'internal' : 'authenticated'
    };
  }
  
  // Fall back to IP address
  const ip = req.headers['x-forwarded-for'] || 
             req.socket.remoteAddress || 
             'unknown';
             
  return {
    id: Array.isArray(ip) ? ip[0] : ip as string,
    type: 'anonymous'
  };
}

/**
 * Implementation of token bucket algorithm for rate limiting
 * Supports:
 * - Rate (tokens per minute)
 * - Burst size (maximum tokens at once)
 * - Per-client tracking
 * - Redis-based distributed tracking
 */
export const rateLimitMiddleware = (routeConfig: RouteConfig) => async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  // Skip rate limiting if not configured for this route
  if (!routeConfig.rateLimit) {
    return next();
  }

  const { requestsPerMinute, burstSize } = routeConfig.rateLimit;
  
  try {
    const { id: clientId, type: clientType } = getClientInfo(req);
    const routePath = routeConfig.path.replace('/*', '');
    const rateLimitKey = `ratelimit:${routePath}:${clientId}`;
    
    // Increment request counter
    rateLimitRequestCounter.inc({ route: routePath, status: 'received' });
    
    // Get the Redis client
    const redisClient = redisService.getRedisClient();
    
    if (!redisClient) {
      // If Redis is not available, we'll still allow the request
      // but log a warning since rate limiting is compromised
      Logger.warn('Rate limiting skipped - Redis unavailable', {
        path: req.path,
        clientId
      });
      return next();
    }
    
    // Using Lua script for atomic operations
    const luaScript = `
      local bucket_key = KEYS[1]
      local tokens_key = KEYS[1] .. ":tokens"
      local timestamp_key = KEYS[1] .. ":ts"
      
      local rate = tonumber(ARGV[1])
      local capacity = tonumber(ARGV[2])
      local now = tonumber(ARGV[3])
      local requested = tonumber(ARGV[4])
      
      -- Get or initialize tokens and last update timestamp
      local last_tokens = tonumber(redis.call("get", tokens_key))
      local last_refreshed = tonumber(redis.call("get", timestamp_key))
      
      if last_tokens == nil then
        last_tokens = capacity
      end
      
      if last_refreshed == nil then
        last_refreshed = 0
      end
      
      -- Calculate token refill based on time elapsed
      local delta = math.max(0, now - last_refreshed)
      local refill_tokens = (delta / 60) * rate -- Convert to tokens per second
      local current_tokens = math.min(capacity, last_tokens + refill_tokens)
      
      -- Determine if the request can be processed
      local allowed = current_tokens >= requested
      local new_tokens = current_tokens
      
      if allowed then
        new_tokens = current_tokens - requested
      end
      
      -- Store updated values with 2 minute expiry (to allow key cleanup)
      redis.call("setex", tokens_key, 120, new_tokens)
      redis.call("setex", timestamp_key, 120, now)
      
      -- Calculate reset time (in seconds)
      local reset_seconds = 0
      if new_tokens < capacity then
        reset_seconds = (capacity - new_tokens) * 60 / rate
      end
      
      -- Return: allowed (0/1), remaining tokens, reset time (seconds), total capacity
      return {allowed and 1 or 0, new_tokens, reset_seconds, capacity}
    `;
    
    // Execute the rate limiting logic
    const result = await redisClient.eval(
      luaScript,
      [rateLimitKey, `${rateLimitKey}:tokens`], // Array of KEYS
      [ // Array of ARGV
        requestsPerMinute.toString(), // ARGV[1] - rate
        burstSize.toString(), // ARGV[2] - capacity
        Math.floor(Date.now() / 1000).toString(), // ARGV[3] - current time
        '1' // ARGV[4] - requested tokens
      ]
    ) as [number, number, number, number];
    
    const [allowed, remaining, resetSeconds, capacity] = result;
    
    // Set rate limit headers
    res.setHeader('X-RateLimit-Limit', capacity.toString());
    res.setHeader('X-RateLimit-Remaining', Math.floor(remaining).toString());
    res.setHeader('X-RateLimit-Reset', Math.ceil(Date.now() / 1000 + resetSeconds).toString());
    
    // Update metrics
    const routeMetricPath = routeConfig.path.replace('/*', '');
    const consumptionRatio = remaining / capacity;
    
    rateLimitRemainingGauge.set({ route: routeMetricPath, clientType }, remaining);
    rateLimitConsumptionHistogram.observe({ route: routeMetricPath }, 1 - consumptionRatio);
    rateLimitResetSummary.observe({ route: routeMetricPath }, resetSeconds);
    
    if (allowed === 1) {
      // Request is allowed
      rateLimitRequestCounter.inc({ route: routeMetricPath, status: 'allowed' });
      return next();
    } else {
      // Increment rate limit exceeded counter
      rateLimitExceededCounter.inc({ route: routeMetricPath, clientType });
      rateLimitRequestCounter.inc({ route: routeMetricPath, status: 'limited' });
      
      // Log rate limit exceeded
      Logger.warn('Rate limit exceeded', {
        path: req.path,
        clientId,
        clientType,
        limit: capacity,
        remaining: 0,
        resetIn: `${Math.ceil(resetSeconds)}s`
      });
      
      // Return rate limit error
      throw new BirdDogError(
        ErrorCode.RATE_LIMIT_EXCEEDED,
        'Rate limit exceeded',
        {
          context: {
            path: req.path,
            limit: capacity,
            resetIn: Math.ceil(resetSeconds)
          }
        }
      );
    }
  } catch (error) {
    // If it's already a BirdDogError, pass it through
    if (error instanceof BirdDogError) {
      return next(error);
    }
    
    // Otherwise log and create a new error
    Logger.error('Rate limiting error', {
      path: req.path,
      error: error instanceof Error ? error.message : 'Unknown error'
    });
    
    return next(new BirdDogError(
      ErrorCode.RATE_LIMIT_EXCEEDED,
      'Rate limit check failed',
      { originalError: error as Error }
    ));
  }
};
