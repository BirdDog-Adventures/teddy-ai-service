/**
 * Development environment configuration
 * This file contains development-specific configuration values
 * It is imported by the config loader based on NODE_ENV
 */

import { AppConfig } from '../src/types';

const devConfig: AppConfig = {
  // Server configuration
  server: {
    port: 8080,
    logLevel: 'debug',
    environment: 'development'
  },
  
  // Auth0 configuration
  auth0: {
    domain: 'birddog-dev.us.auth0.com',
    audience: 'https://auth-dev.birddogit.com',
    tokenLifetime: 86400 // 24 hours default token lifetime
  },
  
  // CORS settings
  cors: {
    origins: [
      'http://localhost:3000',
      'https://app-dev.birddogit.com',
      'https://oauth.pstmn.io',
    ]
  },
  
  // Redis configuration
  redis: {
    host: 'localhost', // In Docker Compose, this would be 'redis'
    port: 6379,
    ttl: {
      token: 300, // 5 minutes cache for tokens
      permission: 300, // 5 minutes default cache for permissions
      userPermission: 1800, // 30 minutes for user permissions
      resourcePermission: 3600 // 1 hour for resource permissions
    }
  }
};

export default devConfig;