import { createLogger } from '../utils/logger';
import * as secretsManager from '../utils/secretsManager';
import permissionCacheService from './permissionCacheService';
import config from '../../config';
import { Auth0TokenPayload, Auth0User, PermissionCheck } from '../types';

const logger = createLogger('auth0Service');

/**
 * Service to handle Auth0 related functionality
 */
class Auth0Service {
  private domain: string;
  private audience: string;
  private clientId: string | null;
  private clientSecret: string | null;
  private managementApiToken: string | null;
  private managementApiTokenExpiry: number | null;

  constructor() {
    // Initialize with Auth0 configuration
    this.domain = config.auth0.domain;
    this.audience = config.auth0.audience;
    
    // These will be loaded from secrets manager when needed
    this.clientId = null;
    this.clientSecret = null;
    this.managementApiToken = null;
    this.managementApiTokenExpiry = null;
  }

  /**
   * Load Auth0 credentials from secrets manager
   * @private
   */
  private async loadCredentials(): Promise<void> {
    if (!this.clientId || !this.clientSecret) {
      this.clientId = await secretsManager.getSecret('auth0.clientId');
      this.clientSecret = await secretsManager.getSecret('auth0.clientSecret');
      
      if (!this.clientId || !this.clientSecret) {
        logger.warn('Auth0 client credentials not found in secrets manager');
      }
    }
  }

  /**
   * Extract user information from the validated JWT token
   * @param payload - Decoded JWT payload
   * @returns Formatted user information
   */
  extractUserInfo(payload: Auth0TokenPayload): Auth0User {
    try {
      if (!payload) {
        throw new Error('No payload provided');
      }

      // Define namespace for custom claims
      const namespace = 'https://birddogit.com';
      
      // Extract standard and custom claims
      const userId = String(payload[`${namespace}/user_id`] || payload.sub);
      const email = payload['email'] ? String(payload['email']) : '';
      const roles = (payload[`${namespace}/roles`] as string[]) || [];
      const permissions = (payload['permissions'] as string[]) || [];
      
      return {
        user_id: userId,
        email,
        roles,
        permissions
      };
    } catch (error) {
      const err = error as Error;
      logger.error(`Error extracting user info: ${err.message}`, { error: err.stack });
      throw error;
    }
  }

  /**
   * Check if user has the required permissions
   * Uses the enhanced permission cache service
   * @param user - User object with roles and permissions
   * @param resource - Resource being accessed
   * @param resourceId - Resource ID (optional)
   * @param action - Action being performed
   * @returns Whether user has permission
   */
  async checkPermission(user: Auth0User, resource: string, resourceId: string | undefined, action: string): Promise<boolean> {
    try {
      // Use the advanced permission cache service
      return await permissionCacheService.checkPermission(user, resource, resourceId, action);
    } catch (error) {
      const err = error as Error;
      logger.error(`Error checking permission: ${err.message}`, { 
        error: err.stack, 
        user: user.user_id, 
        resource, 
        action 
      });
      return false;
    }
  }

  /**
   * Invalidate cached permissions when a user's roles change
   * @param userId - User ID
   * @returns Success status
   */
  async invalidateUserPermissions(userId: string): Promise<boolean> {
    try {
      return await permissionCacheService.invalidateUserPermissions(userId);
    } catch (error) {
      const err = error as Error;
      logger.error(`Error invalidating user permissions: ${err.message}`, { 
        error: err.stack,
        userId 
      });
      return false;
    }
  }

  /**
   * Invalidate cached permissions when a resource changes
   * @param resource - Resource type
   * @param resourceId - Resource ID
   * @returns Success status
   */
  async invalidateResourcePermissions(resource: string, resourceId?: string): Promise<boolean> {
    try {
      return await permissionCacheService.invalidateResourcePermissions(resource, resourceId);
    } catch (error) {
      const err = error as Error;
      logger.error(`Error invalidating resource permissions: ${err.message}`, { 
        error: err.stack,
        resource,
        resourceId 
      });
      return false;
    }
  }
}

export default new Auth0Service();