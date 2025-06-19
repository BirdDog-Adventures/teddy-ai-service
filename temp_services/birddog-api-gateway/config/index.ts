/**
 * Configuration module for the API Gateway
 * Loads environment-specific configuration based on NODE_ENV
 */

// Environment detection
const environment = process.env.NODE_ENV || 'development';

// Import environment configurations
import { devConfig } from './env.dev';
import { prodConfig } from './env.prod';
import { testConfig } from './env.test';

// Type definition for the configuration object
export interface AppConfig {
  environment: string;
  port: number;
  domain: string;
  auth: {
    domain: string;
    audience: string;
    jwksUri?: string;
    cacheEnabled?: boolean;
    cacheTtl?: number;
    clientId?: string;
    clientSecret?: string;
  };
  redis: {
    host: string;
    port: number;
    username?: string; // Added username field
    password?: string;
    tls?: boolean;
    poolSize?: number;
    maxConnections?: number;
    minConnections?: number;
    connectionTimeout?: number;
    idleTimeout?: number;
  };
  logging: {
    level: string;
    captureResponseBody?: boolean;
    maxResponseBodySize?: number;
    sensitiveHeaders?: string[];
    traceSamplingRate?: number;
  };
  rateLimit: {
    enabled: boolean;
    defaultRequestsPerMinute: number;
    defaultBurstSize: number;
  };
  circuitBreaker?: {
    enabled: boolean;
    defaultFailureThreshold: number;
    defaultResetTimeout: number;
    defaultHalfOpenRequests: number;
  };
  adminApiKey?: string;
  features?: {
    testEndpointsEnabled: boolean;
    circuitBreakerEnabled: boolean;
    rateLimitingEnabled: boolean;
    detailedMetricsEnabled: boolean;
  };
}

// Select the appropriate configuration based on environment
let config: AppConfig;

switch (environment) {
  case 'production':
    config = prodConfig;
    break;
  case 'test':
    config = testConfig;
    break;
  case 'development':
  default:
    config = devConfig;
    break;
}

// Export the config
export { config };

// Environment helper functions
export const isDevelopment = (): boolean => config.environment === 'development';
export const isTest = (): boolean => config.environment === 'test';
export const isProduction = (): boolean => config.environment === 'production';

/**
 * Creates a safe copy of the config for logging
 * Removes sensitive information like passwords and secrets
 */
export function getSafeConfig(): Record<string, any> {
  return {
    ...config,
    redis: {
      ...config.redis,
      // Remove sensitive information 
      password: config.redis.password ? '[REDACTED]' : undefined,
    },
    auth: {
      ...config.auth,
      // Include safely redacted auth information
      domain: config.auth.domain,
      audience: config.auth.audience,
      cacheEnabled: config.auth.cacheEnabled,
      cacheTtl: config.auth.cacheTtl,
      clientId: config.auth.clientId ? '[REDACTED]' : undefined,
      clientSecret: config.auth.clientSecret ? '[REDACTED]' : undefined,
    },
    adminApiKey: config.adminApiKey ? '[REDACTED]' : undefined,
  };
}

/**
 * Log configuration on startup
 */
export function logConfig(): void {
  const safeConfig = getSafeConfig();
  console.log(`API Gateway configuration loaded for ${environment} environment:`, safeConfig);
}
