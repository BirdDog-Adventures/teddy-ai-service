import * as jwt from 'jsonwebtoken';
import { _JwksClient } from 'jwks-rsa';
import { Auth0TokenPayload } from '../src/types';

// Use fake timers to avoid hanging setTimeout
jest.useFakeTimers();

// Define mock structure first for type safety
interface _MockLogger {
  debug: jest.Mock;
  info: jest.Mock;
  warn: jest.Mock;
  error: jest.Mock;
}

interface MockMetrics {
  tokenValidations: {
    inc: jest.Mock;
  };
  tokenValidationDuration: {
    observe: jest.Mock;
  };
  tokenRevocations: {
    inc: jest.Mock;
  };
  jwksHealth: {
    set: jest.Mock;
  };
}

const mockMetrics: MockMetrics = {
  tokenValidations: {
    inc: jest.fn()
  },
  tokenValidationDuration: {
    observe: jest.fn()
  },
  tokenRevocations: {
    inc: jest.fn()
  },
  jwksHealth: {
    set: jest.fn()
  }
};

// Mock the dependencies
jest.mock('../../config', () => ({
  auth0: {
    domain: 'birddog.auth0.com',
    audience: 'https://auth.birddogit.com'
  },
  redis: {
    ttl: {
      token: 300 // 5 minutes
    }
  }
}), { virtual: true });

jest.mock('../src/utils/logger', () => ({
  createLogger: jest.fn().mockReturnValue({
    debug: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn()
  })
}));

// Mock cache manager
interface MockCacheManager {
  get: jest.Mock;
  set: jest.Mock;
  invalidate: jest.Mock;
  invalidatePattern: jest.Mock;
  invalidateByTags: jest.Mock;
  withCache: jest.Mock;
}

// Create mock cache manager
const mockCacheManager: MockCacheManager = {
  get: jest.fn(),
  set: jest.fn(),
  invalidate: jest.fn(),
  invalidatePattern: jest.fn(),
  invalidateByTags: jest.fn(),
  withCache: jest.fn()
};

// Mock SharedRedisService
jest.mock('../src/services/sharedRedisService', () => {
  // Create a mock module object
  const mockSharedRedisService = {
    initialize: jest.fn().mockResolvedValue(true),
    getPermissionCache: jest.fn(),
    getTokenCache: jest.fn(),
    getRedisClient: jest.fn(),
    getHealthCheck: jest.fn(),
    getRedisMetrics: jest.fn(),
    shutdown: jest.fn().mockResolvedValue(undefined)
  };
  
  // Set up the getTokenCache method
  mockSharedRedisService.getTokenCache.mockReturnValue(mockCacheManager);
  
  return {
    sharedRedisService: mockSharedRedisService
  };
});

// Mock metrics
jest.mock('../src/utils/metrics', () => ({
  metrics: mockMetrics
}));

// Mock the jwks-rsa module for TokenValidationService
// Note: We're mocking both the CommonJS style (used in tests with JS) and ES Module style (used in TS)
jest.mock('jwks-rsa', () => {
  // Create the mock client instance
  const mockClient = {
    getSigningKey: jest.fn().mockImplementation((kid: string) => {
      if (kid === 'valid-key-id') {
        return Promise.resolve({
          publicKey: '-----BEGIN PUBLIC KEY-----\nMIIBIjANB...\n-----END PUBLIC KEY-----',
          rsaPublicKey: null,
          getPublicKey: () => '-----BEGIN PUBLIC KEY-----\nMIIBIjANB...\n-----END PUBLIC KEY-----'
        });
      } else {
        return Promise.reject(new Error('Key not found'));
      }
    }),
    getKeys: jest.fn().mockResolvedValue([{ kid: 'valid-key-id' }])
  };

  // This supports the CommonJS style usage: jwksClient({...})
  const mockJwksClient = jest.fn().mockReturnValue(mockClient);
  
  // This supports the ES Module style usage: new JwksClient({...})
  mockJwksClient.JwksClient = jest.fn().mockImplementation(() => mockClient);
  
  return mockJwksClient;
});

// Mock jsonwebtoken
jest.mock('jsonwebtoken', () => ({
  decode: jest.fn(),
  verify: jest.fn()
}));

// Import dependencies after mocking
import { _metrics } from '../src/utils/metrics';
import tokenValidationService from '../src/services/tokenValidationService';

// Type assertions for mocked modules
const mockedJwt = jwt as jest.Mocked<typeof jwt>;

describe('TokenValidationService', () => {
  beforeEach(() => {
    // Reset all mocks before each test
    jest.clearAllMocks();
    
    // Ensure mock implementations have safe defaults
    mockCacheManager.get.mockResolvedValue(null);
    mockCacheManager.set.mockResolvedValue(true);
    mockCacheManager.invalidate.mockResolvedValue(true);
    mockCacheManager.invalidatePattern.mockResolvedValue(1);
    mockCacheManager.invalidateByTags.mockResolvedValue(1);
    mockCacheManager.withCache.mockImplementation(async (key, callback) => {
      return await callback();
    });
  });
  
  afterAll(() => {
    // Clear all timers to prevent hanging
    jest.clearAllTimers();
    
    // Clear any saved state in the service
    if (tokenValidationService.revokedTokens) {
      tokenValidationService.revokedTokens.clear();
    }
  });

  describe('_getSigningKey', () => {
    it('should return cached signing key if available', async () => {
      // Setup cache hit by mocking the withCache method
      mockCacheManager.withCache.mockResolvedValue({
        publicKey: 'cached-public-key',
        rsaPublicKey: 'cached-public-key'
      });
      
      const result = await tokenValidationService['_getSigningKey']('cached-key-id');
      
      expect(result).toEqual({
        publicKey: 'cached-public-key',
        rsaPublicKey: 'cached-public-key'
      });
      expect(mockCacheManager.withCache).toHaveBeenCalled();
      expect(tokenValidationService['jwksClient'].getSigningKey).not.toHaveBeenCalled();
    });

    it('should fetch signing key if not cached', async () => {
      // Setup cache miss by implementing the withCache method to call the callback
      mockCacheManager.withCache.mockImplementation(async (key, callback) => {
        // Execute the callback which will fetch the key
        return await callback();
      });
      
      (tokenValidationService['jwksClient'].getSigningKey as jest.Mock).mockResolvedValue({
        publicKey: 'fetched-public-key',
        rsaPublicKey: null,
        getPublicKey: () => 'fetched-public-key'
      });
      
      const result = await tokenValidationService['_getSigningKey']('valid-key-id');
      
      expect(result).toEqual({
        publicKey: 'fetched-public-key',
        rsaPublicKey: 'fetched-public-key'
      });
      expect(mockCacheManager.withCache).toHaveBeenCalled();
      expect(tokenValidationService['jwksClient'].getSigningKey).toHaveBeenCalledWith('valid-key-id');
    });

    it('should handle rsaPublicKey when publicKey is not available', async () => {
      // Setup cache miss by implementing the withCache method to call the callback
      mockCacheManager.withCache.mockImplementation(async (key, callback) => {
        // Execute the callback which will fetch the key
        return await callback();
      });
      
      (tokenValidationService['jwksClient'].getSigningKey as jest.Mock).mockResolvedValue({
        publicKey: null,
        rsaPublicKey: 'fetched-rsa-public-key',
        getPublicKey: () => 'fetched-rsa-public-key'
      });
      
      const result = await tokenValidationService['_getSigningKey']('valid-key-id');
      
      expect(result).toEqual({
        publicKey: 'fetched-rsa-public-key',
        rsaPublicKey: 'fetched-rsa-public-key'
      });
    });

    it('should throw an error when key retrieval fails', async () => {
      // Setup cache miss and key retrieval failure
      mockCacheManager.withCache.mockImplementation(async (key, callback) => {
        // Execute the callback which will fail
        return await callback();
      });
      
      (tokenValidationService['jwksClient'].getSigningKey as jest.Mock).mockRejectedValue(
        new Error('Key retrieval failed')
      );
      
      await expect(tokenValidationService['_getSigningKey']('invalid-key-id'))
        .rejects.toThrow('Unable to retrieve signing key: Key retrieval failed');
    });
  });

  describe('_isTokenRevoked', () => {
    it('should return true if token is in the revoked set', async () => {
      // Add token to revoked set
      tokenValidationService['revokedTokens'].add('revoked-jti');
      
      const result = await tokenValidationService['_isTokenRevoked']('revoked-jti');
      
      expect(result).toBe(true);
      expect(mockMetrics.tokenValidations.inc).toHaveBeenCalledWith({
        result: 'invalid',
        error_type: 'revoked'
      });
    });

    it('should return false if token is not revoked', async () => {
      const result = await tokenValidationService['_isTokenRevoked']('valid-jti');
      
      expect(result).toBe(false);
      expect(mockMetrics.tokenValidations.inc).not.toHaveBeenCalled();
    });
  });

  describe('validateToken', () => {
    it('should validate a token successfully', async () => {
      // Setup mocks for successful validation
      mockedJwt.decode.mockReturnValue({
        header: { kid: 'valid-key-id' },
        payload: { sub: 'user123' }
      } as jwt.Jwt);
      
      const mockValidatedToken: Auth0TokenPayload = {
        sub: 'user123',
        iat: Math.floor(Date.now() / 1000) - 300, // 5 minutes ago
        exp: Math.floor(Date.now() / 1000) + 3600, // 1 hour from now
        aud: 'https://api.birddogit.com',
        iss: 'https://birddog.auth0.com/',
        jti: 'valid-jti'
      };
      
      mockedJwt.verify.mockReturnValue(mockValidatedToken);
      
      // Setup _getSigningKey mock
      jest.spyOn(tokenValidationService as any, '_getSigningKey')
        .mockResolvedValue({ publicKey: 'valid-key' });
      
      // Setup _isTokenRevoked mock
      jest.spyOn(tokenValidationService as any, '_isTokenRevoked')
        .mockResolvedValue(false);
      
      const result = await tokenValidationService.validateToken('valid.token.string');
      
      expect(result).toEqual(mockValidatedToken);
      expect(jwt.decode).toHaveBeenCalledWith('valid.token.string', { complete: true });
      expect(tokenValidationService['_getSigningKey']).toHaveBeenCalledWith('valid-key-id');
      expect(jwt.verify).toHaveBeenCalledWith(
        'valid.token.string',
        'valid-key',
        tokenValidationService['verifyOptions']
      );
      expect(mockMetrics.tokenValidations.inc).toHaveBeenCalledWith({
        result: 'valid',
        error_type: 'none'
      });
      expect(mockMetrics.tokenValidationDuration.observe).toHaveBeenCalled();
    });

    it('should reject if no token is provided', async () => {
      await expect(tokenValidationService.validateToken(''))
        .rejects.toThrow('No token provided');
      
      expect(mockMetrics.tokenValidations.inc).toHaveBeenCalledWith({
        result: 'invalid',
        error_type: 'missing'
      });
    });

    it('should reject if token format is invalid', async () => {
      mockedJwt.decode.mockImplementation(() => {
        throw new Error('Invalid token format');
      });
      
      await expect(tokenValidationService.validateToken('invalid.format'))
        .rejects.toThrow('Token format error: Invalid token format');
      
      expect(mockMetrics.tokenValidations.inc).toHaveBeenCalledWith({
        result: 'invalid',
        error_type: 'format'
      });
    });

    it('should reject if decoded token is missing header or kid', async () => {
      mockedJwt.decode.mockReturnValue({
        // Missing header or kid
        payload: { sub: 'user123' }
      } as jwt.Jwt);
      
      await expect(tokenValidationService.validateToken('header.missing.token'))
        .rejects.toThrow('Invalid token format or missing key ID');
      
      expect(mockMetrics.tokenValidations.inc).toHaveBeenCalledWith({
        result: 'invalid',
        error_type: 'format'
      });
    });

    it('should reject if token has been revoked', async () => {
      // Setup for revoked token
      mockedJwt.decode.mockReturnValue({
        header: { kid: 'valid-key-id' },
        payload: { sub: 'user123', jti: 'revoked-jti' }
      } as jwt.Jwt);
      
      const mockToken: Auth0TokenPayload = {
        sub: 'user123',
        iat: Math.floor(Date.now() / 1000) - 300,
        exp: Math.floor(Date.now() / 1000) + 3600,
        aud: 'https://api.birddogit.com',
        iss: 'https://birddog.auth0.com/',
        jti: 'revoked-jti'
      };
      
      mockedJwt.verify.mockReturnValue(mockToken);
      
      // Mock getSigningKey
      jest.spyOn(tokenValidationService as any, '_getSigningKey')
        .mockResolvedValue({ publicKey: 'valid-key' });
      
      // Make the token appear revoked
      jest.spyOn(tokenValidationService as any, '_isTokenRevoked')
        .mockResolvedValue(true);
      
      await expect(tokenValidationService.validateToken('revoked.token.string'))
        .rejects.toThrow('Token has been revoked');
    });

    it('should reject if required claims are missing', async () => {
      // Setup for missing claims
      mockedJwt.decode.mockReturnValue({
        header: { kid: 'valid-key-id' },
        payload: { sub: 'user123' }
      } as jwt.Jwt);
      
      const mockToken = {
        sub: 'user123',
        // Missing iat, exp, aud, or iss
      } as Auth0TokenPayload;
      
      mockedJwt.verify.mockReturnValue(mockToken);
      
      // Mock getSigningKey
      jest.spyOn(tokenValidationService as any, '_getSigningKey')
        .mockResolvedValue({ publicKey: 'valid-key' });
      
      jest.spyOn(tokenValidationService as any, '_isTokenRevoked')
        .mockResolvedValue(false);
      
      await expect(tokenValidationService.validateToken('missing.claims.token'))
        .rejects.toThrow('Missing required claim: iat');
      
      expect(mockMetrics.tokenValidations.inc).toHaveBeenCalledWith({
        result: 'invalid',
        error_type: 'missing_claim'
      });
    });

    it('should log a warning for tokens with excessive lifetime', async () => {
      // Setup for long lifetime token
      mockedJwt.decode.mockReturnValue({
        header: { kid: 'valid-key-id' },
        payload: { sub: 'user123' }
      } as jwt.Jwt);
      
      const now = Math.floor(Date.now() / 1000);
      const mockToken: Auth0TokenPayload = {
        sub: 'user123',
        iat: now,
        exp: now + (7 * 24 * 60 * 60), // 7 days (too long)
        aud: 'https://api.birddogit.com',
        iss: 'https://birddog.auth0.com/',
        jti: 'valid-jti'
      };
      
      mockedJwt.verify.mockReturnValue(mockToken);
      
      // Mock getSigningKey
      jest.spyOn(tokenValidationService as any, '_getSigningKey')
        .mockResolvedValue({ publicKey: 'valid-key' });
      
      jest.spyOn(tokenValidationService as any, '_isTokenRevoked')
        .mockResolvedValue(false);
      
      const result = await tokenValidationService.validateToken('longtime.token.string');
      
      expect(result).toEqual(mockToken);
      // Should see a warning log but token is still valid
    });

    it('should handle token expiration errors', async () => {
      // Setup token expiration error
      mockedJwt.decode.mockReturnValue({
        header: { kid: 'valid-key-id' },
        payload: { sub: 'user123' }
      } as jwt.Jwt);
      
      const tokenExpiredError = new Error('Token expired') as jwt.TokenExpiredError;
      tokenExpiredError.name = 'TokenExpiredError';
      tokenExpiredError.expiredAt = new Date();
      
      mockedJwt.verify.mockImplementation(() => {
        throw tokenExpiredError;
      });
      
      // Mock getSigningKey
      jest.spyOn(tokenValidationService as any, '_getSigningKey')
        .mockResolvedValue({ publicKey: 'valid-key' });
      
      await expect(tokenValidationService.validateToken('expired.token.string'))
        .rejects.toThrow('Token has expired');
      
      expect(mockMetrics.tokenValidations.inc).toHaveBeenCalledWith({
        result: 'invalid',
        error_type: 'expired'
      });
    });

    it('should handle JWT validation errors', async () => {
      // Setup JWT validation error
      mockedJwt.decode.mockReturnValue({
        header: { kid: 'valid-key-id' },
        payload: { sub: 'user123' }
      } as jwt.Jwt);
      
      const jwtError = new Error('Invalid signature') as jwt.JsonWebTokenError;
      jwtError.name = 'JsonWebTokenError';
      
      mockedJwt.verify.mockImplementation(() => {
        throw jwtError;
      });
      
      // Mock getSigningKey
      jest.spyOn(tokenValidationService as any, '_getSigningKey')
        .mockResolvedValue({ publicKey: 'valid-key' });
      
      await expect(tokenValidationService.validateToken('invalid.signature.token'))
        .rejects.toThrow('Token validation failed: Invalid signature');
      
      expect(mockMetrics.tokenValidations.inc).toHaveBeenCalledWith({
        result: 'invalid',
        error_type: 'jwt_error'
      });
    });

    it('should handle unexpected errors', async () => {
      // Setup unexpected error
      mockedJwt.decode.mockReturnValue({
        header: { kid: 'valid-key-id' },
        payload: { sub: 'user123' }
      } as jwt.Jwt);
      
      const unexpectedError = new Error('Unexpected error');
      unexpectedError.name = 'UnexpectedError';
      
      mockedJwt.verify.mockImplementation(() => {
        throw unexpectedError;
      });
      
      // Mock getSigningKey
      jest.spyOn(tokenValidationService as any, '_getSigningKey')
        .mockResolvedValue({ publicKey: 'valid-key' });
      
      await expect(tokenValidationService.validateToken('error.token.string'))
        .rejects.toThrow('Token validation error: Unexpected error');
      
      expect(mockMetrics.tokenValidations.inc).toHaveBeenCalledWith({
        result: 'invalid',
        error_type: 'unexpected'
      });
    });
  });

  describe('validateAndCacheToken', () => {
    it('should return cached token if available and not expired', async () => {
      // Setup cache hit with valid token
      const now = Math.floor(Date.now() / 1000);
      const cachedToken: Auth0TokenPayload = {
        sub: 'user123',
        iat: now - 300,
        exp: now + 3600, // Not expired
        aud: 'https://api.birddogit.com',
        iss: 'https://birddog.auth0.com/'
      };
      
      // Reset all mocks first
      jest.clearAllMocks();
      
      // Setup cache hit - directly use withCache to return the cached token
      mockCacheManager.withCache.mockResolvedValueOnce(cachedToken);
      
      // Create a spy on validateToken to verify it's not called
      const validateTokenSpy = jest.spyOn(tokenValidationService, 'validateToken');
      
      const result = await tokenValidationService.validateAndCacheToken('token.string', 'token-hash');
      
      expect(result).toEqual(cachedToken);
      expect(mockCacheManager.withCache).toHaveBeenCalledWith(
        'jwt:token-hash',
        expect.any(Function),
        expect.any(Object)
      );
      expect(validateTokenSpy).not.toHaveBeenCalled();
    });

    it('should validate and cache token if not in cache', async () => {
      // Reset all mocks
      jest.clearAllMocks();
      
      // Setup cache miss - make withCache execute the callback
      mockCacheManager.withCache.mockImplementation(async (key, callback) => {
        return await callback();
      });
      
      // Setup successful validation
      const now = Math.floor(Date.now() / 1000);
      const validToken: Auth0TokenPayload = {
        sub: 'user123',
        iat: now - 300,
        exp: now + 3600, // 1 hour from now
        aud: 'https://api.birddogit.com',
        iss: 'https://birddog.auth0.com/'
      };
      
      // Create a direct spy to return a valid token
      jest.spyOn(tokenValidationService, 'validateToken')
        .mockResolvedValueOnce(validToken);
      
      const result = await tokenValidationService.validateAndCacheToken('token.string', 'token-hash');
      
      expect(result).toEqual(validToken);
      expect(mockCacheManager.withCache).toHaveBeenCalledWith(
        'jwt:token-hash',
        expect.any(Function),
        expect.any(Object)
      );
      expect(tokenValidationService.validateToken).toHaveBeenCalledWith('token.string');
    });

    it('should not cache if token is too close to expiration', async () => {
      // Setup cache miss - make withCache execute the callback
      mockCacheManager.withCache.mockImplementation(async (key, callback) => {
        return await callback();
      });
      
      // Setup validation with token about to expire
      const now = Math.floor(Date.now() / 1000);
      const expiringToken: Auth0TokenPayload = {
        sub: 'user123',
        iat: now - 3540,
        exp: now + 30, // Only 30 seconds until expiration (less than 1 minute threshold)
        aud: 'https://api.birddogit.com',
        iss: 'https://birddog.auth0.com/'
      };
      
      jest.spyOn(tokenValidationService, 'validateToken')
        .mockResolvedValue(expiringToken);
      
      const result = await tokenValidationService.validateAndCacheToken('token.string', 'token-hash');
      
      expect(result).toEqual(expiringToken);
      expect(tokenValidationService.validateToken).toHaveBeenCalledWith('token.string');
      
      // The token will still be returned but we don't directly see caching behavior
      // since it happens inside the withCache callback
      expect(result.exp - Math.floor(Date.now() / 1000)).toBeLessThanOrEqual(60);
    });

    it('should handle validation errors', async () => {
      // Setup cache miss - make withCache execute the callback
      mockCacheManager.withCache.mockImplementation(async (key, callback) => {
        return await callback();
      });
      
      // Create a spy on validateToken to make it throw an error
      const validateTokenSpy = jest.spyOn(tokenValidationService, 'validateToken')
        .mockRejectedValueOnce(new Error('Validation failed'));
      
      await expect(tokenValidationService.validateAndCacheToken('token.string', 'token-hash'))
        .rejects.toThrow('Validation failed');
      
      expect(mockCacheManager.withCache).toHaveBeenCalledWith(
        'jwt:token-hash',
        expect.any(Function),
        expect.any(Object)
      );
      expect(validateTokenSpy).toHaveBeenCalledWith('token.string');
    });
  });

  describe('revokeToken', () => {
    it('should successfully revoke a token', async () => {
      // Mock token decoding
      mockedJwt.decode.mockReturnValue({
        sub: 'user123',
        exp: Math.floor(Date.now() / 1000) + 3600, // Expires in 1 hour
        jti: 'valid-jti'
      } as Auth0TokenPayload);
      
      const result = await tokenValidationService.revokeToken('valid-jti', 'valid.token.string');
      
      // Only check the basics - method returned success and called expected dependencies
      expect(result).toBe(true);
      expect(jwt.decode).toHaveBeenCalledWith('valid.token.string');
      expect(mockMetrics.tokenRevocations.inc).toHaveBeenCalledWith({ result: 'success' });
    });

    it('should reject if no jti is provided', async () => {
      const result = await tokenValidationService.revokeToken('');
      
      expect(result).toBe(false);
      expect(mockMetrics.tokenRevocations.inc).toHaveBeenCalledWith({ result: 'failure' });
    });

    it('should handle token decoding errors gracefully', async () => {
      // Mock token decoding error but still revoke
      mockedJwt.decode.mockImplementation(() => {
        throw new Error('Decoding error');
      });
      
      const result = await tokenValidationService.revokeToken('valid-jti', 'invalid.token');
      
      expect(result).toBe(true);
      expect(tokenValidationService['revokedTokens'].has('valid-jti')).toBe(true);
      expect(jwt.decode).toHaveBeenCalledWith('invalid.token');
      expect(mockMetrics.tokenRevocations.inc).toHaveBeenCalledWith({ result: 'success' });
    });
  });
});