# Configuration System

This directory contains the configuration system for the BirdDog API Gateway.

## Overview

The configuration system:

- Supports multiple environments (development, test, production)
- Securely manages sensitive credentials using a local file outside of version control
- Loads configuration values from environment variables in production
- Provides feature flags for different environments

## Files

- `index.ts` - Main configuration module that selects the appropriate environment config
- `env.dev.ts` - Development environment configuration
- `env.test.ts` - Test environment configuration 
- `env.prod.ts` - Production environment configuration
- `credentials.ts` - Loads development credentials from `development-credentials.json`

## Using Development Credentials

For local development:

1. Copy the template:
   ```
   cp config/development-credentials.json.example config/development-credentials.json
   ```
   
   Or use the setup script:
   ```
   npm run setup-dev
   ```

2. Edit the file with your development credentials.

3. The file will be automatically detected and used in development mode.

## Environment Variables

Configuration can be overridden using environment variables. See the documentation for the complete list of supported variables.

## Documentation

For more details on the configuration system, see the [Configuration Documentation](../docs/configuration.md).