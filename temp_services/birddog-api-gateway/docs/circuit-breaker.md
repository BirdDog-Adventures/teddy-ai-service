# Circuit Breaker Pattern

## Overview

The Circuit Breaker pattern is a resilience pattern that prevents cascading failures in distributed systems. BirdDog's API Gateway implements a circuit breaker to detect service failures and temporarily stop requests to failing downstream services, allowing them time to recover.

This implementation uses a Redis-backed, distributed circuit breaker with automated recovery mechanisms. The pattern helps maintain overall system availability when individual services experience failures.

## How It Works

The circuit breaker works like an electrical circuit breaker, cutting off flow when a problem is detected:

### States

1. **CLOSED (Normal Operation)**
   - Requests flow normally to downstream services
   - Failures are tracked and counted
   - If failures exceed the threshold, the circuit opens

2. **OPEN (Service Isolated)**
   - All requests to the service are blocked with a fast failure response
   - No traffic is sent to the failing service, allowing it to recover
   - After a timeout period, the circuit transitions to half-open

3. **HALF-OPEN (Testing Recovery)**
   - A limited number of test requests are allowed through
   - If these succeed, the circuit closes and normal operation resumes
   - If they fail, the circuit opens again and the timeout resets

### Implementation Details

- **Distributed State**: Circuit state is stored in Redis to ensure consistency across gateway instances
- **Per-Service Configuration**: Each service can have its own failure thresholds and recovery parameters
- **Automatic Recovery**: After a configured timeout, the circuit automatically attempts recovery
- **Metrics & Monitoring**: Comprehensive metrics track circuit state and failure rates
- **Admin Controls**: Administrative endpoints allow manual reset and monitoring

## Configuration

Circuit breakers can be configured globally and per-route:

### Global Configuration

Environment variables:
- `CIRCUIT_BREAKER_ENABLED`: Enable/disable circuit breaker functionality (default: true)
- `CIRCUIT_BREAKER_FAILURE_THRESHOLD`: Default number of failures before opening (default: 5)
- `CIRCUIT_BREAKER_RESET_TIMEOUT`: Default milliseconds before half-open retry (default: 30000)
- `CIRCUIT_BREAKER_HALF_OPEN_REQUESTS`: Default number of successful requests needed to close (default: 3)

### Route-Specific Configuration

In `routeConfig.ts`:

```typescript
{
  path: '/api/v1/service/*',
  service: 'my-service.namespace.svc.cluster.local',
  port: 80,
  circuitBreaker: {
    enabled: true,
    failureThreshold: 3,
    resetTimeout: 60000, // 1 minute
    halfOpenRequests: 2
  }
}
```

To disable the circuit breaker for a specific route:

```typescript
{
  path: '/api/v1/critical-service/*',
  service: 'critical-service.namespace.svc.cluster.local',
  port: 80,
  circuitBreaker: false
}
```

## Response Behavior

When a circuit is open, the API Gateway will:

1. Return a `503 Service Unavailable` status code
2. Include a detailed error response:
   ```json
   {
     "success": false,
     "code": 2004,
     "message": "Service my-service is temporarily unavailable",
     "status": 503,
     "timestamp": "2025-03-30T10:23:45.678Z",
     "retryAfter": 30,
     "context": {
       "service": "my-service.namespace.svc.cluster.local",
       "path": "/api/v1/service/resource"
     }
   }
   ```
3. Set a `Retry-After` header with seconds until retry is recommended
4. Set a `X-Circuit-State` header with the current circuit state

## Monitoring

### Prometheus Metrics

The circuit breaker exposes the following Prometheus metrics:

- `gateway_circuit_state{service="service-name"}`: Gauge representing circuit state (0=closed, 1=half-open, 2=open)
- `gateway_circuit_trips_total{service="service-name"}`: Counter for number of times circuit has tripped open
- `gateway_short_circuited_requests_total{service="service-name",route="/path"}`: Counter for blocked requests
- `gateway_service_failures_total{service="service-name",route="/path"}`: Counter for service failures
- `gateway_service_successes_total{service="service-name",route="/path"}`: Counter for service successes

### Admin Endpoints

- `GET /admin/circuit-breakers`: Get status of all circuit breakers
- `POST /admin/circuit-breakers/{service}/reset`: Manually reset a circuit breaker

These endpoints require admin authentication via an API key.

## Best Practices for Clients

Clients should implement the following best practices when working with circuit-breaker-protected APIs:

1. **Handle 503 Responses**: Be prepared to receive 503 errors when a circuit is open
2. **Respect Retry-After**: Honor the `Retry-After` header before retrying
3. **Implement Fallbacks**: Have fallback behavior when services are unavailable
4. **Use Exponential Backoff**: When retrying, use exponential backoff with jitter
5. **Monitor Circuit Status**: Track the `X-Circuit-State` header for visibility

## Operational Considerations

### When to Reset Manually

Manual circuit reset should be used in these cases:

1. After fixing a service issue but before the circuit's auto-reset timeout
2. When a service is intermittently failing but not enough to trip the circuit
3. During maintenance operations to prevent unnecessary circuit trips

### Log Analysis

Important log events to monitor:

1. `Circuit opened for service X` - Indicates a service health issue
2. `Circuit half-open for service X` - Indicates recovery attempt in progress
3. `Circuit closed for service X` - Indicates successful recovery

## Technical Limitations

Current implementation limitations:

1. Uses polling rather than push notifications for state transitions
2. Timeout for half-open state is managed by client-side setTimeout
3. Redis operations are not fully transactional for some state changes
4. Circuit breaker treats all 5xx errors equally, regardless of type

These limitations will be addressed in future updates to improve performance and reliability.

## Example Client Code

### JavaScript

```javascript
async function callServiceWithCircuitBreakerAwareness(url) {
  try {
    const response = await fetch(url);
    
    // Check circuit state for monitoring
    const circuitState = response.headers.get('X-Circuit-State');
    if (circuitState) {
      console.log(`Service circuit state: ${circuitState}`);
    }
    
    return response;
  } catch (error) {
    if (error.status === 503 && error.headers.get('Retry-After')) {
      const retryAfterSecs = parseInt(error.headers.get('Retry-After'), 10);
      console.log(`Service unavailable. Retry after ${retryAfterSecs} seconds`);
      
      // Implement fallback behavior here
      return fallbackBehavior();
    }
    throw error;
  }
}
```