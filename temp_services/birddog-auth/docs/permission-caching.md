# Permission Caching Strategy

This document explains the advanced permission caching strategy implemented in the BirdDog Auth service.

## Overview

The permission caching system is designed to optimize performance while ensuring that permission changes are reflected in a timely manner. It uses Redis as a cache backend and implements a sophisticated tracking and invalidation system to handle permission changes.

## Key Components

1. **Permission Cache Service**: A dedicated service for caching and managing permissions
2. **Resource-Based TTLs**: Different TTLs for different resource types
3. **Invalidation APIs**: Endpoints to invalidate permissions when roles or resources change
4. **Permission Metrics**: Prometheus metrics to monitor cache hit/miss rates and performance

## Caching Strategy

### TTL-Based Expiration

Permissions are cached with different TTLs based on resource type:

| Resource Type | TTL (seconds) | Rationale |
|---------------|---------------|-----------|
| `property`    | 3600 (1 hour) | Properties change infrequently |
| `booking`     | 300 (5 mins)  | Bookings change more often |
| `user`        | 1800 (30 mins)| User data changes occasionally |
| Default       | 300 (5 mins)  | Conservative default for other resources |

### Cache Key Structure

Permission cache keys follow this pattern:
```
perm:<user_id>:<resource>:<resourceId>:<action>
```

Example: `perm:user123:property:prop456:read`

### Tracking & Invalidation

The service maintains in-memory maps to track:

1. **User-Cache Relationship**: Which cache keys belong to which user
2. **Role-User Relationship**: Which users belong to which roles

This allows for efficient targeted invalidation of permissions:

- When a user's roles change, only that user's permissions are invalidated
- When a resource changes, only permissions for that specific resource are invalidated
- When a role's permissions change, all users with that role have their permissions invalidated

## Invalidation APIs

The service provides several APIs for invalidating cached permissions:

### Invalidate User Permissions

```
POST /auth/invalidate-permissions/user/:userId
```

Invalidates all cached permissions for a specific user. Requires admin role.

### Invalidate Resource Permissions

```
POST /auth/invalidate-permissions/resource/:resourceType/:resourceId?
```

Invalidates all cached permissions for a specific resource. The resourceId is optional - if omitted, all permissions for the resource type are invalidated. Requires admin role.

### Invalidate All Permissions

```
POST /auth/invalidate-permissions/all
```

Invalidates all permission caches. This is a destructive operation that requires a confirmation string in the request body. Requires admin role.

Request body:
```json
{
  "confirmation": "I_UNDERSTAND_THIS_WILL_INVALIDATE_ALL_PERMISSIONS"
}
```

## Integration with Auth0 Service

The Auth0 Service delegates permission checks to the Permission Cache Service and exposes methods for invalidating permissions:

```javascript
// Check permission
const allowed = await auth0Service.checkPermission(user, resource, resourceId, action);

// Invalidate user permissions
await auth0Service.invalidateUserPermissions(userId);

// Invalidate resource permissions
await auth0Service.invalidateResourcePermissions(resourceType, resourceId);
```

## Monitoring and Metrics

The permission caching system exposes several Prometheus metrics:

- `birddog_auth_permission_checks_total` - Total number of permission checks with labels for result, resource, action, and cached
- `birddog_auth_permission_cache_operations_total` - Total number of cache operations with labels for operation and result
- `birddog_auth_permission_check_duration_seconds` - Permission check duration histogram with cached label

These metrics help monitor:
- Cache hit/miss rates
- Permission check performance
- Invalidation operations

## Future Improvements

1. **Distributed Cache Tracking**: Replace in-memory tracking with Redis pub/sub for distributed deployments
2. **Batch Invalidation**: Support for batch invalidation operations
3. **Permission Hierarchy**: Add support for hierarchical permissions and inheritance
4. **Event-Based Invalidation**: Integration with event system for automatic invalidation on resource changes