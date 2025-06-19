// Auth types
export interface AuthConfig {
  required: boolean;
  scopes?: string[];
}

// Rate limiting types
export interface RateLimitConfig {
  requestsPerMinute: number;
  burstSize: number;
}

// Circuit breaker types
export enum ServiceState {
  CLOSED = 'CLOSED',
  OPEN = 'OPEN',
  HALF_OPEN = 'HALF_OPEN'
}

export interface CircuitBreakerConfig {
  service: string;
  failureThreshold?: number;
  resetTimeout?: number;
  halfOpenRequests?: number;
}

export interface RouteCircuitBreakerConfig {
  enabled?: boolean;
  failureThreshold?: number;
  resetTimeout?: number;
  halfOpenRequests?: number;
}

// Retry policy types
export interface RetryPolicyBackoff {
  initialDelay: number;    // Initial delay in ms
  maxDelay?: number;       // Maximum delay in ms
  factor?: number;         // Exponential backoff factor (default: 2)
  jitter?: boolean;        // Add randomness to delay (default: true)
}

export interface RouteRetryConfig {
  attempts: number;          // Number of retry attempts
  statusCodes?: number[];    // HTTP status codes to retry (default: 5xx)
  methods?: string[];        // HTTP methods to retry (default: GET, HEAD, OPTIONS)
  backoff?: RetryPolicyBackoff;
  enabled?: boolean;         // Enable/disable retries for this route
}

// Error types
export enum ErrorCode {
  // Validation Errors (1000-1999)
  VALIDATION_ERROR = 1001,
  INVALID_REQUEST = 1002,
  SCHEMA_ERROR = 1003,

  // Gateway Errors (2000-2999)
  ROUTING_ERROR = 2001,
  REQUEST_TIMEOUT = 2002,
  SERVICE_UNAVAILABLE = 2003,
  CIRCUIT_OPEN = 2004,

  // Security Errors (3000-3999)
  AUTHENTICATION_ERROR = 3001,
  AUTHORIZATION_ERROR = 3002,
  TOKEN_VALIDATION_ERROR = 3003,
  RATE_LIMIT_EXCEEDED = 3004,

  // Integration Errors (4000-4999)
  DEPENDENCY_ERROR = 4001,
  INTEGRATION_ERROR = 4002,

  // System Errors (5000-5999)
  CONFIGURATION_ERROR = 5001,
  RUNTIME_ERROR = 5002,

  // Unknown Error
  UNKNOWN_ERROR = 9999
}

// Express request augmentation
import winston from 'winston';

// Define a custom logger interface that matches how we're using it
export interface RequestLogger {
  info: (message: string, meta?: Record<string, any>) => winston.Logger;
  debug: (message: string, meta?: Record<string, any>) => winston.Logger;
  warn: (message: string, meta?: Record<string, any>) => winston.Logger;
  error: (message: string, meta?: Record<string, any>) => winston.Logger;
}

declare global {
  namespace Express {
    interface Request {
      id?: string;        // Unique request ID
      user?: any;         // JWT payload
      logger?: RequestLogger; // Strongly typed request-scoped logger
      startTime?: number; // Request start timestamp
    }
  }
}