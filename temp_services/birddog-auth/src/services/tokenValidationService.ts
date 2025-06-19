import * as jwt from 'jsonwebtoken';
import { JwksClient } from 'jwks-rsa';
import config from '../../config';
import { createLogger } from '../utils/logger';
import { metrics } from '../utils/metrics';
import { Auth0TokenPayload } from '../types';
import { sharedRedisService } from './sharedRedisService';

const logger = createLogger('tokenValidationService');

// Define our own fetch function type to match jwks-rsa expectations
interface FetchFunction {
  (uri: string): Promise<{ keys: unknown[] }>;
}

/**
 * Token Validation Service
 * Responsible for robust token validation with fallbacks and additional checks
 */
class TokenValidationService {
  private jwksClient: JwksClient;
  private revokedTokens: Set<string>;
  private verifyOptions: jwt.VerifyOptions;

  constructor() {
    // Initialize JWKS client
    this.jwksClient = new JwksClient({
      cache: true,
      rateLimit: true,
      jwksRequestsPerMinute: 10,
      jwksUri: `https://${config.auth0.domain}/.well-known/jwks.json`,
      timeout: 10000, // 10 second timeout
      fetcher: this._createFetcher()
    });

    // Known tokens that have been explicitly revoked (not normally needed with short-lived JWTs)
    this.revokedTokens = new Set<string>();

    // Token verification options
    this.verifyOptions = {
      audience: config.auth0.audience,
      issuer: `https://${config.auth0.domain}/`,
      algorithms: ['RS256'],
      clockTolerance: 30, // Allow 30 seconds of clock skew
    };
  }

  /**
   * Create a custom fetcher with retry logic
   * @private
   */
  private _createFetcher(): FetchFunction {
    return async (uri: string) => {
      let retries = 3;
      let lastError: Error | null = null;

      while (retries > 0) {
        try {
          const response = await fetch(uri, {
            method: 'GET',
            headers: { 'Accept': 'application/json' }
          });

          if (!response.ok) {
            throw new Error(`Failed to fetch JWKS: ${response.status} ${response.statusText}`);
          }

          const data = await response.json() as Record<string, unknown>;
          // Ensure it matches the expected format with keys property
          if (!data['keys'] || !Array.isArray(data['keys'])) {
            throw new Error('Invalid JWKS response format: missing keys array');
          }
          
          return { keys: data['keys'] };
        } catch (error) {
          lastError = error as Error;
          logger.warn(`JWKS fetch attempt failed, ${retries - 1} retries left: ${lastError.message}`);
          retries--;
          
          if (retries > 0) {
            // Exponential backoff
            await new Promise(resolve => setTimeout(resolve, Math.pow(2, 3 - retries) * 100));
          }
        }
      }

      if (lastError) {
        throw lastError;
      }
      
      throw new Error('Unknown error fetching JWKS');
    };
  }

  /**
   * Get signing key from JWKS
   * @private
   * @param kid - Key ID from token header
   * @returns Signing key
   */
  private async _getSigningKey(kid: string): Promise<{ publicKey: string; rsaPublicKey: string }> {
    try {
      const cacheKey = `jwks:${kid}`;
      const tokenCache = sharedRedisService.getTokenCache();
      
      // Try to get key from cache using the shared Redis service
      if (tokenCache) {
        // Use the withCache method to handle both cache hit and miss
        return await tokenCache.withCache<{ publicKey: string; rsaPublicKey: string }>(
          cacheKey,
          async () => {
            // Cache miss, fetch from JWKS
            logger.debug(`Fetching signing key for kid: ${kid}`);
            const key = await this.jwksClient.getSigningKey(kid);
            
            // Depending on the key type, use getPublicKey() method 
            const publicKey = key.getPublicKey();
            
            return { publicKey, rsaPublicKey: publicKey };
          },
          {
            ttl: 86400 // Cache for 24 hours
          }
        );
      } else {
        // If cache is not available, fetch directly
        logger.debug(`No cache available, fetching signing key directly for kid: ${kid}`);
        const key = await this.jwksClient.getSigningKey(kid);
        const publicKey = key.getPublicKey();
        return { publicKey, rsaPublicKey: publicKey };
      }
    } catch (error) {
      const err = error as Error;
      logger.error(`Error getting signing key: ${err.message}`, { error: err.stack, kid });
      throw new Error(`Unable to retrieve signing key: ${err.message}`);
    }
  }

  /**
   * Check if a token has been revoked
   * @private
   * @param jti - JWT ID claim
   * @returns True if token is revoked
   */
  private async _isTokenRevoked(jti: string): Promise<boolean> {
    // Check in-memory revocation set first for fastest response
    if (this.revokedTokens.has(jti)) {
      metrics.tokenValidations.inc({ result: 'invalid', error_type: 'revoked' });
      return true;
    }
    
    // Check distributed cache for revoked tokens
    const tokenCache = sharedRedisService.getTokenCache();
    if (tokenCache) {
      try {
        // Check if this token is in the revoked tokens cache
        const revoked = await tokenCache.get(`revoked:${jti}`);
        if (revoked) {
          // Also add to local cache for faster future lookups
          this.revokedTokens.add(jti);
          metrics.tokenValidations.inc({ result: 'invalid', error_type: 'revoked' });
          return true;
        }
      } catch (error) {
        // Log error but continue - assume token is not revoked if we can't check
        logger.warn(`Error checking token revocation status: ${error}`);
      }
    }
    
    return false;
  }

  /**
   * Decode and validate a JWT token
   * @param token - JWT token to validate
   * @returns Decoded token payload if valid
   * @throws {Error} If token is invalid
   */
  async validateToken(token: string): Promise<Auth0TokenPayload> {
    const startTime = process.hrtime();
    
    try {
      if (!token) {
        metrics.tokenValidations.inc({ result: 'invalid', error_type: 'missing' });
        throw new Error('No token provided');
      }

      // First check token format without verification (to get header)
      let decoded: jwt.Jwt | null;
      try {
        decoded = jwt.decode(token, { complete: true });
      } catch (error) {
        const err = error as Error;
        metrics.tokenValidations.inc({ result: 'invalid', error_type: 'format' });
        throw new Error(`Token format error: ${err.message}`);
      }

      if (!decoded || !decoded.header || !decoded.header.kid) {
        metrics.tokenValidations.inc({ result: 'invalid', error_type: 'format' });
        throw new Error('Invalid token format or missing key ID');
      }

      // Get the public key for this token
      const signingKey = await this._getSigningKey(decoded.header.kid);

      // Verify token with full checks
      const verifiedToken = jwt.verify(token, signingKey.publicKey, this.verifyOptions) as Auth0TokenPayload;

      // Additional security checks
      
      // 1. Check if token has been explicitly revoked
      if (verifiedToken.jti && await this._isTokenRevoked(verifiedToken.jti)) {
        throw new Error('Token has been revoked');
      }
      
      // 2. Check required claims
      const requiredClaims = ['sub', 'iat', 'exp', 'aud', 'iss'];
      for (const claim of requiredClaims) {
        if (!verifiedToken[claim]) {
          metrics.tokenValidations.inc({ result: 'invalid', error_type: 'missing_claim' });
          throw new Error(`Missing required claim: ${claim}`);
        }
      }
      
      // 3. Check for unreasonable expiration times (e.g., tokens that expire years in the future)
      const maxTokenLifetime = 24 * 60 * 60; // 24 hours in seconds
      if (verifiedToken.exp - verifiedToken.iat > maxTokenLifetime) {
        logger.warn('Token lifetime exceeds maximum allowed', {
          sub: verifiedToken.sub,
          lifetime: verifiedToken.exp - verifiedToken.iat
        });
        // We might choose to reject these tokens in a strict security environment
        // Here we just log a warning but accept the token
      }

      // Record successful validation in metrics
      metrics.tokenValidations.inc({ result: 'valid', error_type: 'none' });
      
      // Record validation duration
      const [seconds, nanoseconds] = process.hrtime(startTime);
      metrics.tokenValidationDuration.observe(seconds + nanoseconds / 1e9);

      return verifiedToken;
    } catch (error) {
      // Record validation duration even for failures
      const [seconds, nanoseconds] = process.hrtime(startTime);
      metrics.tokenValidationDuration.observe(seconds + nanoseconds / 1e9);
      
      const err = error as Error;
      if (err.name === 'TokenExpiredError') {
        const expiredError = err as jwt.TokenExpiredError;
        logger.info('Token expired', { error: err.message, expiredAt: expiredError.expiredAt });
        metrics.tokenValidations.inc({ result: 'invalid', error_type: 'expired' });
        throw new Error('Token has expired');
      } else if (err.name === 'JsonWebTokenError') {
        logger.warn('JWT validation error', { error: err.message });
        metrics.tokenValidations.inc({ result: 'invalid', error_type: 'jwt_error' });
        throw new Error(`Token validation failed: ${err.message}`);
      } else {
        logger.error(`Unexpected token validation error: ${err.message}`, { error: err.stack });
        metrics.tokenValidations.inc({ result: 'invalid', error_type: 'unexpected' });
        throw new Error(`Token validation error: ${err.message}`);
      }
    }
  }

  /**
   * Validate a token and cache the result
   * @param token - JWT token to validate
   * @param tokenHash - Hash of the token for caching (last 32 chars)
   * @returns Validated token
   */
  async validateAndCacheToken(token: string, tokenHash: string): Promise<Auth0TokenPayload> {
    try {
      // Create a cache key based on token hash
      const cacheKey = `jwt:${tokenHash}`;
      const tokenCache = sharedRedisService.getTokenCache();
      
      // If no cache manager, just validate the token directly
      if (!tokenCache) {
        logger.warn('Token cache not available, validating without caching');
        return await this.validateToken(token);
      }
      
      // Use the CacheManager to handle cache lookup, validation, and storage
      return await tokenCache.withCache<Auth0TokenPayload>(
        cacheKey,
        async () => {
          // Cache miss, validate the token
          logger.debug('Token not in cache, validating');
          const validatedToken = await this.validateToken(token);
          
          // Return the validated token to be cached
          return validatedToken;
        },
        {
          // Set a fixed TTL based on config
          ttl: config.redis.ttl.token
        }
      );
    } catch (error) {
      const err = error as Error;
      logger.error(`Token validation and caching error: ${err.message}`, { error: err.stack });
      throw error;
    }
  }

  /**
   * Revoke a token explicitly (useful for logout)
   * @param jti - JWT ID to revoke
   * @param token - The full token (used to get expiration time)
   * @returns Success status
   */
  async revokeToken(jti: string, token?: string): Promise<boolean> {
    try {
      if (!jti) {
        metrics.tokenRevocations.inc({ result: 'failure' });
        throw new Error('JWT ID (jti) is required to revoke a token');
      }
      
      // Add to in-memory set for immediate local effect
      this.revokedTokens.add(jti);
      
      // Determine TTL for revocation
      let ttl = 24 * 60 * 60; // Default 24 hours
      
      // Get token expiration if full token provided
      if (token) {
        try {
          const decoded = jwt.decode(token) as Auth0TokenPayload | null;
          if (decoded && decoded.exp) {
            const now = Math.floor(Date.now() / 1000);
            ttl = Math.max(0, decoded.exp - now);
            
            logger.info(`Token revoked: ${jti}, expires in ${ttl} seconds`);
            
            // Schedule cleanup from memory (for long-lived server instances)
            if (ttl > 0) {
              setTimeout(() => {
                this.revokedTokens.delete(jti);
                logger.debug(`Removed expired revoked token from memory: ${jti}`);
              }, ttl * 1000);
            }
          }
        } catch (error) {
          const err = error as Error;
          logger.warn(`Error decoding token during revocation: ${err.message}`);
          // Continue with revocation even if we can't determine expiration
        }
      }
      
      // Add to shared Redis cache for distributed revocation
      const tokenCache = sharedRedisService.getTokenCache();
      if (tokenCache && ttl > 0) {
        // Use the revoked: prefix to distinguish from regular token cache entries
        await tokenCache.set(`revoked:${jti}`, { revoked: true, timestamp: Date.now() }, { ttl });
        logger.debug(`Added revoked token to distributed cache: ${jti}`);
      }
      
      metrics.tokenRevocations.inc({ result: 'success' });
      return true;
    } catch (error) {
      const err = error as Error;
      logger.error(`Error revoking token: ${err.message}`, { error: err.stack, jti });
      metrics.tokenRevocations.inc({ result: 'failure' });
      return false;
    }
  }
}

export default new TokenValidationService();