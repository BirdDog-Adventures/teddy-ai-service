import { expressjwt } from 'express-jwt';
import { Request, Response, NextFunction } from 'express';
import config from '../../config';
import { createLogger } from '../utils/logger';
import tokenValidationService from '../services/tokenValidationService';
import { metrics } from '../utils/metrics';
import { Auth0TokenPayload } from '../types';
import { sharedRedisService } from '../services/sharedRedisService';

const logger = createLogger('jwtMiddleware');

// Extend Express Request type to include auth property
declare global {
  namespace Express {
    interface Request {
      auth?: Auth0TokenPayload;
      user?: Auth0TokenPayload;
    }
  }
}

// Custom error interface for JWT middleware
interface JwtError extends Error {
  name: string;
  message: string;
  status: number;
}

/**
 * Custom JWT validation middleware to replace express-jwt
 * Uses our robust token validation service instead
 */
const validateJwtRobust = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    // Skip if no authorization header
    if (!req.headers.authorization) {
      return next({
        name: 'UnauthorizedError',
        message: 'No authorization token was found',
        status: 401
      } as JwtError);
    }

    const parts = req.headers.authorization.split(' ');
    if (parts.length !== 2 || parts[0] !== 'Bearer') {
      return next({
        name: 'UnauthorizedError',
        message: 'Format is Authorization: Bearer [token]',
        status: 401
      } as JwtError);
    }

    const token = parts[1];
    if (!token) {
      return next({
        name: 'UnauthorizedError',
        message: 'No token provided',
        status: 401
      } as JwtError);
    }

    // Create a hash-based cache key from the token
    const tokenHash = token.slice(-32); // Use last 32 chars as a simple "hash"

    try {
      // Validate and potentially cache the token
      const validatedToken = await tokenValidationService.validateAndCacheToken(token, tokenHash);
      
      // Set validated token in request
      req.auth = validatedToken;
      
      // For backward compatibility with express-jwt
      req.user = validatedToken;
      
      // Continue to the next middleware
      next();
    } catch (error) {
      const err = error as Error;
      logger.warn(`Token validation failed: ${err.message}`);
      
      // Clean up any potential bad cached value
      const tokenCache = sharedRedisService.getTokenCache();
      if (tokenCache) {
        const cacheKey = `jwt:${tokenHash}`;
        await tokenCache.invalidate(cacheKey);
      }
      
      return next({
        name: 'UnauthorizedError',
        message: err.message,
        status: 401
      } as JwtError);
    }
  } catch (error) {
    const err = error as Error;
    logger.error(`Unexpected error in JWT middleware: ${err.message}`, { error: err.stack });
    return next({
      name: 'UnauthorizedError',
      message: 'An error occurred during token validation',
      status: 401
    } as JwtError);
  }
};

/**
 * Backwards compatibility middleware to work alongside express-jwt
 * This is a simpler version for comparison/fallback if needed
 */
const validateJwtLegacy = expressjwt({
  secret: async (req, token) => {
    try {
      // Ensure token is not undefined and has header property
      if (!token || !token.header) {
        throw new Error('Invalid token structure');
      }
      
      const kid = token.header.kid;
      if (!kid) {
        throw new Error('Token header missing kid property');
      }
      // Need to access a private method, which isn't ideal in TypeScript
      // We can cast to any to bypass TypeScript's restriction, but a better approach
      // would be to refactor tokenValidationService to expose this method properly
      const service = tokenValidationService as any;
      const signingKey = await service._getSigningKey(kid);
      return signingKey.publicKey;
    } catch (error) {
      const err = error as Error;
      logger.error(`Error retrieving signing key: ${err.message}`, { error: err.stack });
      throw error;
    }
  },
  audience: config.auth0.audience,
  issuer: `https://${config.auth0.domain}/`,
  algorithms: ['RS256'] as const,
  requestProperty: 'auth',
  credentialsRequired: true
});

/**
 * Health check middleware to validate JWT APIs
 * Non-blocking, just monitors jwks endpoint health
 */
const checkJwksHealth = async (): Promise<boolean> => {
  try {
    // Test the jwks endpoint and signing key retrieval
    // Need to access the jwksClient, which is private in the TypeScript version
    // We can cast to any to bypass TypeScript's restriction, but this is not ideal
    const service = tokenValidationService as any;
    await service.jwksClient.getKeys();
    
    logger.debug('JWKS health check completed successfully');
    metrics.jwksHealth.set(1);
    return true;
  } catch (error) {
    const err = error as Error;
    logger.error(`JWKS health check failed: ${err.message}`, { error: err.stack });
    metrics.jwksHealth.set(0);
    return false;
  }
};

export {
  validateJwtRobust as validateJwt, // Use the robust version by default
  validateJwtLegacy,                // Keep legacy version available if needed
  checkJwksHealth
};