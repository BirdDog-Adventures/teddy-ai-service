/**
 * Configuration loader
 * Loads environment-specific configuration
 */

import * as dotenv from 'dotenv';
import * as winston from 'winston';
import { AppConfig } from '../src/types';
import { validateConfig, validateEnvironment } from '../src/utils/configValidator';
import devConfig from './env.dev';
import prodConfig from './env.prod';

// Load environment variables from .env file
dotenv.config();

// Create a simple logger instance for configuration (avoid circular dependency with logger.ts)
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  defaultMeta: { service: 'auth0-adapter', module: 'config' },
  transports: [
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.printf(({ level, message, timestamp, module }) => {
          return `${timestamp} [${module}] ${level}: ${message}`;
        })
      )
    })
  ]
});

// Validate environment variables
validateEnvironment();

const environment = process.env.NODE_ENV || 'development';

// Initialize config with the appropriate environment config
const config: AppConfig = environment === 'production' ? prodConfig : devConfig;

// Override with environment variables if present
if (process.env.PORT) {
  const port = parseInt(process.env.PORT, 10);
  if (isNaN(port) || port <= 0 || port > 65535) {
    logger.error(`Invalid PORT value: ${process.env.PORT}. Using default: ${config.server.port}`);
  } else {
    config.server.port = port;
  }
}

if (process.env.LOG_LEVEL) {
  config.server.logLevel = process.env.LOG_LEVEL;
}

if (process.env.AUTH0_DOMAIN) {
  config.auth0.domain = process.env.AUTH0_DOMAIN;
}

if (process.env.AUTH0_AUDIENCE) {
  config.auth0.audience = process.env.AUTH0_AUDIENCE;
}

if (process.env.ALLOWED_ORIGINS) {
  config.cors.origins = process.env.ALLOWED_ORIGINS.split(',');
}

if (process.env.REDIS_HOST) {
  config.redis.host = process.env.REDIS_HOST;
}

if (process.env.REDIS_PORT) {
  const redisPort = parseInt(process.env.REDIS_PORT, 10);
  if (isNaN(redisPort) || redisPort <= 0 || redisPort > 65535) {
    logger.error(`Invalid REDIS_PORT value: ${process.env.REDIS_PORT}. Using default: ${config.redis.port}`);
  } else {
    config.redis.port = redisPort;
  }
}

if (process.env.REDIS_USERNAME) {
  config.redis.username = process.env.REDIS_USERNAME;
}

if (process.env.REDIS_PASSWORD) {
  config.redis.password = process.env.REDIS_PASSWORD;
}

if (process.env.REDIS_SSL) {
  config.redis.ssl = process.env.REDIS_SSL.toLowerCase() === 'true';
}

// Validate the final configuration
validateConfig(config);

logger.info(`Configuration loaded successfully for ${environment} environment`);

export default config;