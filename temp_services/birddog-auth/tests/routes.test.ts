import { Request, Response, NextFunction } from 'express';
import { Auth0TokenPayload, TokenRefreshResponse } from '../src/types';
import express from 'express';
import request from 'supertest';

// Define interfaces for mocks
interface MockJwtMiddleware {
  validateJwt: jest.Mock;
  checkJwksHealth: jest.Mock;
}

interface MockAuth0Service {
  extractUserInfo: jest.Mock;
  checkPermission: jest.Mock;
  invalidateUserPermissions: jest.Mock;
  invalidateResourcePermissions: jest.Mock;
}

interface MockTokenValidationService {
  validateAndCacheToken: jest.Mock;
  revokeToken: jest.Mock;
}

interface MockTokenRefreshService {
  refreshToken: jest.Mock;
  exchangeCodeForTokens: jest.Mock;
}

interface MockPermissionCacheService {
  invalidateAllPermissions: jest.Mock;
}

interface MockLogger {
  debug: jest.Mock;
  info: jest.Mock;
  warn: jest.Mock;
  error: jest.Mock;
}

// Create mock objects with proper typing
const mockJwtMiddleware: MockJwtMiddleware = {
  validateJwt: jest.fn((req: Request, res: Response, next: NextFunction) => next()),
  checkJwksHealth: jest.fn().mockResolvedValue(true)
};

const mockAuth0Service: MockAuth0Service = {
  extractUserInfo: jest.fn(),
  checkPermission: jest.fn(),
  invalidateUserPermissions: jest.fn(),
  invalidateResourcePermissions: jest.fn()
};

const mockTokenValidationService: MockTokenValidationService = {
  validateAndCacheToken: jest.fn(),
  revokeToken: jest.fn()
};

const mockTokenRefreshService: MockTokenRefreshService = {
  refreshToken: jest.fn(),
  exchangeCodeForTokens: jest.fn()
};

const mockPermissionCacheService: MockPermissionCacheService = {
  invalidateAllPermissions: jest.fn()
};

const mockLogger: MockLogger = {
  debug: jest.fn(),
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn()
};

// Mock jsonwebtoken
const mockJwt = {
  decode: jest.fn()
};

// Mock dependencies
jest.mock('../src/middleware/jwtMiddleware', () => mockJwtMiddleware);

jest.mock('../src/services/auth0Service', () => mockAuth0Service);

jest.mock('../src/services/tokenValidationService', () => mockTokenValidationService);

jest.mock('../src/services/tokenRefreshService', () => mockTokenRefreshService);

jest.mock('../src/services/permissionCacheService', () => mockPermissionCacheService);

jest.mock('../src/utils/logger', () => ({
  createLogger: jest.fn().mockReturnValue(mockLogger)
}));

jest.mock('jsonwebtoken', () => mockJwt);

// Import dependencies after mocking
import routes from '../src/routes/index';
import { createErrorHandler } from '../src/utils/errors';

// Set up the Express app with the routes
const app = express();
app.use(express.json());
app.use('/auth', routes);

// Add our custom error handler
app.use(createErrorHandler(mockLogger));

describe('Auth Routes', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('GET /auth/health', () => {
    it('should return healthy status when jwks is healthy', async () => {
      mockJwtMiddleware.checkJwksHealth.mockResolvedValue(true);

      const response = await request(app).get('/auth/health');

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('healthy');
      expect(response.body.components.jwks).toBe('healthy');
    });

    it('should return degraded status when jwks is unhealthy', async () => {
      mockJwtMiddleware.checkJwksHealth.mockResolvedValue(false);

      const response = await request(app).get('/auth/health');

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('degraded');
      expect(response.body.components.jwks).toBe('unhealthy');
    });
  });

  describe('GET /auth/verify', () => {
    it('should return 401 when no authorization header is present', async () => {
      const response = await request(app).get('/auth/verify');

      expect(response.status).toBe(401);
      expect(response.body.valid).toBe(false);
      expect(response.body.error).toBe('missing_token');
    });

    it('should return 401 when authorization format is invalid', async () => {
      const response = await request(app)
        .get('/auth/verify')
        .set('Authorization', 'InvalidFormat');

      expect(response.status).toBe(401);
      expect(response.body.valid).toBe(false);
      expect(response.body.error).toBe('invalid_token_format');
    });

    it('should return 200 with user info for valid token', async () => {
      // Mock successful token validation
      const validatedToken: Auth0TokenPayload = {
        sub: 'auth0|123456',
        iat: Math.floor(Date.now() / 1000) - 300,
        exp: Math.floor(Date.now() / 1000) + 3600,
        aud: 'https://api.birddogit.com',
        iss: 'https://birddog.auth0.com/',
        'https://birddogit.com/roles': ['hunter']
      };

      mockTokenValidationService.validateAndCacheToken.mockResolvedValue(validatedToken);
      
      mockAuth0Service.extractUserInfo.mockReturnValue({
        user_id: 'auth0|123456',
        roles: ['hunter'],
        permissions: []
      });

      const response = await request(app)
        .get('/auth/verify')
        .set('Authorization', 'Bearer valid.token.string');

      expect(response.status).toBe(200);
      expect(response.body.valid).toBe(true);
      expect(response.body.user).toEqual({
        user_id: 'auth0|123456',
        roles: ['hunter'],
        permissions: []
      });
      expect(response.body.token_info).toBeDefined();
    });

    it('should return 401 when token validation fails', async () => {
      mockTokenValidationService.validateAndCacheToken.mockRejectedValue(
        new Error('Token validation failed')
      );

      const response = await request(app)
        .get('/auth/verify')
        .set('Authorization', 'Bearer invalid.token.string');

      expect(response.status).toBe(401);
      expect(response.body.valid).toBe(false);
      expect(response.body.error).toBe('invalid_token');
    });
  });

  describe('POST /auth/revoke', () => {
    it('should return 400 when no token is provided', async () => {
      const response = await request(app)
        .post('/auth/revoke')
        .send({});

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('missing_token');
    });

    it('should return 400 when token is invalid', async () => {
      mockJwt.decode.mockReturnValue(null);

      const response = await request(app)
        .post('/auth/revoke')
        .send({ token: 'invalid.token' });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('invalid_token');
    });

    it('should return 200 when token is successfully revoked', async () => {
      mockJwt.decode.mockReturnValue({
        jti: 'token-id-123',
        sub: 'user123'
      });

      mockTokenValidationService.revokeToken.mockResolvedValue(true);

      const response = await request(app)
        .post('/auth/revoke')
        .send({ 
          token: 'valid.token.string',
          token_hint: 'refresh_token' 
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(mockTokenValidationService.revokeToken).toHaveBeenCalledWith(
        'token-id-123',
        'valid.token.string'
      );
    });

    it('should return 500 when token revocation fails', async () => {
      mockJwt.decode.mockReturnValue({
        jti: 'token-id-123',
        sub: 'user123'
      });

      mockTokenValidationService.revokeToken.mockResolvedValue(false);

      const response = await request(app)
        .post('/auth/revoke')
        .send({ token: 'valid.token.string' });

      expect(response.status).toBe(500);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('revocation_error');
    });
  });

  describe('POST /auth/check-permission', () => {
    beforeEach(() => {
      // Mock that validateJwt middleware adds auth to request
      mockJwtMiddleware.validateJwt.mockImplementation((req: Request, res: Response, next: NextFunction) => {
        req.auth = {
          sub: 'auth0|123456',
          'https://birddogit.com/roles': ['hunter']
        } as Auth0TokenPayload;
        next();
      });
    });

    it('should return 400 when resource or action is missing', async () => {
      const response = await request(app)
        .post('/auth/check-permission')
        .send({});

      expect(response.status).toBe(400);
      expect(response.body.allowed).toBe(false);
      expect(response.body.error).toBe('missing_parameters');
    });

    it('should return 200 when permission is granted', async () => {
      mockAuth0Service.extractUserInfo.mockReturnValue({
        user_id: 'auth0|123456',
        roles: ['hunter'],
        permissions: []
      });

      mockAuth0Service.checkPermission.mockResolvedValue(true);

      const response = await request(app)
        .post('/auth/check-permission')
        .send({
          resource: 'property',
          resourceId: 'prop123',
          action: 'read'
        });

      expect(response.status).toBe(200);
      expect(response.body.allowed).toBe(true);
      expect(response.body.user).toEqual({
        user_id: 'auth0|123456',
        roles: ['hunter']
      });
    });

    it('should return 403 when permission is denied', async () => {
      mockAuth0Service.extractUserInfo.mockReturnValue({
        user_id: 'auth0|123456',
        roles: ['hunter'],
        permissions: []
      });

      mockAuth0Service.checkPermission.mockResolvedValue(false);

      const response = await request(app)
        .post('/auth/check-permission')
        .send({
          resource: 'property',
          resourceId: 'prop123',
          action: 'delete'
        });

      expect(response.status).toBe(403);
      expect(response.body.allowed).toBe(false);
      expect(response.body.reason).toBe('insufficient_permissions');
    });

    it('should handle errors in permission checking', async () => {
      mockAuth0Service.extractUserInfo.mockReturnValue({
        user_id: 'auth0|123456',
        roles: ['hunter'],
        permissions: []
      });

      mockAuth0Service.checkPermission.mockRejectedValue(new Error('Permission check failed'));

      const response = await request(app)
        .post('/auth/check-permission')
        .send({
          resource: 'property',
          resourceId: 'prop123',
          action: 'read'
        });

      expect(response.status).toBe(500);
      expect(response.body.allowed).toBe(false);
      expect(response.body.error).toBe('server_error');
    });
  });

  describe('GET /auth/debug-token', () => {
    beforeEach(() => {
      // Set up req.auth for protected route
      mockJwtMiddleware.validateJwt.mockImplementation((req: Request, res: Response, next: NextFunction) => {
        req.auth = {
          sub: 'auth0|123456',
          aud: 'api.birddogit.com',
          iss: 'https://birddog.auth0.com/',
          iat: Math.floor(Date.now() / 1000) - 300,
          exp: Math.floor(Date.now() / 1000) + 3600,
          jti: 'token-id-123',
          'https://birddogit.com/roles': ['hunter'],
          permissions: ['read:property']
        } as Auth0TokenPayload;
        next();
      });
    });

    it('should return 403 in production environment', async () => {
      // Store original NODE_ENV
      const originalEnv = process.env.NODE_ENV;
      // Set to production for this test
      process.env.NODE_ENV = 'production';

      const response = await request(app).get('/auth/debug-token');

      expect(response.status).toBe(403);
      expect(response.body.error).toBe('access_denied');

      // Restore original NODE_ENV
      process.env.NODE_ENV = originalEnv;
    });

    it('should return token details in non-production environment', async () => {
      // Store original NODE_ENV
      const originalEnv = process.env.NODE_ENV;
      // Set to development for this test
      process.env.NODE_ENV = 'development';

      const response = await request(app).get('/auth/debug-token');

      expect(response.status).toBe(200);
      expect(response.body.token_info).toBeDefined();
      expect(response.body.token_info.subject).toBe('auth0|123456');
      expect(response.body.custom_claims).toBeDefined();
      expect(response.body.custom_claims.roles).toEqual(['hunter']);

      // Restore original NODE_ENV
      process.env.NODE_ENV = originalEnv;
    });
  });

  describe('POST /auth/invalidate-permissions/user/:userId', () => {
    beforeEach(() => {
      // Set up req.auth for admin user
      mockJwtMiddleware.validateJwt.mockImplementation((req: Request, res: Response, next: NextFunction) => {
        req.auth = {
          sub: 'auth0|admin',
          'https://birddogit.com/roles': ['admin']
        } as Auth0TokenPayload;
        next();
      });

      mockAuth0Service.extractUserInfo.mockReturnValue({
        user_id: 'auth0|admin',
        roles: ['admin'],
        permissions: []
      });
    });

    it('should return 403 for non-admin users', async () => {
      // Override for this test to be a non-admin
      mockAuth0Service.extractUserInfo.mockReturnValue({
        user_id: 'auth0|hunter',
        roles: ['hunter'],
        permissions: []
      });

      const response = await request(app)
        .post('/auth/invalidate-permissions/user/user123');

      expect(response.status).toBe(403);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('insufficient_permissions');
    });

    it('should return 404 if userId is missing (route not matched)', async () => {
      const response = await request(app)
        .post('/auth/invalidate-permissions/user/');

      expect(response.status).toBe(404); // Express returns 404 when route doesn't match
    });

    it('should invalidate permissions successfully for admin users', async () => {
      mockAuth0Service.invalidateUserPermissions.mockResolvedValue(true);

      const response = await request(app)
        .post('/auth/invalidate-permissions/user/user123');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(mockAuth0Service.invalidateUserPermissions).toHaveBeenCalledWith('user123');
    });

    it('should handle invalidation errors', async () => {
      mockAuth0Service.invalidateUserPermissions.mockResolvedValue(false);

      const response = await request(app)
        .post('/auth/invalidate-permissions/user/user123');

      expect(response.status).toBe(500);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('invalidation_error');
    });
  });

  describe('POST /auth/invalidate-permissions/resource/:resourceType/:resourceId?', () => {
    beforeEach(() => {
      // Set up req.auth for admin user
      mockJwtMiddleware.validateJwt.mockImplementation((req: Request, res: Response, next: NextFunction) => {
        req.auth = {
          sub: 'auth0|admin',
          'https://birddogit.com/roles': ['admin']
        } as Auth0TokenPayload;
        next();
      });

      mockAuth0Service.extractUserInfo.mockReturnValue({
        user_id: 'auth0|admin',
        roles: ['admin'],
        permissions: []
      });
    });

    it('should return 403 for non-admin users', async () => {
      // Override for this test to be a non-admin
      mockAuth0Service.extractUserInfo.mockReturnValue({
        user_id: 'auth0|hunter',
        roles: ['hunter'],
        permissions: []
      });

      const response = await request(app)
        .post('/auth/invalidate-permissions/resource/property/prop123');

      expect(response.status).toBe(403);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('insufficient_permissions');
    });

    it('should return 404 if resourceType is missing (route not matched)', async () => {
      const response = await request(app)
        .post('/auth/invalidate-permissions/resource/');

      expect(response.status).toBe(404); // Express returns 404 when route doesn't match
    });

    it('should invalidate permissions with specific resourceId', async () => {
      mockAuth0Service.invalidateResourcePermissions.mockResolvedValue(true);

      const response = await request(app)
        .post('/auth/invalidate-permissions/resource/property/prop123');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(mockAuth0Service.invalidateResourcePermissions).toHaveBeenCalledWith('property', 'prop123');
    });

    it('should invalidate all permissions of a resourceType when resourceId is not provided', async () => {
      mockAuth0Service.invalidateResourcePermissions.mockResolvedValue(true);

      const response = await request(app)
        .post('/auth/invalidate-permissions/resource/property');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(mockAuth0Service.invalidateResourcePermissions).toHaveBeenCalledWith('property', '*');
    });

    it('should handle invalidation errors', async () => {
      mockAuth0Service.invalidateResourcePermissions.mockResolvedValue(false);

      const response = await request(app)
        .post('/auth/invalidate-permissions/resource/property/prop123');

      expect(response.status).toBe(500);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('invalidation_error');
    });
  });

  describe('POST /auth/invalidate-permissions/all', () => {
    beforeEach(() => {
      // Set up req.auth for admin user
      mockJwtMiddleware.validateJwt.mockImplementation((req: Request, res: Response, next: NextFunction) => {
        req.auth = {
          sub: 'auth0|admin',
          'https://birddogit.com/roles': ['admin']
        } as Auth0TokenPayload;
        next();
      });

      mockAuth0Service.extractUserInfo.mockReturnValue({
        user_id: 'auth0|admin',
        roles: ['admin'],
        permissions: []
      });
    });

    it('should return 403 for non-admin users', async () => {
      // Override for this test to be a non-admin
      mockAuth0Service.extractUserInfo.mockReturnValue({
        user_id: 'auth0|hunter',
        roles: ['hunter'],
        permissions: []
      });

      const response = await request(app)
        .post('/auth/invalidate-permissions/all')
        .send({
          confirmation: 'I_UNDERSTAND_THIS_WILL_INVALIDATE_ALL_PERMISSIONS'
        });

      expect(response.status).toBe(403);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('insufficient_permissions');
    });

    it('should return 400 if confirmation is missing or incorrect', async () => {
      const response = await request(app)
        .post('/auth/invalidate-permissions/all')
        .send({
          confirmation: 'WRONG_CONFIRMATION'
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('missing_confirmation');
    });

    it('should invalidate all permissions with proper confirmation', async () => {
      mockPermissionCacheService.invalidateAllPermissions.mockResolvedValue(true);

      const response = await request(app)
        .post('/auth/invalidate-permissions/all')
        .send({
          confirmation: 'I_UNDERSTAND_THIS_WILL_INVALIDATE_ALL_PERMISSIONS'
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(mockPermissionCacheService.invalidateAllPermissions).toHaveBeenCalled();
    });

    it('should handle invalidation errors', async () => {
      mockPermissionCacheService.invalidateAllPermissions.mockResolvedValue(false);

      const response = await request(app)
        .post('/auth/invalidate-permissions/all')
        .send({
          confirmation: 'I_UNDERSTAND_THIS_WILL_INVALIDATE_ALL_PERMISSIONS'
        });

      expect(response.status).toBe(500);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('invalidation_error');
    });
  });

  describe('POST /auth/refresh', () => {
    it('should return 400 when no refresh token is provided', async () => {
      const response = await request(app)
        .post('/auth/refresh')
        .send({});

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('missing_token');
    });

    it('should return 200 with new tokens when refresh is successful', async () => {
      const refreshResult: TokenRefreshResponse = {
        access_token: 'new-access-token',
        refresh_token: 'new-refresh-token',
        token_type: 'Bearer',
        expires_in: 86400
      };

      mockTokenRefreshService.refreshToken.mockResolvedValue(refreshResult);

      const response = await request(app)
        .post('/auth/refresh')
        .send({ refresh_token: 'valid-refresh-token' });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.access_token).toBe('new-access-token');
      expect(response.body.refresh_token).toBe('new-refresh-token');
      expect(mockTokenRefreshService.refreshToken).toHaveBeenCalledWith('valid-refresh-token');
    });

    it('should handle refresh errors appropriately', async () => {
      mockTokenRefreshService.refreshToken.mockRejectedValue({
        response: {
          data: {
            error: 'invalid_grant',
            error_description: 'Invalid refresh token'
          }
        }
      });

      const response = await request(app)
        .post('/auth/refresh')
        .send({ refresh_token: 'invalid-refresh-token' });

      expect(response.status).toBe(500);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('server_error');
    });

    it('should handle unexpected errors during refresh', async () => {
      mockTokenRefreshService.refreshToken.mockRejectedValue(new Error('Unexpected error'));

      const response = await request(app)
        .post('/auth/refresh')
        .send({ refresh_token: 'valid-refresh-token' });

      expect(response.status).toBe(500);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('server_error');
    });
  });

  describe('POST /auth/token', () => {
    it('should return 400 when no authorization code is provided', async () => {
      const response = await request(app)
        .post('/auth/token')
        .send({ redirect_uri: 'https://app.example.com/callback' });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('missing_code');
    });

    it('should return 400 when no redirect URI is provided', async () => {
      const response = await request(app)
        .post('/auth/token')
        .send({ code: 'authorization-code' });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('missing_redirect_uri');
    });

    it('should return 200 with tokens when code exchange is successful', async () => {
      const exchangeResult: TokenRefreshResponse = {
        access_token: 'new-access-token',
        refresh_token: 'refresh-token',
        id_token: 'id-token',
        token_type: 'Bearer',
        expires_in: 86400
      };

      mockTokenRefreshService.exchangeCodeForTokens.mockResolvedValue(exchangeResult);

      const response = await request(app)
        .post('/auth/token')
        .send({ 
          code: 'valid-auth-code', 
          redirect_uri: 'https://app.example.com/callback' 
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.access_token).toBe('new-access-token');
      expect(response.body.refresh_token).toBe('refresh-token');
      expect(response.body.id_token).toBe('id-token');
      expect(mockTokenRefreshService.exchangeCodeForTokens).toHaveBeenCalledWith(
        'valid-auth-code', 
        'https://app.example.com/callback'
      );
    });

    it('should handle code exchange errors appropriately', async () => {
      mockTokenRefreshService.exchangeCodeForTokens.mockRejectedValue({
        response: {
          data: {
            error: 'invalid_grant',
            error_description: 'Invalid authorization code'
          }
        }
      });

      const response = await request(app)
        .post('/auth/token')
        .send({ 
          code: 'invalid-auth-code', 
          redirect_uri: 'https://app.example.com/callback' 
        });

      expect(response.status).toBe(500);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('server_error');
    });

    it('should handle unexpected errors during code exchange', async () => {
      mockTokenRefreshService.exchangeCodeForTokens.mockRejectedValue(new Error('Unexpected error'));

      const response = await request(app)
        .post('/auth/token')
        .send({ 
          code: 'valid-auth-code', 
          redirect_uri: 'https://app.example.com/callback' 
        });

      expect(response.status).toBe(500);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('server_error');
    });
  });
});