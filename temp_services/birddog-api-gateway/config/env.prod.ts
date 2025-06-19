/**
 * Production environment configuration
 */
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

/**
 * Production environment configuration
 */
export const prodConfig = {
  environment: 'production',
  port: parseInt(process.env.PORT || '3000', 10),
  domain: process.env.DOMAIN || 'api.birddogit.com',
  
  // Auth0 configuration
  auth: {
    domain: process.env.AUTH0_DOMAIN || 'birddog.us.auth0.com',
    audience: process.env.AUTH0_AUDIENCE || 'https://api.birddogit.com',
    jwksUri: process.env.AUTH0_JWKS_URI || `https://${process.env.AUTH0_DOMAIN || 'birddog.us.auth0.com'}/.well-known/jwks.json`,
    cacheEnabled: process.env.AUTH0_CACHE_ENABLED !== 'false',
    cacheTtl: parseInt(process.env.AUTH0_CACHE_TTL || '3600', 10),
    clientId: process.env.AUTH0_CLIENT_ID,
    clientSecret: process.env.AUTH0_CLIENT_SECRET,
  },
  
  // Redis configuration
  redis: {
    host: process.env.REDIS_HOST || 'redis',
    port: parseInt(process.env.REDIS_PORT || '6379', 10),
    password: process.env.REDIS_PASSWORD,
    tls: process.env.REDIS_TLS === 'true' || false,
    poolSize: parseInt(process.env.REDIS_POOL_SIZE || '20', 10),
    maxConnections: parseInt(process.env.REDIS_MAX_CONNECTIONS || '50', 10),
    minConnections: parseInt(process.env.REDIS_MIN_CONNECTIONS || '10', 10),
    connectionTimeout: parseInt(process.env.REDIS_CONNECTION_TIMEOUT || '10000', 10),
    idleTimeout: parseInt(process.env.REDIS_IDLE_TIMEOUT || '30000', 10),
  },
  
  // Logging configuration
  logging: {
    level: process.env.LOG_LEVEL || 'info',
    captureResponseBody: process.env.LOG_CAPTURE_RESPONSE_BODY === 'true', // Default to false in production
    maxResponseBodySize: parseInt(process.env.LOG_MAX_RESPONSE_BODY_SIZE || '2048', 10),
    sensitiveHeaders: ['authorization', 'cookie', 'x-api-key'],
    traceSamplingRate: parseFloat(process.env.TRACE_SAMPLING_RATE || '0.1') // Sample 10% of requests by default
  },
  
  // Rate limiting
  rateLimit: {
    enabled: process.env.RATE_LIMIT_ENABLED !== 'false',
    defaultRequestsPerMinute: parseInt(process.env.RATE_LIMIT_DEFAULT_RPM || '60', 10),
    defaultBurstSize: parseInt(process.env.RATE_LIMIT_DEFAULT_BURST || '10', 10)
  },
  
  // Circuit breaker
  circuitBreaker: {
    enabled: process.env.CIRCUIT_BREAKER_ENABLED !== 'false',
    defaultFailureThreshold: parseInt(process.env.CIRCUIT_BREAKER_FAILURE_THRESHOLD || '5', 10),
    defaultResetTimeout: parseInt(process.env.CIRCUIT_BREAKER_RESET_TIMEOUT || '30000', 10),
    defaultHalfOpenRequests: parseInt(process.env.CIRCUIT_BREAKER_HALF_OPEN_REQUESTS || '3', 10)
  },
  
  // Admin API
  adminApiKey: process.env.ADMIN_API_KEY,
  
  // Feature flags
  features: {
    testEndpointsEnabled: false, // Always disabled in production
    circuitBreakerEnabled: true,
    rateLimitingEnabled: true,
    detailedMetricsEnabled: process.env.FEATURE_DETAILED_METRICS_ENABLED === 'true',
  },
};