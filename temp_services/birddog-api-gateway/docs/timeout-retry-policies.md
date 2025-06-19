# Timeout & Retry Policies

This document explains the timeout and retry policy implementation in the BirdDog API Gateway, including configuration options, behavior, and best practices.

## Overview

The API Gateway implements configurable timeout and retry policies to handle transient network issues, brief service outages, and to improve the overall resilience of the system. These features allow the gateway to:

- Set appropriate timeouts for different types of services
- Automatically retry idempotent operations when failures occur
- Use exponential backoff with jitter to prevent retry storms
- Configure retry policies on a per-route basis
- Support advanced retry logic for different HTTP methods and status codes

## Timeout Configuration

Each route can specify a timeout value in milliseconds. If the target service does not respond within this time, the request is terminated with a 504 Gateway Timeout response.

### Route-Level Timeout Configuration

```typescript
{
  path: '/api/v1/auth/*',
  service: 'auth-service.namespace.svc.cluster.local',
  port: 80,
  timeout: 5000 // 5 seconds
}
```

### Timeout Best Practices

1. **Set realistic timeouts**: Consider the expected response time of each service
2. **Use shorter timeouts for user-facing APIs**: Prefer responsive UX over long waits
3. **Use longer timeouts for batch operations**: Allow time for processing large requests
4. **Layer timeouts properly**: Client timeouts > Gateway timeouts > Service timeouts

## Retry Configuration

The API Gateway supports sophisticated retry policies that can be configured on a per-route basis.

### Basic Retry Configuration

Enable retries with default settings (3 retries, exponential backoff):

```typescript
{
  path: '/api/v1/service/*',
  service: 'my-service.namespace.svc.cluster.local',
  port: 80,
  retry: true // Use default retry policy
}
```

### Advanced Retry Configuration

Configure detailed retry behavior:

```typescript
{
  path: '/api/v1/events/*',
  service: 'event-service.namespace.svc.cluster.local',
  port: 80,
  retry: {
    attempts: 3,                    // Maximum number of retry attempts
    methods: ['GET', 'PUT'],        // Only retry these HTTP methods
    statusCodes: [502, 503, 504],   // Only retry these status codes
    backoff: {
      initialDelay: 100,            // Initial delay in ms
      maxDelay: 3000,               // Maximum delay cap in ms
      factor: 2,                    // Exponential backoff factor
      jitter: true                  // Add randomness to prevent retry storms
    }
  }
}
```

### Default Retry Policy

If `retry: true` is specified without details, the following default policy is used:

```typescript
{
  attempts: 3,
  statusCodes: [500, 502, 503, 504, 507, 510, 522, 524],
  methods: ['GET', 'HEAD', 'OPTIONS', 'PUT', 'DELETE'],
  backoff: {
    initialDelay: 100,
    maxDelay: 3000,
    factor: 2,
    jitter: true
  }
}
```

### When Retries Occur

Requests are retried when all these conditions are met:
1. The request matches a retry-configured route
2. The HTTP method is in the allowed methods list
3. One of the following occurs:
   - The response status code is in the configured status codes list
   - A network error occurs (connection timeout, connection reset)
   - A timeout error occurs
4. The maximum retry attempts have not been reached

## Exponential Backoff

The retry system uses exponential backoff to avoid overwhelming services that are recovering:

1. **Base formula**: `delay = initialDelay * (factor ^ retryAttempt)`
2. **Maximum cap**: Delay is capped at `maxDelay` to prevent excessive waits
3. **Jitter**: Random variation (±20%) is added to prevent synchronized retries

## Timeout and Retry Interaction

Timeouts and retries work together to improve resilience:

1. If a request times out (reaches its timeout limit), it becomes eligible for retry
2. Each retry attempt uses the same timeout value as the original request
3. The total time a request can take is approximately: `timeout * (1 + retries)`

## Metrics and Monitoring

The following metrics are collected for timeout and retry monitoring:

1. **gateway_request_timeouts_total**: Count of requests that timed out
2. **gateway_retry_attempts_total**: Count of retry attempts made
3. **gateway_retry_success_total**: Count of requests that succeeded after retries
4. **gateway_retry_exhausted_total**: Count of requests that failed after all retries
5. **gateway_retry_delay_seconds**: Histogram of retry delay durations

## Response Behavior

Clients can see information about retries in response headers:

1. **X-Retry-Count**: Number of retries performed (only if retries occurred)
2. **X-Gateway-Timeout-Ms**: The configured timeout in milliseconds

## Best Practices for Clients

Clients should follow these best practices when working with the API Gateway:

1. **Implement client-side timeouts**: Don't rely solely on gateway timeouts
2. **Add jitter to client retries**: If implementing client-side retries, add jitter
3. **Handle 504 responses**: Be prepared for gateway timeout responses
4. **Use idempotent operations**: Ensure operations can be safely retried
5. **Implement circuit breakers**: Add circuit breakers for critical service calls

## Implementation Details

The retry policy is implemented using these components:

1. **HttpClient**: Enhanced Axios-based client with retry capability
2. **RetryPolicy interface**: Type definitions for retry configuration
3. **shouldRetryRequest function**: Logic to determine if a request should be retried
4. **calculateRetryDelay function**: Computes backoff delays with jitter
5. **Routes configuration**: Per-route retry settings

## Interaction with Circuit Breaker

The retry policy interacts with the circuit breaker pattern:

1. Retries occur before a circuit breaker trips
2. If a circuit is OPEN, requests fail immediately (no retries)
3. In HALF-OPEN state, retries are still allowed for test requests
4. Successful retries contribute to circuit breaker recovery metrics

## Configuration Precedence

1. Route-specific retry configuration takes precedence
2. If not specified, global defaults from environment variables are used
3. If no environment variables, hardcoded defaults apply

## Maintenance and Operations

### Monitoring Retry Storms

If too many retries are occurring:

1. Check service health metrics for the targeted service
2. Look for patterns in retry timestamps (retry storms)
3. Consider increasing backoff factor or maxDelay
4. Temporarily disable retries for problematic routes if needed

### Environment Variables

- `DEFAULT_RETRY_ATTEMPTS`: Default number of retry attempts (default: 3)
- `DEFAULT_RETRY_INITIAL_DELAY`: Default initial delay in ms (default: 100)
- `DEFAULT_RETRY_MAX_DELAY`: Default maximum delay in ms (default: 3000)
- `DEFAULT_RETRY_FACTOR`: Default backoff factor (default: 2)

## Future Enhancements

Planned enhancements to the retry system:

1. **Retry budget**: Limit retries based on service degradation metrics
2. **Result-based retries**: Retry based on response body content
3. **Callback hooks**: Add pre/post retry callbacks for custom logic
4. **Retry queues**: Queue retries for high-throughput scenarios
5. **Circuit breaker integration**: Share state between retry policy and circuit breaker

## Example Scenarios

### Fast, Essential Service

```typescript
{
  path: '/api/v1/auth/*',
  service: 'auth-service',
  port: 80,
  timeout: 3000,
  retry: {
    attempts: 2,
    methods: ['GET', 'POST'],
    backoff: {
      initialDelay: 50,
      maxDelay: 500
    }
  }
}
```

### Backend Processing Service

```typescript
{
  path: '/api/v1/reports/*',
  service: 'report-service',
  port: 80,
  timeout: 30000,
  retry: {
    attempts: 5,
    methods: ['GET'],
    backoff: {
      initialDelay: 1000,
      maxDelay: 15000
    }
  }
}
```