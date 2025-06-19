# Redis Service Implementation Guide

## Overview

This document describes the implementation of Redis caching using the `@birddog-adventures/shared-redis` package in the BirdDog Auth service. This implementation provides robust caching, connection pooling, and advanced Redis features to improve performance and reliability.

## Architecture

The Redis integration follows a centralized access pattern through the `SharedRedisService` singleton:

```
                             ┌──────────────────┐
                             │ SharedRedisService│
                             └──────────────────┘
                                    │
                 ┌───────────┬──────┴──────┬──────────┐
                 │           │             │          │
      ┌──────────▼────┐ ┌────▼─────┐ ┌─────▼─────┐ ┌──▼───────────┐
      │ PermissionCache│ │TokenCache│ │RedisClient│ │RedisHealthCheck│
      └───────────────┘ └──────────┘ └───────────┘ └──────────────┘
```

## Key Components

### SharedRedisService

The `SharedRedisService` is the central entry point for all Redis operations:

```typescript
import { sharedRedisService } from '../services/sharedRedisService';

// Initialize Redis connections
await sharedRedisService.initialize();
```

The service provides access to:

1. **Permission Cache Manager**: For caching permission check results
2. **Token Cache Manager**: For caching token validation results
3. **Redis Client**: For direct Redis operations (when needed)
4. **Health Check**: For monitoring Redis connection health
5. **Redis Metrics**: For tracking Redis performance

### Redis Factory

The shared Redis package provides a factory pattern for creating Redis components:

```typescript
// Example from sharedRedisService.ts
this.redisClient = RedisFactory.createClient(redisOptions);
this.permissionCache = RedisFactory.createCacheManager(this.redisClient, {
  namespace: 'permissions',
  ttl: config.redis.ttl.permission || 300
});
```

## Using the Cache Managers

### Permission Caching

The permission cache manager is used in the `permissionCacheService`:

```typescript
// Get the cache manager
const cacheManager = sharedRedisService.getPermissionCache();

// Use withCache pattern for automatic caching
const result = await cacheManager.withCache(
  cacheKey,
  async () => {
    // This function is only called on cache miss
    return this._evaluatePermission(user, resource, resourceId, action);
  },
  {
    ttl: this._getTtlForResource(resource)
  }
);
```

### Token Caching

The token cache manager is used in the `tokenValidationService`:

```typescript
// Get the cache manager
const tokenCache = sharedRedisService.getTokenCache();

// Use withCache pattern for token validation
return await tokenCache.withCache<Auth0TokenPayload>(
  cacheKey,
  async () => {
    // Cache miss, validate the token
    const validatedToken = await this.validateToken(token);
    return validatedToken;
  },
  {
    ttl: config.redis.ttl.token
  }
);
```

## Advanced Features

### Pattern-based Invalidation

```typescript
// Invalidate all permissions for a resource
const pattern = `perm:*:${resource}:${resourceId || '*'}:*`;
await cacheManager.invalidatePattern(pattern);
```

### Tag-based Invalidation

```typescript
// Set cache with tags
await cacheManager.set(key, value, { 
  ttl: 300,
  tags: ['user:123', 'role:admin'] 
});

// Invalidate by tag
await cacheManager.invalidateByTags(['user:123']);
```

### Health Monitoring

```typescript
// Get health check
const healthCheck = sharedRedisService.getHealthCheck();
const status = await healthCheck.checkHealth();

// Get detailed status
const details = await healthCheck.getDetailedStatus();
```

## Mock Support for Testing

The service provides comprehensive mock support for testing:

```typescript
// In tests/setup.ts
process.env.NODE_ENV = 'test';
process.env.ENABLE_REDIS_IN_TESTS = 'true';

// Mock implementation in sharedRedisService.ts
private createMockInstances(): void {
  // Create mock Redis client
  const mockRedisClient = new EventEmitter() as IRedisClient;
  mockRedisClient.get = async <T>(): Promise<T | null> => null;
  // ... other methods

  // Create mock cache managers
  const mockCacheManager: ICacheManager = {
    get: async () => null,
    set: async () => true as any,
    // ... other methods
  };

  this.permissionCache = mockCacheManager;
  this.tokenCache = mockCacheManager;
}
```

## Configuration

### Redis Connection Options

```typescript
// Configuration for Redis connection
const redisOptions: Record<string, any> = {
  host: config.redis.host,
  port: config.redis.port,
  tls: useTLS ? { rejectUnauthorized: false } : undefined,
  username: username || undefined,
  password: password || undefined,
  enableMetrics: true,
  logger: logger
};
```

### Environment Variables

- `REDIS_HOST`: Redis server hostname
- `REDIS_PORT`: Redis server port
- `REDIS_SSL`: Enable TLS for Redis connections
- `REDIS_POOL_SIZE`: Size of the connection pool (default: 5 in dev, 10 in prod)
- `ENABLE_REDIS_IN_TESTS`: Enable Redis mock in tests
- `SKIP_REDIS_DEV`: Skip Redis in development environment

## Performance Considerations

### Connection Pooling

The connection pool size is configurable:

```typescript
const poolSize = process.env['NODE_ENV'] === 'production' 
  ? (Number(process.env['REDIS_POOL_SIZE']) || 10) 
  : (Number(process.env['REDIS_POOL_SIZE']) || 5);
```

### Resource-Specific TTLs

Different resources have different TTLs:

```typescript
const resourceTtls: Record<string, number> = {
  'property': 3600,     // Properties change infrequently (1 hour)
  'booking': 300,       // Bookings change more often (5 minutes)
  'user': 1800          // User data changes occasionally (30 minutes)
};
```

## Best Practices

1. **Use the withCache Pattern**: Leverages automatic caching with proper error handling

2. **Add Specific TTLs**: Use resource-specific TTLs for optimal freshness

3. **Include Proper Invalidation**: Ensure cache invalidation when data changes

4. **Handle Cache Failures Gracefully**: Always provide fallback paths when caching fails

5. **Monitor Cache Performance**: Use the provided metrics to track hit rates and performance

## Conclusion

The shared Redis implementation provides robust caching capabilities that improve performance and reliability. It's a core part of the Auth service architecture and should be used consistently throughout the codebase.