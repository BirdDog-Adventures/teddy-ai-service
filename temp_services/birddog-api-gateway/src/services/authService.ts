import jwt from 'jsonwebtoken';
import jwksClient from 'jwks-rsa';
import { config } from '../../config';
import { BirdDogError, ErrorCode } from '../utils/errors';
import { Logger } from '../utils/logger';
import { createTokenHash } from '../utils/crypto';
import * as redisService from './redisService';

// Create JWKS client
const jwksClientInstance = jwksClient({
  jwksUri: config.auth.jwksUri || `https://${config.auth.domain}/.well-known/jwks.json`,
  cache: true,
  rateLimit: true,
  jwksRequestsPerMinute: 5,
  cacheMaxAge: 86400000, // 24 hours
});

// Token cache TTL in seconds
const TOKEN_CACHE_TTL = 3600; // 1 hour
const JWKS_KEY_CACHE_TTL = 86400; // 24 hours

/**
 * Get signing key for JWT verification
 */
async function getSigningKey(kid: string): Promise<string> {
  try {
    // Try to get the key from cache
    const cacheKey = `auth:jwk:${kid}`;
    
    const cachedKey = await redisService.get(cacheKey);
    if (cachedKey) {
      Logger.debug('JWKS key retrieved from cache', { kid });
      return cachedKey;
    }

    // Fetch the key from Auth0
    Logger.debug('Fetching JWKS key from Auth0', { kid });
    const key = await jwksClientInstance.getSigningKey(kid);
    const publicKey = key.getPublicKey();

    // Cache the key for future use
    await redisService.setWithExpiry(cacheKey, publicKey, JWKS_KEY_CACHE_TTL);

    return publicKey;
  } catch (error) {
    Logger.error('Failed to get signing key', { 
      error: (error as Error).message, 
      kid 
    });
    
    throw new BirdDogError(
      ErrorCode.DEPENDENCY_ERROR,
      'Failed to get signing key',
      { originalError: error }
    );
  }
}

/**
 * Validate JWT token
 */
export async function verifyToken(token: string): Promise<any> {
  try {
    // Check cache first
    const cacheKey = `auth:token:${createTokenHash(token)}`;
    
    const cachedToken = await redisService.get(cacheKey);
    if (cachedToken) {
      return JSON.parse(cachedToken);
    }

    // Decode token (without verification) to get the key ID
    const decoded = jwt.decode(token, { complete: true });

    if (!decoded || typeof decoded !== 'object') {
      throw new BirdDogError(
        ErrorCode.TOKEN_VALIDATION_ERROR,
        'Invalid token format'
      );
    }

    // Get the key ID from the token header
    const kid = decoded.header.kid;
    if (!kid) {
      throw new BirdDogError(
        ErrorCode.TOKEN_VALIDATION_ERROR,
        'Missing key identifier in token'
      );
    }

    // Get the signing key
    const signingKey = await getSigningKey(kid);

    // Verify the token
    const verifiedToken = jwt.verify(token, signingKey, {
      audience: config.auth.audience,
      issuer: `https://${config.auth.domain}/`,
      algorithms: ['RS256']
    });

    // Validation - check for required custom claims
    const validatedToken = verifiedToken as Record<string, any>;

    // Ensure roles exist
    if (!validatedToken['https://birddogit.com/roles'] || 
        !Array.isArray(validatedToken['https://birddogit.com/roles'])) {
      throw new BirdDogError(
        ErrorCode.TOKEN_VALIDATION_ERROR,
        'Token missing required role claims'
      );
    }

    // Cache the verified token
    await redisService.setWithExpiry(
      cacheKey,
      JSON.stringify(validatedToken),
      TOKEN_CACHE_TTL
    );

    return validatedToken;
  } catch (error) {
    if (error instanceof BirdDogError) {
      throw error;
    }

    // Handle specific JWT errors
    if (error instanceof Error) {
      if (error.name === 'TokenExpiredError') {
        throw new BirdDogError(
          ErrorCode.TOKEN_VALIDATION_ERROR,
          'Token has expired',
          { originalError: error }
        );
      }
      
      if (error.name === 'JsonWebTokenError') {
        throw new BirdDogError(
          ErrorCode.TOKEN_VALIDATION_ERROR,
          'Invalid token signature',
          { originalError: error }
        );
      }
      
      if (error.name === 'NotBeforeError') {
        throw new BirdDogError(
          ErrorCode.TOKEN_VALIDATION_ERROR,
          'Token not yet valid',
          { originalError: error }
        );
      }
    }

    throw new BirdDogError(
      ErrorCode.TOKEN_VALIDATION_ERROR,
      'Token validation failed',
      { originalError: error as Error }
    );
  }
}

/**
 * Check if the user has the required roles
 */
export function hasRequiredRoles(
  userRoles: string[],
  requiredRoles: string[]
): boolean {
  return requiredRoles.some(role => userRoles.includes(role));
}

/**
 * Check if the user has the required permission
 */
export function hasPermission(
  userPermissions: string[],
  requiredPermission: string
): boolean {
  return userPermissions.includes(requiredPermission);
}

/**
 * Check if manager has access to an account
 */
export function hasAccountAccess(
  user: Record<string, any>,
  accountId: string
): boolean {
  const roles = user['https://birddogit.com/roles'] || [];
  
  // Admin can access all accounts
  if (roles.includes('admin')) {
    return true;
  }
  
  // Landowner can access their own account
  if (roles.includes('landowner') && 
      user['https://birddogit.com/account_id'] === accountId) {
    return true;
  }
  
  // Manager needs specific account access
  if (roles.includes('manager')) {
    const managedAccounts = user['https://birddogit.com/managed_accounts'] || [];
    return managedAccounts.includes(accountId);
  }
  
  return false;
}

/**
 * Check if manager has specific permission for an account
 */
export function hasAccountPermission(
  user: Record<string, any>,
  accountId: string,
  permission: string
): boolean {
  if (!hasAccountAccess(user, accountId)) {
    return false;
  }
  
  const roles = user['https://birddogit.com/roles'] || [];
  
  // Admin has all permissions
  if (roles.includes('admin')) {
    return true;
  }
  
  // For landowners, check general permissions
  if (roles.includes('landowner') && 
      user['https://birddogit.com/account_id'] === accountId) {
    const permissions = user['https://birddogit.com/permissions'] || [];
    return permissions.includes(permission);
  }
  
  // For managers, check account-specific permissions
  if (roles.includes('manager')) {
    const accountPermissions = user['https://birddogit.com/account_permissions'] || {};
    const permissions = accountPermissions[accountId] || [];
    return permissions.includes(permission);
  }
  
  return false;
}