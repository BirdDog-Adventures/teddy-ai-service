import { validateConfig, validateEnvironment, validateRequiredFields } from '../src/utils/configValidator';
import { ConfigurationError } from '../src/utils/errors';
import { AppConfig } from '../src/types';

describe('Configuration Validator', () => {
  const mockValidConfig: AppConfig = {
    server: {
      port: 8080,
      logLevel: 'info',
      environment: 'development'
    },
    auth0: {
      domain: 'birddog-dev.us.auth0.com',
      audience: 'https://api-dev.birddogit.com',
      tokenLifetime: 86400
    },
    cors: {
      origins: ['http://localhost:3000']
    },
    redis: {
      host: 'localhost',
      port: 6379,
      ttl: {
        token: 300,
        permission: 300,
        userPermission: 1800,
        resourcePermission: 3600
      }
    }
  };

  describe('validateConfig', () => {
    it('should not throw error for valid configuration', () => {
      expect(() => validateConfig(mockValidConfig)).not.toThrow();
    });

    it('should throw ConfigurationError for missing required fields', () => {
      const invalidConfig = JSON.parse(JSON.stringify(mockValidConfig));
      // Remove required field
      delete invalidConfig.auth0.domain;

      expect(() => validateConfig(invalidConfig)).toThrow(ConfigurationError);
      expect(() => validateConfig(invalidConfig)).toThrow(/Missing required configuration fields/);
    });

    it('should throw ConfigurationError for invalid port', () => {
      const invalidConfig = JSON.parse(JSON.stringify(mockValidConfig));
      // Make sure the domain is valid since the first check is for required fields
      invalidConfig.server.port = -1;
      
      // Need to mock the validation process to test the validation rules
      // Mock the validateRequiredFields function to not throw
      jest.spyOn(validateRequiredFields, 'apply').mockImplementation(() => { return; });
      
      expect(() => validateConfig(invalidConfig)).toThrow(ConfigurationError);
      expect(() => validateConfig(invalidConfig)).toThrow(/Invalid configuration values/);
      
      // Restore the original function
      jest.spyOn(validateRequiredFields, 'apply').mockRestore();
    });

    it('should throw ConfigurationError for invalid environment', () => {
      const invalidConfig = JSON.parse(JSON.stringify(mockValidConfig));
      invalidConfig.server.environment = 'staging';
      
      // Mock the validateRequiredFields function to not throw
      jest.spyOn(validateRequiredFields, 'apply').mockImplementation(() => { return; });
      
      expect(() => validateConfig(invalidConfig)).toThrow(ConfigurationError);
      expect(() => validateConfig(invalidConfig)).toThrow(/Invalid configuration values/);
      expect(() => validateConfig(invalidConfig)).toThrow(/server.environment/);
      
      // Restore the original function
      jest.spyOn(validateRequiredFields, 'apply').mockRestore();
    });

    it('should throw ConfigurationError for invalid auth0 domain', () => {
      const invalidConfig = JSON.parse(JSON.stringify(mockValidConfig));
      invalidConfig.auth0.domain = 'invalid';
      
      // Mock the validateRequiredFields function to not throw
      jest.spyOn(validateRequiredFields, 'apply').mockImplementation(() => { return; });
      
      expect(() => validateConfig(invalidConfig)).toThrow(ConfigurationError);
      expect(() => validateConfig(invalidConfig)).toThrow(/Invalid configuration values/);
      
      // Restore the original function
      jest.spyOn(validateRequiredFields, 'apply').mockRestore();
    });

    it('should throw ConfigurationError for invalid CORS origins', () => {
      const invalidConfig = JSON.parse(JSON.stringify(mockValidConfig));
      invalidConfig.cors.origins = 'not-an-array';
      
      // Mock the validateRequiredFields function to not throw
      jest.spyOn(validateRequiredFields, 'apply').mockImplementation(() => { return; });
      
      expect(() => validateConfig(invalidConfig)).toThrow(ConfigurationError);
      expect(() => validateConfig(invalidConfig)).toThrow(/Invalid configuration values/);
      expect(() => validateConfig(invalidConfig)).toThrow(/cors.origins/);
      
      // Restore the original function
      jest.spyOn(validateRequiredFields, 'apply').mockRestore();
    });

    it('should throw ConfigurationError for empty CORS origins array', () => {
      const invalidConfig = JSON.parse(JSON.stringify(mockValidConfig));
      invalidConfig.cors.origins = [];
      
      // Mock the validateRequiredFields function to not throw
      jest.spyOn(validateRequiredFields, 'apply').mockImplementation(() => { return; });
      
      expect(() => validateConfig(invalidConfig)).toThrow(ConfigurationError);
      expect(() => validateConfig(invalidConfig)).toThrow(/Invalid configuration values/);
      expect(() => validateConfig(invalidConfig)).toThrow(/cors.origins/);
      
      // Restore the original function
      jest.spyOn(validateRequiredFields, 'apply').mockRestore();
    });

    it('should throw ConfigurationError for invalid Redis TTL values', () => {
      const invalidConfig = JSON.parse(JSON.stringify(mockValidConfig));
      invalidConfig.redis.ttl.token = -1;
      
      // Mock the validateRequiredFields function to not throw
      jest.spyOn(validateRequiredFields, 'apply').mockImplementation(() => { return; });
      
      expect(() => validateConfig(invalidConfig)).toThrow(ConfigurationError);
      expect(() => validateConfig(invalidConfig)).toThrow(/Invalid configuration values/);
      expect(() => validateConfig(invalidConfig)).toThrow(/redis.ttl.token/);
      
      // Restore the original function
      jest.spyOn(validateRequiredFields, 'apply').mockRestore();
    });
  });

  describe('validateEnvironment', () => {
    const originalEnv = process.env;
    
    beforeEach(() => {
      // Clear environment variables before each test
      jest.resetModules();
      process.env = { ...originalEnv };
    });
    
    afterAll(() => {
      // Restore environment variables
      process.env = originalEnv;
    });

    it('should not throw error for valid environment variables', () => {
      process.env.NODE_ENV = 'development';
      process.env.AWS_REGION = 'us-east-1';
      process.env.AWS_SECRET_NAME = 'my-secret';
      
      expect(() => validateEnvironment()).not.toThrow();
    });

    it('should throw ConfigurationError for invalid NODE_ENV', () => {
      process.env.NODE_ENV = 'invalid';
      
      expect(() => validateEnvironment()).toThrow(ConfigurationError);
      expect(() => validateEnvironment()).toThrow(/Invalid NODE_ENV value/);
    });

    it('should throw ConfigurationError for missing AWS_REGION when AWS_SECRET_NAME is set', () => {
      delete process.env.AWS_REGION;
      process.env.AWS_SECRET_NAME = 'my-secret';
      
      expect(() => validateEnvironment()).toThrow(ConfigurationError);
      expect(() => validateEnvironment()).toThrow(/AWS_REGION must be set/);
    });

    it('should not throw error if both AWS environment variables are missing', () => {
      delete process.env.AWS_REGION;
      delete process.env.AWS_SECRET_NAME;
      
      expect(() => validateEnvironment()).not.toThrow();
    });
  });
});