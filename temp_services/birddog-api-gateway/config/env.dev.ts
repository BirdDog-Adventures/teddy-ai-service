/**
 * Development environment configuration
 */
import dotenv from 'dotenv';
import { loadCredentials } from './credentials';

// Load environment variables
dotenv.config();

// Load development credentials from file
const credentials = loadCredentials();

/**
 * Development environment configuration
 */
export const devConfig = {
  environment: 'development',
  port: parseInt(process.env.PORT || '3000', 10),
  domain: process.env.DOMAIN || 'localhost',
  
  // Auth0 configuration
  auth: {
    domain: process.env.AUTH0_DOMAIN || credentials?.auth0?.domain || 'birddog.us.auth0.com',
    audience: process.env.AUTH0_AUDIENCE || credentials?.auth0?.audience || 'https://api.birddogit.com',
    jwksUri: process.env.AUTH0_JWKS_URI || `https://${credentials?.auth0?.domain || 'birddog.us.auth0.com'}/.well-known/jwks.json`,
    cacheEnabled: process.env.AUTH0_CACHE_ENABLED !== 'false',
    cacheTtl: parseInt(process.env.AUTH0_CACHE_TTL || '3600', 10),
    clientId: process.env.AUTH0_CLIENT_ID || credentials?.auth0?.clientId,
    clientSecret: process.env.AUTH0_CLIENT_SECRET || credentials?.auth0?.clientSecret,
  },
  
  // Redis configuration
  redis: {
    host: process.env.REDIS_HOST || credentials?.redis?.host || 'localhost',
    port: parseInt(process.env.REDIS_PORT || (credentials?.redis?.port?.toString() || '6379'), 10),
    password: process.env.REDIS_PASSWORD || credentials?.redis?.password,
    tls: process.env.REDIS_TLS === 'true' || credentials?.redis?.tls || false,
    poolSize: parseInt(process.env.REDIS_POOL_SIZE || '10', 10),
    maxConnections: parseInt(process.env.REDIS_MAX_CONNECTIONS || '20', 10),
    minConnections: parseInt(process.env.REDIS_MIN_CONNECTIONS || '5', 10),
    connectionTimeout: parseInt(process.env.REDIS_CONNECTION_TIMEOUT || '10000', 10),
    idleTimeout: parseInt(process.env.REDIS_IDLE_TIMEOUT || '30000', 10),
  },
  
  // Logging configuration
  logging: {
    level: process.env.LOG_LEVEL || 'debug',
    captureResponseBody: process.env.LOG_CAPTURE_RESPONSE_BODY !== 'false',
    maxResponseBodySize: parseInt(process.env.LOG_MAX_RESPONSE_BODY_SIZE || '8192', 10),
    sensitiveHeaders: ['authorization', 'cookie', 'x-api-key'],
    traceSamplingRate: 1.0 // Sample all requests in development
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
    testEndpointsEnabled: true,
    circuitBreakerEnabled: true,
    rateLimitingEnabled: true,
    detailedMetricsEnabled: true,
  },
};