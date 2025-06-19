/**
 * Type definitions for the BirdDog Auth Adapter Service
 */

// Auth0 related types
export interface Auth0User {
  user_id: string;
  email?: string;
  roles: string[];
  permissions: string[];
}

export interface Auth0TokenPayload {
  sub: string;
  iat: number;
  exp: number;
  aud: string | string[];
  iss: string;
  jti?: string;
  permissions?: string[];
  // Common Auth0 specific claims
  'https://birddogit.com/roles'?: string[];
  'https://birddogit.com/permissions'?: string[];
  'https://birddogit.com/tenant'?: string;
  azp?: string;
  scope?: string;
  // Allow for custom string claims
  [key: string]: string | string[] | number | boolean | undefined;
}

// Token related types
export interface TokenRefreshResponse {
  access_token: string;
  refresh_token?: string;
  token_type: string;
  expires_in: number;
  id_token?: string;
}

export interface TokenValidationResult {
  valid: boolean;
  user?: Auth0User;
  token_info?: {
    expires_at: string;
    issued_at: string;
  };
  error?: string;
  error_description?: string;
}

// Permission related types
export interface PermissionCheck {
  resource: string;
  resourceId?: string;
  action: string;
}

export interface PermissionCheckResult {
  allowed: boolean;
  user?: {
    user_id: string;
    roles: string[];
  };
  error?: string;
  error_description?: string;
  reason?: string;
}

// Error handling types
export interface ApiError {
  error: string;
  error_description: string;
  status?: number;
}

// Config types
export interface AppConfig {
  server: {
    port: number;
    logLevel: string;
    environment: string;
  };
  auth0: {
    domain: string;
    audience: string;
    tokenLifetime?: number;
  };
  cors: {
    origins: string[];
    methods?: string[];
    allowedHeaders?: string[];
  };
  redis: {
    host: string;
    port: number;
    username?: string;
    password?: string;
    ssl?: boolean;
    ttl: {
      token: number;
      permission: number;
      userPermission: number;
      resourcePermission: number;
    };
  };
  logging?: {
    format?: 'json' | 'simple' | 'colorized' | string;
    options?: {
      level?: 'debug' | 'info' | 'warn' | 'error';
      timestamp?: boolean;
      colorize?: boolean;
      serviceName?: string;
      [key: string]: unknown;
    };
  };
}

// Cache related types
export interface CacheOptions {
  ttl?: number;
  prefix?: string;
}

// Metrics types
export interface HealthStatus {
  status: 'healthy' | 'degraded' | 'unhealthy';
  version?: string;
  environment?: string;
  timestamp: string;
  components: {
    [key: string]: 'healthy' | 'degraded' | 'unhealthy';
  };
}