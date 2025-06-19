/**
 * Production environment configuration
 * This file contains production-specific configuration values
 * It is imported by the config loader based on NODE_ENV
 */

import { AppConfig } from '../src/types';

const prodConfig: AppConfig = {
  // Server configuration
  server: {
    port: 8080,
    logLevel: 'info',
    environment: 'production'
  },
  
  // Auth0 configuration
  auth0: {
    domain: 'birddog.us.auth0.com',
    audience: 'https://auth.birddogit.com',
    tokenLifetime: 86400 // 24 hours default token lifetime
  },
  
  // CORS settings
  cors: {
    origins: [
      'https://app.birddogit.com',
      'https://admin.birddogit.com',
    ]
  },
  
  // Redis configuration
  redis: {
    host: 'redis', // Use service name in Kubernetes
    port: 6379,
    ssl: true,
    ttl: {
      token: 300, // 5 minutes cache for tokens
      permission: 300, // 5 minutes default cache for permissions
      userPermission: 1800, // 30 minutes for user permissions
      resourcePermission: 3600 // 1 hour for resource permissions
    }
  }
};

export default prodConfig;