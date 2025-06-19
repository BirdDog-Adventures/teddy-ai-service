# Configuration System

This document describes the configuration system used by the BirdDog API Gateway, including environment-specific settings, credential management, and Docker integration.

## Overview

The API Gateway uses a multi-tier configuration approach that combines:

1. Environment-specific configuration files for default values
2. Environment variables for operational settings and overrides
3. Development credentials for sensitive data
4. Safe redaction of sensitive information in logs

This approach allows for flexible configuration across different environments while maintaining security best practices.

## Configuration Sources

### 1. Environment-Specific Files

The gateway loads different configuration files based on the `NODE_ENV` environment variable:

- **Development**: `config/env.dev.ts` - Development environment settings
- **Test**: `config/env.test.ts` - Test environment for CI/CD and automated testing 
- **Production**: `config/env.prod.ts` - Production environment settings

Each file includes sensible defaults for the environment and follows a consistent structure defined by the `AppConfig` interface.

### 2. Environment Variables

Environment variables override the settings from the environment-specific files. This allows for:

- Docker container configuration
- Kubernetes deployment configuration
- Local development customization

The most common environment variables are documented in the `.env.example` file.

### 3. Development Credentials

For local development, sensitive credentials can be stored in a local file:

- File path: `config/development-credentials.json`
- Not stored in version control (listed in `.gitignore`)
- Created with `npm run setup-dev` command
- Contains Auth0 credentials, Redis passwords, etc.

When the API Gateway starts in development mode, it automatically looks for this file and loads the credentials.

### 4. Docker Integration

When running in Docker, the configuration system:

1. Loads environment variables from the container environment
2. Automatically generates a `development-credentials.json` file from environment variables
3. Merges all configuration sources for a complete configuration

This allows the Docker setup to work without manual credential file creation.

## Configuration Structure

The gateway configuration follows this structure (defined in TypeScript interfaces):

```typescript
interface AppConfig {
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
```

## Configuration Access

The configuration is available throughout the application:

- Imported directly: `import { config } from '../config';`
- From Express app: `const config = req.app.locals.config;`
- Utility functions: `isProduction()`, `isDevelopment()`, `isTest()`

For logging configuration, the `getSafeConfig()` function returns a copy with sensitive information redacted.

## Modifying Configuration

### Changing Environment Variables

1. Create a `.env` file based on `.env.example`
2. Modify the variables as needed
3. Restart the application

### Creating Development Credentials

1. Run `npm run setup-dev`
2. Edit the generated `config/development-credentials.json` file
3. Restart the application

### Adding New Configuration Settings

1. Update the `AppConfig` interface in `config/index.ts`
2. Add the new setting to all environment files (dev, test, prod)
3. Add the setting to `credentials.ts` if it contains sensitive information
4. Ensure the setting is properly redacted in `getSafeConfig()` if sensitive

## Best Practices

1. Never store sensitive credentials in environment files
2. Always load sensitive information from credentials file or environment variables
3. Never commit the `development-credentials.json` file to version control
4. Use the `getSafeConfig()` function when logging configuration
5. Provide sensible defaults for all configuration values
6. Document all configuration options

## Troubleshooting

### Configuration Loading Problems

If configuration doesn't load correctly:

1. Check that `NODE_ENV` is set correctly
2. Verify `.env` file exists and has correct values
3. For Docker, ensure all required environment variables are set
4. Check logs for configuration loading errors

### Missing Credentials

If credentials aren't being loaded:

1. Verify `development-credentials.json` exists in the `config` directory
2. Check that it has the correct format (valid JSON)
3. For Docker, ensure the credential generator script ran properly
4. Check environment variables for credential values

### Docker Configuration Issues

For Docker-specific problems:

1. Verify `.env` file is being used with `env_file` in Docker Compose
2. Check that Docker Compose environment variables are set correctly
3. Inspect container environment with `docker exec <container> env`
4. Check that the credential generator script runs during container startup