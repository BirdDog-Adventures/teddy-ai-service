# Auth0 Integration Reference for API Gateway Development

This document provides reference information about how the BirdDog authentication service integrates with Auth0, to ensure consistent implementation between the authentication service and the API Gateway.

## Auth0 Configuration Summary

- **Development Domain**: `birddog-dev.us.auth0.com`
- **Production Domain**: `birddog.us.auth0.com`
- **Development API Audience**: `https://auth-dev.birddogit.com`
- **Production API Audience**: `https://auth.birddogit.com`

## JWT Token Format

Auth0 JWT tokens contain the following key claims:

```json
{
  "iss": "https://birddog-dev.us.auth0.com/",
  "sub": "auth0|user_id",
  "aud": "https://auth-dev.birddogit.com",
  "exp": 1716675789,
  "iat": 1716589389,
  "https://birddogit.com/roles": ["user", "landowner"],
  "https://birddogit.com/user_id": "user-uuid-here",
  "https://birddogit.com/permissions": ["profile:read", "property:edit"],
  "https://birddogit.com/account_id": "account-uuid-here"
}
```

For manager roles, additional claims may be present:

```json
{
  "https://birddogit.com/managed_accounts": ["account-id-1", "account-id-2"],
  "https://birddogit.com/account_permissions": {
    "account-id-1": ["property:edit", "bookings:manage"],
    "account-id-2": ["property:read", "analytics:view"]
  }
}
```

## Role-Based Access Control

BirdDog uses the following roles:

| Role | Description |
|------|-------------|
| `user` | Base role for all users (hunters) |
| `landowner` | Land provider account |
| `manager` | Account managers assigned by landowners |
| `admin` | Administrator account |

## Auth0 Service Implementation

The authentication service provides the following key functionalities:

### Token Validation

The JWT middleware (`jwtMiddleware.ts`) handles token validation with these steps:

1. Extracts the JWT token from request headers
2. Validates the token signature against Auth0's JWKS endpoint
3. Verifies token expiration, issuer, and audience claims 
4. Validates required custom claims
5. Checks for token revocation
6. Uses Redis cache for performance optimization
7. Sets validated token data on the request object

```typescript
// Example JWT middleware implementation pattern
export const validateJwtRobust = async (req: Request, res: Response, next: NextFunction) => {
  try {
    // Extract token
    const token = extractToken(req);
    if (!token) {
      return res.status(401).json({ error: 'No token provided' });
    }

    // Validate token
    const validatedToken = await tokenValidationService.validateToken(token);
    
    // Set token data on request
    req.auth = validatedToken;
    
    next();
  } catch (error) {
    logger.error('JWT validation error', { error });
    return res.status(401).json({ error: 'Invalid token' });
  }
};
```

### Permission Checking

Permission checks include:

1. Extract user roles from JWT token
2. Check if user has required permission directly or via roles
3. For resource-specific permissions, verify account access
4. Cache results in Redis for performance

```typescript
// Example permission check pattern 
export const checkPermission = async (
  userId: string,
  resourceType: string,
  resourceId: string,
  action: string
): Promise<boolean> => {
  // Check cache first
  const cachedResult = await permissionCacheService.getPermissionResult(
    userId, resourceType, resourceId, action
  );
  
  if (cachedResult !== null) {
    return cachedResult;
  }
  
  // If not in cache, perform full permission check
  const userRoles = await getUserRoles(userId);
  const hasPermission = await calculatePermission(userRoles, resourceType, resourceId, action);
  
  // Cache the result
  await permissionCacheService.cachePermissionResult(
    userId, resourceType, resourceId, action, hasPermission
  );
  
  return hasPermission;
};
```

### Token Refresh

The token refresh flow:

1. Client sends refresh token to `/auth/refresh` endpoint
2. Service validates refresh token and exchanges it with Auth0
3. New access token is issued and returned to client 
4. Brief caching is used to prevent duplicate refreshes

## Auth0 Integration Best Practices

When implementing Auth0 in the API Gateway, follow these patterns:

### 1. JWT Validation

- Use a robust middleware pattern similar to `jwtMiddleware.ts`
- Validate all required claims including custom role claims
- Implement proper error handling with specific error messages
- Use caching for JWKS keys and validated tokens

### 2. Role-Based Access Control

- Extract roles from the `https://birddogit.com/roles` claim
- Check account-specific permissions for manager roles
- Validate resource access against user permissions
- Use a middleware pattern to protect routes:

```javascript
// Example for API Gateway role verification
function requireRole(requiredRoles) {
  return (req, res, next) => {
    const userRoles = req.auth['https://birddogit.com/roles'] || [];
    
    if (userRoles.some(role => requiredRoles.includes(role))) {
      return next();
    }
    
    return res.status(403).json({
      error: 'Forbidden',
      message: 'Insufficient permissions'
    });
  };
}

// Route protection example
app.get('/api/properties/:id', 
  validateJwt,
  requireRole(['landowner', 'admin']),
  propertyController.getProperty
);
```

### 3. Manager Account Authorization

Special handling for manager roles that have permissions on specific accounts:

```javascript
// Example for API Gateway manager authorization
function authorizeManagerAccess(req, res, next) {
  const user = req.auth;
  const requestedAccountId = req.params.accountId;
  const roles = user['https://birddogit.com/roles'] || [];
  
  // Admin can access all accounts
  if (roles.includes('admin')) {
    return next();
  }
  
  // Landowner can access their own account
  if (roles.includes('landowner') && 
      user['https://birddogit.com/account_id'] === requestedAccountId) {
    return next();
  }
  
  // Manager needs specific account access
  if (roles.includes('manager')) {
    const managedAccounts = user['https://birddogit.com/managed_accounts'] || [];
    
    if (managedAccounts.includes(requestedAccountId)) {
      // Check specific permissions if needed
      const accountPermissions = user['https://birddogit.com/account_permissions'] || {};
      const permissions = accountPermissions[requestedAccountId] || [];
      
      // Check for required permission (example)
      if (permissions.includes('property:edit')) {
        return next();
      }
    }
  }
  
  return res.status(403).json({
    error: 'Forbidden',
    message: 'You do not have access to this account'
  });
}
```

### 4. Error Handling

Implement consistent error handling for authentication issues:

```javascript
// Example error format for API Gateway
function handleAuthError(err, req, res, next) {
  if (err.name === 'UnauthorizedError') {
    return res.status(401).json({
      error: 'Unauthorized',
      message: 'Invalid or expired token',
      code: 'invalid_token'
    });
  }
  
  if (err.name === 'ForbiddenError') {
    return res.status(403).json({
      error: 'Forbidden',
      message: 'Insufficient permissions',
      code: 'insufficient_permissions'
    });
  }
  
  next(err);
}
```

### 5. Metrics and Monitoring

Implement consistent metrics for authentication operations:

- Track token validation rates and errors
- Monitor permission check performance
- Track rate-limiting and potential security issues
- Use consistent naming and tagging for metrics

## Integration with API Gateway

The API Gateway should implement these key authentication touchpoints:

1. **JWT Validation Middleware**:
   - Validate all incoming JWT tokens
   - Extract and make user context available to all routes
   - Handle token errors consistently

2. **Permission Middleware**:
   - Create middleware for checking RBAC permissions
   - Implement route-specific permission checks
   - Handle resource-specific access control

3. **Token Refresh Support**:
   - Proxy token refresh requests to the auth service
   - Handle token expiration gracefully

4. **Error Standardization**:
   - Maintain consistent auth error formats
   - Provide clear error messages to clients

## Conclusion

The API Gateway should follow the patterns established in the authentication service for a consistent authentication and authorization experience. By adhering to these patterns, the API Gateway will provide a secure, performant, and maintainable authorization layer for the BirdDog platform.

For more details on the authentication service implementation, refer to the following source files:
- `src/services/auth0Service.ts`
- `src/middleware/jwtMiddleware.ts`
- `src/services/tokenValidationService.ts`
- `src/services/permissionCacheService.ts`