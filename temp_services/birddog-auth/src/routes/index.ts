import express, { Request, Response, NextFunction } from 'express';
import * as jwt from 'jsonwebtoken';
import axios from 'axios';
import { validateJwt, checkJwksHealth } from '../middleware/jwtMiddleware';
import auth0Service from '../services/auth0Service';
import tokenValidationService from '../services/tokenValidationService';
import tokenRefreshService from '../services/tokenRefreshService';
import permissionCacheService from '../services/permissionCacheService';
import { createLogger } from '../utils/logger';
import { Auth0TokenPayload, PermissionCheck, PermissionCheckResult, HealthStatus } from '../types';
import { 
  ApiError, 
  ValidationError, 
  AuthenticationError, 
  PermissionError,
  NotFoundError,
  asyncHandler
} from '../utils/errors';

const router = express.Router();
const logger = createLogger('routes');

// API Error response interface
interface ErrorResponse {
  error: string;
  error_description: string;
  [key: string]: any;
}

// Token verification response interface
interface TokenVerifyResponse {
  valid: boolean;
  user?: {
    user_id: string;
    email?: string;
    roles: string[];
    permissions: string[];
  };
  token_info?: {
    expires_at: string;
    issued_at: string;
  };
  error?: string;
  error_description?: string;
}

// Apply JWT validation middleware to all protected routes
// Public endpoint for token revocation won't require validation

/**
 * Public health check endpoint
 * GET /auth/health
 */
router.get('/health', async (req: Request, res: Response) => {
  const jwksHealth = await checkJwksHealth();
  
  const health: HealthStatus = {
    status: jwksHealth ? 'healthy' : 'degraded',
    timestamp: new Date().toISOString(),
    components: {
      jwks: jwksHealth ? 'healthy' : 'unhealthy'
    }
  };
  
  res.status(200).json(health);
});

/**
 * Verify token endpoint
 * GET /auth/verify
 * Demonstrates direct token validation
 */
router.get('/verify', async (req: Request, res: Response) => {
  try {
    if (!req.headers.authorization) {
      res.status(401).json({
        valid: false,
        error: 'missing_token',
        error_description: 'Authorization header is required'
      } as TokenVerifyResponse);
      return;
    }

    const parts = req.headers.authorization.split(' ');
    const token = parts.length === 2 && parts[0] === 'Bearer' ? parts[1] : null;
    
    if (!token) {
      res.status(401).json({
        valid: false,
        error: 'invalid_token_format',
        error_description: 'Token format is Authorization: Bearer [token]'
      } as TokenVerifyResponse);
      return;
    }
    
    const tokenHash = token.slice(-32);
    
    // Validate the token
    const validatedToken = await tokenValidationService.validateAndCacheToken(token, tokenHash);
    
    // Extract user info
    const userInfo = auth0Service.extractUserInfo(validatedToken);
    
    logger.info('Token verified successfully', { userId: userInfo.user_id });
    
    res.status(200).json({
      valid: true,
      user: userInfo,
      // Include additional info that might be useful for debugging
      token_info: {
        expires_at: new Date(validatedToken.exp * 1000).toISOString(),
        issued_at: new Date(validatedToken.iat * 1000).toISOString()
      }
    } as TokenVerifyResponse);
  } catch (error) {
    const err = error as Error;
    logger.error(`Error verifying token: ${err.message}`, { error: err.stack });
    
    res.status(401).json({
      valid: false,
      error: err.name === 'TokenExpiredError' ? 'expired_token' : 'invalid_token',
      error_description: err.message
    } as TokenVerifyResponse);
  }
});

/**
 * Token revocation endpoint (for logout)
 * POST /auth/revoke
 * Does not require authentication as it's specifically for invalidating tokens
 */
router.post('/revoke', async (req: Request, res: Response) => {
  try {
    const { token, token_hint } = req.body;
    
    if (!token) {
      res.status(400).json({
        success: false,
        error: 'missing_token',
        error_description: 'Token is required'
      } as ErrorResponse);
      return;
    }
    
    // Decode token without verification to get jti
    const decodedToken = jwt.decode(token) as Auth0TokenPayload | null;
    
    if (!decodedToken || !decodedToken.jti) {
      res.status(400).json({
        success: false,
        error: 'invalid_token',
        error_description: 'Token is invalid or missing JTI claim'
      } as ErrorResponse);
      return;
    }
    
    // Revoke the token
    const success = await tokenValidationService.revokeToken(decodedToken.jti, token);
    
    if (success) {
      logger.info('Token revoked successfully', { 
        jti: decodedToken.jti,
        sub: decodedToken.sub,
        token_hint
      });
      
      res.status(200).json({
        success: true
      });
    } else {
      res.status(500).json({
        success: false,
        error: 'revocation_error',
        error_description: 'Error revoking token'
      } as ErrorResponse);
    }
  } catch (error) {
    const err = error as Error;
    logger.error(`Error revoking token: ${err.message}`, { error: err.stack });
    
    res.status(400).json({
      success: false,
      error: 'token_processing_error',
      error_description: err.message
    } as ErrorResponse);
  }
});

// Apply JWT validation to all protected routes below this point
router.use(validateJwt);

/**
 * Check permission endpoint
 * POST /auth/check-permission
 */
router.post('/check-permission', asyncHandler(async (req: Request, res: Response) => {
  const { resource, resourceId, action } = req.body as PermissionCheck;
  
  if (!resource || !action) {
    throw new ValidationError('Resource and action are required', 'missing_parameters');
  }
  
  const userInfo = auth0Service.extractUserInfo(req.auth as Auth0TokenPayload);
  
  const allowed = await auth0Service.checkPermission(
    userInfo, 
    resource, 
    resourceId || 'any',
    action
  );
  
  logger.info('Permission check completed', { 
    userId: userInfo.user_id, 
    resource, 
    resourceId,
    action, 
    allowed 
  });
  
  if (!allowed) {
    // Use the exact error code expected in tests
    throw new PermissionError(
      `User does not have ${action} permission on ${resource}${resourceId ? `:${resourceId}` : ''}`,
      'insufficient_permissions'
    );
  }
  
  res.status(200).json({
    allowed: true,
    user: {
      user_id: userInfo.user_id,
      roles: userInfo.roles
    }
  } as PermissionCheckResult);
}));

/**
 * Token debug endpoint (only for non-production environments)
 * GET /auth/debug-token
 * Protected endpoint that returns detailed token information for debugging
 */
router.get('/debug-token', (req: Request, res: Response) => {
  try {
    // Only allow this endpoint in non-production environments
    if (process.env.NODE_ENV === 'production') {
      res.status(403).json({
        error: 'access_denied',
        error_description: 'This endpoint is not available in production'
      } as ErrorResponse);
      return;
    }
    
    // Get the validated token from the request (already validated by middleware)
    const token = req.auth as Auth0TokenPayload;
    
    if (!token) {
      res.status(500).json({
        error: 'middleware_error',
        error_description: 'Token middleware failed to populate request.auth'
      } as ErrorResponse);
      return;
    }
    
    const now = Math.floor(Date.now() / 1000);
    const tokenExpiry = token.exp;
    const secondsRemaining = tokenExpiry - now;
    
    const customNamespace = 'https://birddogit.com';
    
    res.status(200).json({
      token_info: {
        subject: token.sub,
        audience: token.aud,
        issuer: token.iss,
        jwt_id: token.jti || 'not_present',
        issued_at: new Date(token.iat * 1000).toISOString(),
        expires_at: new Date(token.exp * 1000).toISOString(),
        expires_in: `${secondsRemaining} seconds`,
        // Include token claims with namespace
        claims: Object.keys(token)
          .filter(key => key.includes(':'))
          .reduce((obj: Record<string, any>, key) => {
            obj[key] = token[key];
            return obj;
          }, {})
      },
      custom_claims: {
        roles: token[`${customNamespace}/roles`] || [],
        permissions: token.permissions || []
      }
    });
  } catch (error) {
    const err = error as Error;
    logger.error(`Error in debug-token endpoint: ${err.message}`, { error: err.stack });
    
    res.status(500).json({
      error: 'server_error',
      error_description: 'Error processing token debug request'
    } as ErrorResponse);
  }
});

/**
 * Invalidate permissions for a user
 * POST /auth/invalidate-permissions/user/:userId
 * Protected admin-only endpoint to invalidate permission cache for a user
 */
router.post('/invalidate-permissions/user/:userId', async (req: Request, res: Response) => {
  try {
    // First check if the requester has admin permissions
    const userInfo = auth0Service.extractUserInfo(req.auth as Auth0TokenPayload);
    if (!userInfo.roles.includes('admin')) {
      res.status(403).json({
        success: false,
        error: 'insufficient_permissions',
        error_description: 'Admin role required for this operation'
      } as ErrorResponse);
      return;
    }
    
    const { userId } = req.params;
    
    if (!userId) {
      res.status(400).json({
        success: false,
        error: 'missing_parameters',
        error_description: 'User ID is required'
      } as ErrorResponse);
      return;
    }
    
    const success = await auth0Service.invalidateUserPermissions(userId);
    
    if (success) {
      logger.info(`Permissions invalidated for user ${userId}`, { 
        requestedBy: userInfo.user_id
      });
      
      res.status(200).json({
        success: true,
        message: `Permissions invalidated for user ${userId}`
      });
    } else {
      res.status(500).json({
        success: false,
        error: 'invalidation_error',
        error_description: 'Error invalidating permissions'
      } as ErrorResponse);
    }
  } catch (error) {
    const err = error as Error;
    logger.error(`Error invalidating user permissions: ${err.message}`, { error: err.stack });
    
    res.status(500).json({
      success: false,
      error: 'server_error',
      error_description: 'Error processing invalidation request'
    } as ErrorResponse);
  }
});

/**
 * Invalidate permissions for a resource
 * POST /auth/invalidate-permissions/resource/:resourceType/:resourceId?
 * Protected admin-only endpoint to invalidate permission cache for a resource
 */
router.post('/invalidate-permissions/resource/:resourceType/:resourceId?', async (req: Request, res: Response) => {
  try {
    // First check if the requester has admin permissions
    const userInfo = auth0Service.extractUserInfo(req.auth as Auth0TokenPayload);
    if (!userInfo.roles.includes('admin')) {
      res.status(403).json({
        success: false,
        error: 'insufficient_permissions',
        error_description: 'Admin role required for this operation'
      } as ErrorResponse);
      return;
    }
    
    const { resourceType, resourceId } = req.params;
    
    if (!resourceType) {
      res.status(400).json({
        success: false,
        error: 'missing_parameters',
        error_description: 'Resource type is required'
      } as ErrorResponse);
      return;
    }
    
    const success = await auth0Service.invalidateResourcePermissions(resourceType, resourceId || '*');
    
    if (success) {
      logger.info(`Permissions invalidated for resource ${resourceType}:${resourceId || '*'}`, { 
        requestedBy: userInfo.user_id
      });
      
      res.status(200).json({
        success: true,
        message: `Permissions invalidated for resource ${resourceType}:${resourceId || '*'}`
      });
    } else {
      res.status(500).json({
        success: false,
        error: 'invalidation_error',
        error_description: 'Error invalidating permissions'
      } as ErrorResponse);
    }
  } catch (error) {
    const err = error as Error;
    logger.error(`Error invalidating resource permissions: ${err.message}`, { error: err.stack });
    
    res.status(500).json({
      success: false,
      error: 'server_error',
      error_description: 'Error processing invalidation request'
    } as ErrorResponse);
  }
});

/**
 * Invalidate all permissions (admin only)
 * POST /auth/invalidate-permissions/all
 * Protected super-admin-only endpoint to invalidate all permission caches
 */
router.post('/invalidate-permissions/all', async (req: Request, res: Response) => {
  try {
    // First check if the requester has admin permissions
    const userInfo = auth0Service.extractUserInfo(req.auth as Auth0TokenPayload);
    if (!userInfo.roles.includes('admin')) {
      res.status(403).json({
        success: false,
        error: 'insufficient_permissions',
        error_description: 'Admin role required for this operation'
      } as ErrorResponse);
      return;
    }
    
    // Additional security check - require confirmation
    const { confirmation } = req.body;
    if (confirmation !== 'I_UNDERSTAND_THIS_WILL_INVALIDATE_ALL_PERMISSIONS') {
      res.status(400).json({
        success: false,
        error: 'missing_confirmation',
        error_description: 'Confirmation string is required for this destructive operation'
      } as ErrorResponse);
      return;
    }
    
    const success = await permissionCacheService.invalidateAllPermissions();
    
    if (success) {
      logger.warn(`ALL permissions invalidated`, { 
        requestedBy: userInfo.user_id
      });
      
      res.status(200).json({
        success: true,
        message: 'All permission caches invalidated'
      });
    } else {
      res.status(500).json({
        success: false,
        error: 'invalidation_error',
        error_description: 'Error invalidating all permissions'
      } as ErrorResponse);
    }
  } catch (error) {
    const err = error as Error;
    logger.error(`Error invalidating all permissions: ${err.message}`, { error: err.stack });
    
    res.status(500).json({
      success: false,
      error: 'server_error',
      error_description: 'Error processing invalidation request'
    } as ErrorResponse);
  }
});

/**
 * Token refresh endpoint
 * POST /auth/refresh
 * Public endpoint to refresh an access token using a refresh token
 */
router.post('/refresh', asyncHandler(async (req: Request, res: Response) => {
  const { refresh_token } = req.body;
  
  if (!refresh_token) {
    throw new ValidationError('Refresh token is required', 'missing_token');
  }
  
  // Attempt to refresh the token
  const result = await tokenRefreshService.refreshToken(refresh_token);
  
  logger.info('Token refreshed successfully');
  
  res.status(200).json({
    success: true,
    ...result
  });
}));

/**
 * Authorization code exchange endpoint
 * POST /auth/token
 * Public endpoint to exchange an authorization code for tokens
 */
router.post('/token', asyncHandler(async (req: Request, res: Response) => {
  const { code, redirect_uri } = req.body;
  
  if (!code) {
    throw new ValidationError('Authorization code is required', 'missing_code');
  }
  
  if (!redirect_uri) {
    throw new ValidationError('Redirect URI is required', 'missing_redirect_uri');
  }
  
  // Exchange the auth code for tokens
  const result = await tokenRefreshService.exchangeCodeForTokens(code, redirect_uri);
  
  logger.info('Authorization code exchanged successfully');
  
  res.status(200).json({
    success: true,
    ...result
  });
}));

export default router;