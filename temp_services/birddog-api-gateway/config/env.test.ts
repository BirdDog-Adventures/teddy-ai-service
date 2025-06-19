/**
 * Test environment configuration
 */
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

/**
 * Test environment configuration
 */
export const testConfig = {
  environment: 'test',
  port: parseInt(process.env.PORT || '3001', 10), // Use a different port to avoid conflicts with dev
  domain: process.env.DOMAIN || 'localhost',
  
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
  
  // Redis configuration - simplified for tests
  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379', 10),
    password: process.env.REDIS_PASSWORD,
    tls: process.env.REDIS_TLS === 'true' || false,
    poolSize: parseInt(process.env.REDIS_POOL_SIZE || '5', 10), // Smaller pool for tests
    maxConnections: parseInt(process.env.REDIS_MAX_CONNECTIONS || '5', 10),
    minConnections: parseInt(process.env.REDIS_MIN_CONNECTIONS || '2', 10),
    connectionTimeout: parseInt(process.env.REDIS_CONNECTION_TIMEOUT || '5000', 10),
    idleTimeout: parseInt(process.env.REDIS_IDLE_TIMEOUT || '10000', 10),
  },
  
  // Logging configuration
  logging: {
    level: process.env.LOG_LEVEL || 'debug',
    captureResponseBody: true, // Enable for easier debugging in tests
    maxResponseBodySize: parseInt(process.env.LOG_MAX_RESPONSE_BODY_SIZE || '8192', 10),
    sensitiveHeaders: ['authorization', 'cookie', 'x-api-key'],
    traceSamplingRate: 1.0 // Sample all requests in test
  },
  
  // Rate limiting
  rateLimit: {
    enabled: process.env.RATE_LIMIT_ENABLED !== 'false',
    defaultRequestsPerMinute: parseInt(process.env.RATE_LIMIT_DEFAULT_RPM || '100', 10), // Higher limit for tests
    defaultBurstSize: parseInt(process.env.RATE_LIMIT_DEFAULT_BURST || '20', 10)
  },
  
  // Circuit breaker
  circuitBreaker: {
    enabled: process.env.CIRCUIT_BREAKER_ENABLED !== 'false',
    defaultFailureThreshold: parseInt(process.env.CIRCUIT_BREAKER_FAILURE_THRESHOLD || '3', 10), // Lower threshold for faster testing
    defaultResetTimeout: parseInt(process.env.CIRCUIT_BREAKER_RESET_TIMEOUT || '5000', 10), // Faster reset for testing
    defaultHalfOpenRequests: parseInt(process.env.CIRCUIT_BREAKER_HALF_OPEN_REQUESTS || '2', 10)
  },
  
  // Admin API
  adminApiKey: process.env.ADMIN_API_KEY || 'test-admin-key',
  
  // Feature flags
  features: {
    testEndpointsEnabled: true, // Enable test endpoints
    circuitBreakerEnabled: true,
    rateLimitingEnabled: true,
    detailedMetricsEnabled: true, // Enable detailed metrics for testing
  },
};