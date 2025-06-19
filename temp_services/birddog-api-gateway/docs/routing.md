# Routing System

This document explains the routing system of the BirdDog API Gateway, including route configuration, path matching, and request forwarding.

## Overview

The API Gateway routes incoming client requests to appropriate backend services based on URL paths and other request attributes. The routing system is designed to be:

- **Declarative**: Routes are defined in a clear, structured format
- **Flexible**: Support for various matching criteria and routing behaviors
- **Maintainable**: Easy to update and understand routing rules
- **Performant**: Efficient path matching and request forwarding

## Route Configuration

Routes are defined in a TypeScript configuration file, allowing for type safety and code organization.

### Route Configuration Schema

```typescript
interface RouteConfig {
  // Path pattern to match (supports wildcards)
  path: string;
  
  // Target service hostname and port
  service: string;
  port: number;
  
  // Optional HTTP methods to match (defaults to all)
  methods?: string[];
  
  // Optional path prefix stripping
  stripPrefix?: boolean;
  
  // Optional path rewriting rules
  rewrite?: Record<string, string>;
  
  // Request timeout in milliseconds
  timeout?: number;
  
  // Number of retry attempts
  retries?: number;
  
  // Authentication requirements
  authentication?: {
    required: boolean;
    scopes?: string[];
  };
  
  // Rate limiting configuration
  rateLimit?: {
    requestsPerMinute: number;
    burstSize: number;
  };
}
```

### Example Route Configuration

```typescript
export const routes: RouteConfig[] = [
  // Authentication Service routes
  {
    path: '/api/v1/auth/*',
    service: 'auth0-adapter.birddog-authentication.svc.cluster.local',
    port: 80,
    timeout: 5000,
    authentication: { required: false } // Auth service handles its own auth
  },
  
  // Event Pipeline routes
  {
    path: '/api/v1/events/*',
    service: 'event-ingestion-api.birddog-events.svc.cluster.local',
    port: 80,
    timeout: 30000,
    authentication: {
      required: true,
      scopes: ['events:write']
    },
    rateLimit: {
      requestsPerMinute: 300,
      burstSize: 50
    }
  },
  
  // Java Backend routes
  {
    path: '/api/v1/marketplace/*',
    service: 'java-backend.birddog-core.svc.cluster.local',
    port: 8080,
    timeout: 15000,
    authentication: {
      required: true
    }
  }
];
```

## Path Matching

The routing system uses a straightforward path matching algorithm:

1. Iterate through all defined routes in order
2. Check if the request path matches the route's path pattern
3. For wildcard routes, check if the request path starts with the pattern prefix
4. For exact routes, check for an exact match
5. Once a match is found, apply any path rewriting rules
6. Forward the request to the target service

### Path Pattern Types

The routing system supports several types of path patterns:

1. **Exact match**: `/api/v1/status` matches only the exact path
2. **Prefix match**: `/api/v1/users/*` matches any path starting with `/api/v1/users/`
3. **Parameterized paths**: Planned for future implementation

### Path Rewriting

The routing system supports path rewriting to modify the request path before forwarding:

1. **Prefix stripping**: Remove a prefix from the path 
   - e.g., `/api/v1/users/123` → `/users/123`
2. **Pattern replacement**: Replace parts of the path based on patterns
   - e.g., `/api/v1/users/123` → `/v2/users/123`

## Request Forwarding

Once a route is matched, the request is forwarded to the target service:

1. Create a new HTTP request to the target service
2. Copy and filter request headers
3. Copy request body and query parameters
4. Apply timeout and retry configuration
5. Send the request and await response
6. Copy and filter response headers
7. Forward the response body to the client

### Header Handling

The gateway filters certain headers during forwarding:

1. **Removed request headers**: `host`, `connection`
2. **Removed response headers**: `transfer-encoding`
3. **Added headers**: 
   - `X-Forwarded-For`: Client IP address
   - `X-Forwarded-Proto`: Original protocol (http/https)
   - `X-Forwarded-Host`: Original host header
   - `X-Request-ID`: Correlation ID for request tracing

## Service Discovery

The API Gateway supports service discovery through:

1. **Direct DNS**: Using internal Kubernetes service DNS
2. **Environment configuration**: Service endpoints from environment variables
3. **Future enhancement**: Dynamic service discovery with health checking

## Traffic Management

The routing system implements several traffic management features:

### Timeouts

Each route can specify a timeout value in milliseconds. If the target service does not respond within this time, the request is terminated with a 504 Gateway Timeout response.

### Retries

For idempotent methods (GET, HEAD, OPTIONS), the gateway can automatically retry failed requests:

1. **Retry count**: Number of retry attempts
2. **Retry delay**: Exponential backoff between retries
3. **Retry conditions**: 5xx responses, network errors, timeouts

### Circuit Breaking

The gateway implements a circuit breaker pattern to prevent cascading failures:

1. **Failure threshold**: Number of failures before opening the circuit
2. **Reset timeout**: Time before attempting to close the circuit
3. **Half-open state**: Limited requests to test if service has recovered

## Route Loading and Reloading

The current implementation loads routes from the TypeScript configuration at startup. Future enhancements will include:

1. **Dynamic reloading**: Update routes without restart
2. **External configuration**: Load routes from external storage
3. **Admin API**: API for managing routes at runtime

## Routing Middleware Implementation

The routing middleware integrates with Express.js to handle request routing:

```typescript
export const routingMiddleware = async (req, res, next) => {
  try {
    // Find matching route
    const route = findMatchingRoute(req.path);
    if (!route) {
      return res.status(404).json({
        success: false,
        code: 'ROUTE_NOT_FOUND',
        message: 'The requested API endpoint does not exist'
      });
    }

    // Forward request to service
    const response = await forwardRequest(req, route);

    // Send response back to client
    res.status(response.status)
      .set(filterResponseHeaders(response.headers))
      .send(response.data);
      
  } catch (error) {
    // Handle errors
    // ...
  }
};
```

## Debugging Routes

To debug routing issues, the gateway provides:

1. **Debug logs**: Detailed logs of route matching decisions
2. **Headers**: `X-Matched-Route` header in debug mode
3. **Metrics**: Route-specific request metrics

## Adding New Routes

To add a new route to the API Gateway:

1. Update the route configuration file (`src/routes/routeConfig.ts`)
2. Add the new route with appropriate parameters
3. Test the route with the appropriate authentication
4. Deploy the updated gateway

## Future Enhancements

Planned enhancements to the routing system:

1. **Regular expression matching**: Support regex path patterns
2. **Content-based routing**: Route based on request content
3. **Header-based routing**: Route based on request headers
4. **Weighted routing**: Route traffic based on weights
5. **A/B testing**: Split traffic between services
6. **GraphQL support**: Handle GraphQL requests with schema stitching