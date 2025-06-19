import * as _fs from 'fs';
import _path from 'path';
import * as _SecManager from '@aws-sdk/client-secrets-manager';
import { _createLogger } from '../src/utils/logger';

// Create mocks first
const mockLogger = {
  debug: jest.fn(),
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn()
};

const mockAwsClient = {
  send: jest.fn()
};

const mockExistsSync = jest.fn();
const mockReadFileSync = jest.fn();

// Apply mocks before imports
jest.mock('../src/utils/logger', () => ({
  createLogger: jest.fn().mockReturnValue(mockLogger)
}));

jest.mock('fs', () => ({
  ...jest.requireActual('fs'),
  existsSync: (...args: any[]) => mockExistsSync(...args),
  readFileSync: (...args: any[]) => mockReadFileSync(...args)
}));

const _mockGetSecretValue = jest.fn();
const MockSecretsManager = jest.fn().mockImplementation(() => mockAwsClient);

jest.mock('@aws-sdk/client-secrets-manager', () => {
  const actual = jest.requireActual('@aws-sdk/client-secrets-manager');
  return {
    ...actual,
    SecretsManager: MockSecretsManager,
    GetSecretValueCommand: jest.fn().mockImplementation((params: any) => ({
      ...params,
      isGetSecretValueCommand: true
    }))
  };
});

// Now import the module
// Use import statement instead of require
import secretsManager from '../src/utils/secretsManager';

describe('Secrets Manager', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });
  
  describe('Class initialization', () => {
    it('should initialize with expected structure', () => {
      expect(secretsManager).toBeDefined();
      expect(typeof secretsManager.getSecret).toBe('function');
      expect(typeof secretsManager.loadSecrets).toBe('function');
    });
  });
  
  describe('loadSecrets', () => {
    it('should load secrets from local file in development', async () => {
      process.env.NODE_ENV = 'development';
      
      // Mock credentials file exists
      mockExistsSync.mockReturnValue(true);
      
      // Mock credentials content
      const mockCredentials = {
        auth0: {
          clientId: 'test-client-id',
          clientSecret: 'test-client-secret'
        },
        redis: {
          username: 'test-user',
          password: 'test-pass',
          tls: false
        }
      };
      
      mockReadFileSync.mockReturnValue(JSON.stringify(mockCredentials));
      
      // Get fresh instance to ensure proper env setup
      jest.resetModules();
      secretsManager = require('../src/utils/secretsManager');
      
      const result = await secretsManager.loadSecrets();
      
      expect(result).toBe(true);
      expect(mockLogger.info).toHaveBeenCalledWith(
        expect.stringContaining('Loaded secrets from')
      );
    });
    
    it('should handle missing credentials file in development', async () => {
      process.env.NODE_ENV = 'development';
      process.env.REDIS_USERNAME = 'env-user';
      process.env.REDIS_PASSWORD = 'env-pass';
      process.env.REDIS_SSL = 'true';
      process.env.AUTH0_CLIENT_ID = 'env-client-id';
      process.env.AUTH0_CLIENT_SECRET = 'env-client-secret';
      
      // Mock file doesn't exist
      mockExistsSync.mockReturnValue(false);
      
      // Get fresh instance
      jest.resetModules();
      secretsManager = require('../src/utils/secretsManager');
      
      const result = await secretsManager.loadSecrets();
      
      expect(result).toBe(true);
      expect(mockLogger.warn).toHaveBeenCalledWith(
        expect.stringContaining('Credentials file not found')
      );
    });
    
    it('should initialize AWS client in production', async () => {
      process.env.NODE_ENV = 'production';
      
      // Get fresh instance
      jest.resetModules();
      secretsManager = require('../src/utils/secretsManager');
      
      const result = await secretsManager.loadSecrets();
      
      expect(result).toBe(true);
      expect(MockSecretsManager).toHaveBeenCalledWith({ region: 'us-east-1' });
      expect(mockLogger.info).toHaveBeenCalledWith('AWS Secrets Manager client initialized');
    });
    
    it('should handle initialization errors', async () => {
      process.env.NODE_ENV = 'development';
      
      // Mock file exists but throws on read
      mockExistsSync.mockReturnValue(true);
      mockReadFileSync.mockImplementation(() => {
        throw new Error('File read error');
      });
      
      // Get fresh instance
      jest.resetModules();
      secretsManager = require('../src/utils/secretsManager');
      
      const result = await secretsManager.loadSecrets();
      
      expect(result).toBe(false);
      expect(mockLogger.error).toHaveBeenCalledWith(
        expect.stringContaining('Failed to load local secrets'),
        expect.anything()
      );
    });
    
    it('should skip loading if already loaded', async () => {
      process.env.NODE_ENV = 'development';
      
      // Get fresh instance
      jest.resetModules();
      secretsManager = require('../src/utils/secretsManager');
      
      // Mock secrets are already loaded
      // In TypeScript we need to work around private property access
      // Instead we'll test the public behavior
      
      // First successful load
      mockExistsSync.mockReturnValue(true);
      mockReadFileSync.mockReturnValue('{}');
      await secretsManager.loadSecrets();
      
      // Reset mocks to check they're not called again
      mockExistsSync.mockClear();
      mockReadFileSync.mockClear();
      
      // Second load should skip work
      const result = await secretsManager.loadSecrets();
      
      expect(result).toBe(true);
      expect(mockReadFileSync).not.toHaveBeenCalled();
    });
  });
  
  // In TypeScript, testing private methods directly is not recommended
  // Instead, test the public API that uses these private methods
  
  describe('getSecret', () => {
    beforeEach(() => {
      // Reset mocks
      jest.clearAllMocks();
      process.env.NODE_ENV = 'development';
    });
    
    it('should initialize if not already loaded', async () => {
      // Mock successful initialization
      mockExistsSync.mockReturnValue(true);
      mockReadFileSync.mockReturnValue(JSON.stringify({ 
        test: { key: 'loaded' } 
      }));
      
      // Get fresh instance
      jest.resetModules();
      secretsManager = require('../src/utils/secretsManager');
      
      const result = await secretsManager.getSecret('test.key');
      
      expect(result).toBe('loaded');
    });
    
    it('should get AWS secret in production', async () => {
      // Set up environment
      process.env.NODE_ENV = 'production';
      
      // Mock AWS response
      mockAwsClient.send.mockImplementation(() => {
        return Promise.resolve({
          SecretString: JSON.stringify({ secret: 'aws-secret-value' })
        });
      });
      
      // Get fresh instance
      jest.resetModules();
      secretsManager = require('../src/utils/secretsManager');
      await secretsManager.loadSecrets();
      
      const result = await secretsManager.getSecret('aws-secret-path');
      
      expect(mockAwsClient.send).toHaveBeenCalled();
      expect(result).toEqual({ secret: 'aws-secret-value' });
    });
    
    
    it('should support default values', async () => {
      // Get fresh instance
      jest.resetModules();
      secretsManager = require('../src/utils/secretsManager');
      
      const result = await secretsManager.getSecret('nonexistent.key', 'default-value');
      
      expect(result).toBe('default-value');
    });
  });
});
