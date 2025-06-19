/**
 * Configuration validator
 * Validates configuration values at startup to prevent misconfiguration
 */

import { AppConfig } from '../types';
import { ConfigurationError } from './errors';

/**
 * Required fields in the configuration
 * Each entry is a path to a required field in the config object
 */
const REQUIRED_FIELDS = [
  'server.port',
  'server.logLevel',
  'server.environment',
  'auth0.domain',
  'auth0.audience',
  'cors.origins',
  'redis.host',
  'redis.port',
  'redis.ttl.token',
  'redis.ttl.permission',
  'redis.ttl.userPermission',
  'redis.ttl.resourcePermission'
];

/**
 * Field validation rules
 * Defines validation functions for specific fields
 */
const VALIDATION_RULES: Record<string, (value: any) => boolean> = {
  'server.port': (value) => typeof value === 'number' && value > 0 && value < 65536,
  'server.environment': (value) => ['development', 'production', 'test'].includes(value),
  'auth0.domain': (value) => typeof value === 'string' && value.includes('.') && value.length > 5,
  'auth0.audience': (value) => typeof value === 'string' && value.startsWith('http'),
  'cors.origins': (value) => Array.isArray(value) && value.length > 0 && value.every((origin: any) => typeof origin === 'string'),
  'redis.port': (value) => typeof value === 'number' && value > 0 && value < 65536,
  'redis.ttl.token': (value) => typeof value === 'number' && value > 0,
  'redis.ttl.permission': (value) => typeof value === 'number' && value > 0,
  'redis.ttl.userPermission': (value) => typeof value === 'number' && value > 0,
  'redis.ttl.resourcePermission': (value) => typeof value === 'number' && value > 0
};

/**
 * Validation messages for better error reporting
 */
const VALIDATION_MESSAGES: Record<string, string> = {
  'server.port': 'Server port must be a number between 1 and 65535',
  'server.environment': 'Server environment must be "development", "production", or "test"',
  'auth0.domain': 'Auth0 domain must be a valid domain name',
  'auth0.audience': 'Auth0 audience must be a valid URL',
  'cors.origins': 'CORS origins must be an array of URL strings',
  'redis.port': 'Redis port must be a number between 1 and 65535',
  'redis.ttl.token': 'Token TTL must be a positive number',
  'redis.ttl.permission': 'Permission TTL must be a positive number',
  'redis.ttl.userPermission': 'User permission TTL must be a positive number',
  'redis.ttl.resourcePermission': 'Resource permission TTL must be a positive number'
};

/**
 * Helper function to get a nested property from an object using a dot-notation path
 * @param obj - The object to search in
 * @param path - The dot-notation path to the property
 * @returns The value at the path or undefined if not found
 */
function getNestedProperty(obj: any, path: string): any {
  return path.split('.').reduce((prev, curr) => {
    return prev && prev[curr] !== undefined ? prev[curr] : undefined;
  }, obj);
}

/**
 * Check if required fields are present in configuration
 * @param config - The configuration object to validate
 * @throws ConfigurationError if any required field is missing
 */
export function validateRequiredFields(config: AppConfig): void {
  const missingFields: string[] = [];

  REQUIRED_FIELDS.forEach(field => {
    const value = getNestedProperty(config, field);
    if (value === undefined || value === null || value === '') {
      missingFields.push(field);
    }
  });

  if (missingFields.length > 0) {
    throw new ConfigurationError(
      `Missing required configuration fields: ${missingFields.join(', ')}`
    );
  }
}

/**
 * Validate configuration field values based on defined rules
 * @param config - The configuration object to validate
 * @throws ConfigurationError if any field value is invalid
 */
function validateFieldValues(config: AppConfig): void {
  const invalidFields: string[] = [];

  Object.entries(VALIDATION_RULES).forEach(([field, validationFn]) => {
    const value = getNestedProperty(config, field);
    
    // Only validate if the field exists (existence is checked in validateRequiredFields)
    if (value !== undefined && !validationFn(value)) {
      invalidFields.push(field);
    }
  });

  if (invalidFields.length > 0) {
    const errorDetails = invalidFields
      .map(field => `${field}: ${VALIDATION_MESSAGES[field] || 'Invalid value'}`)
      .join('; ');
    
    throw new ConfigurationError(
      `Invalid configuration values: ${errorDetails}`
    );
  }
}

/**
 * Validate the configuration object
 * @param config - The configuration object to validate
 * @throws ConfigurationError if the configuration is invalid
 */
export function validateConfig(config: AppConfig): void {
  // Check for required fields
  validateRequiredFields(config);
  
  // Validate field values
  validateFieldValues(config);
}

/**
 * Additional runtime environment validation
 * @throws ConfigurationError if required environment variables are invalid
 */
export function validateEnvironment(): void {
  // Validate NODE_ENV
  const nodeEnv = process.env.NODE_ENV;
  if (nodeEnv && !['development', 'production', 'test'].includes(nodeEnv)) {
    throw new ConfigurationError(
      `Invalid NODE_ENV value: ${nodeEnv}. Must be one of: development, production, test`
    );
  }

  // Validate that AWS_REGION is set if AWS_SECRET_NAME is provided
  if (process.env.AWS_SECRET_NAME && !process.env.AWS_REGION) {
    throw new ConfigurationError(
      'AWS_REGION must be set when AWS_SECRET_NAME is provided'
    );
  }
}