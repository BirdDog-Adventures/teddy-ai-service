import { Request, Response, NextFunction } from 'express';
import { verifyToken, hasRequiredRoles } from '../services/authService';
import { RouteConfig } from '../routes/routeConfig';
import { BirdDogError, ErrorCode } from '../utils/errors';
import { Logger } from '../utils/logger';

/**
 * Extract token from the Authorization header
 */
function extractToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  
  return authHeader.substring(7); // Remove 'Bearer ' prefix
}

/**
 * JWT validation middleware
 */
export const authMiddleware = (routeConfig: RouteConfig) => async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  // Skip authentication if not required for this route
  if (!routeConfig.authentication?.required) {
    return next();
  }

  try {
    // Extract token from Authorization header
    const token = extractToken(req);
    if (!token) {
      throw new BirdDogError(
        ErrorCode.AUTHENTICATION_ERROR,
        'Authentication required',
        { context: { path: req.path } }
      );
    }

    // Verify the token
    const decodedToken = await verifyToken(token);

    // Attach user context to request
    req.user = decodedToken;

    // Log user info
    req.logger?.info('User authenticated', {
      userId: decodedToken['https://birddogit.com/user_id'],
      roles: decodedToken['https://birddogit.com/roles']
    });

    // Check scopes/roles if required
    if (routeConfig.authentication.scopes && routeConfig.authentication.scopes.length > 0) {
      const userRoles = decodedToken['https://birddogit.com/roles'] || [];
      const requiredScopes = routeConfig.authentication.scopes;

      // For simplicity, let's check if any required scope matches with any user role
      // In a more sophisticated system, you would map scopes to permissions
      const validRoles = ['admin']; // Admin always has access
      
      // Map scopes to roles based on the endpoint
      if (requiredScopes.includes('events:write')) {
        validRoles.push('user', 'landowner');
      }
      
      if (requiredScopes.includes('landowner:access')) {
        validRoles.push('landowner', 'manager');
      }

      const hasRequiredAccess = hasRequiredRoles(userRoles, validRoles);

      if (!hasRequiredAccess) {
        throw new BirdDogError(
          ErrorCode.AUTHORIZATION_ERROR,
          'Insufficient permissions',
          {
            context: {
              path: req.path,
              requiredScopes,
              userRoles
            }
          }
        );
      }
    }

    // Authentication successful
    next();

  } catch (error) {
    Logger.error('Authentication error', {
      path: req.path,
      error: error instanceof Error ? error.message : 'Unknown error'
    });

    if (error instanceof BirdDogError) {
      return next(error);
    }

    return next(new BirdDogError(
      ErrorCode.AUTHENTICATION_ERROR,
      'Invalid authentication credentials',
      { originalError: error as Error }
    ));
  }
};

/**
 * Middleware to check if the user has specific roles
 */
export const requireRoles = (roles: string[]) => (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  if (!req.user) {
    return next(new BirdDogError(
      ErrorCode.AUTHENTICATION_ERROR,
      'Authentication required',
      { context: { path: req.path } }
    ));
  }

  const userRoles = req.user['https://birddogit.com/roles'] || [];
  
  if (hasRequiredRoles(userRoles, roles)) {
    return next();
  }

  next(new BirdDogError(
    ErrorCode.AUTHORIZATION_ERROR,
    'Insufficient permissions',
    {
      context: {
        path: req.path,
        requiredRoles: roles,
        userRoles
      }
    }
  ));
};

/**
 * Middleware to check if the user has access to an account
 */
export const requireAccountAccess = (accountIdParam: string = 'accountId') => (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  if (!req.user) {
    return next(new BirdDogError(
      ErrorCode.AUTHENTICATION_ERROR,
      'Authentication required',
      { context: { path: req.path } }
    ));
  }

  const accountId = req.params[accountIdParam];
  if (!accountId) {
    return next(new BirdDogError(
      ErrorCode.VALIDATION_ERROR,
      `Account ID parameter '${accountIdParam}' is required`,
      { context: { path: req.path } }
    ));
  }

  const user = req.user;
  const roles = user['https://birddogit.com/roles'] || [];
  
  // Admin can access all accounts
  if (roles.includes('admin')) {
    return next();
  }
  
  // Landowner can access their own account
  if (roles.includes('landowner') && 
      user['https://birddogit.com/account_id'] === accountId) {
    return next();
  }
  
  // Manager needs specific account access
  if (roles.includes('manager')) {
    const managedAccounts = user['https://birddogit.com/managed_accounts'] || [];
    
    if (managedAccounts.includes(accountId)) {
      return next();
    }
  }
  
  next(new BirdDogError(
    ErrorCode.AUTHORIZATION_ERROR,
    'You do not have access to this account',
    {
      context: {
        path: req.path,
        accountId,
        userRoles: roles
      }
    }
  ));
};