# Resilience Patterns

This document covers the resilience patterns implemented in the BirdDog API Gateway to improve system stability and reliability.

## Overview

The API Gateway implements multiple resilience patterns to ensure the stability of the entire system:

1. **Circuit Breaker**: Prevents cascading failures by temporarily disabling calls to failing services
2. **Rate Limiting**: Protects services from being overwhelmed by limiting request rates
3. **Connection Pooling**: Efficiently manages connections to backend services and databases
4. **Graceful Degradation**: Provides fallback behavior when services are unavailable
5. **Timeout Management**: Prevents requests from hanging indefinitely

## Circuit Breaker Pattern

### Overview

The circuit breaker pattern prevents cascading failures by temporarily stopping requests to failing services. The implementation follows Martin Fowler's circuit breaker pattern with three states:

1. **CLOSED**: Normal operation - requests flow through to the service
2. **OPEN**: Service failure detected - requests are blocked
3. **HALF-OPEN**: Testing recovery - limited requests allowed through

### Implementation

The circuit breaker is implemented using:

- A state machine backed by Redis for distributed state
- Per-service configuration options
- Automatic recovery with configurable timeouts
- Prometheus metrics for monitoring

### Configuration

Circuit breakers can be configured globally and per-route:

**Global Configuration (Environment Variables)**:
```
CIRCUIT_BREAKER_ENABLED=true
CIRCUIT_BREAKER_FAILURE_THRESHOLD=5
CIRCUIT_BREAKER_RESET_TIMEOUT=30000
CIRCUIT_BREAKER_HALF_OPEN_REQUESTS=3
```

**Route-Specific Configuration**:
```typescript
{
  path: '/api/v1/service/*',
  service: 'my-service',
  circuitBreaker: {
    enabled: true,
    failureThreshold: 3,
    resetTimeout: 60000, // 1 minute
    halfOpenRequests: 2
  }
}
```

### Metrics and Monitoring

The circuit breaker exposes the following Prometheus metrics:

- `gateway_circuit_state{service="service-name"}`: Current state (0=closed, 1=half-open, 2=open)
- `gateway_circuit_trips_total{service="service-name"}`: Counter for circuit trips
- `gateway_short_circuited_requests_total{service="service-name",route="/path"}`: Counter for blocked requests
- `gateway_service_failures_total{service="service-name",route="/path"}`: Counter for service failures
- `gateway_service_successes_total{service="service-name",route="/path"}`: Counter for service successes

### Admin Endpoints

- `GET /admin/circuit-breakers`: Get status of all circuit breakers
- `POST /admin/circuit-breakers/{service}/reset`: Manually reset a circuit breaker

## Redis Connection Pooling

### Overview

The API Gateway uses Redis for multiple critical functions including rate limiting, circuit breaker state management, and caching. To optimize Redis interactions, the gateway implements connection pooling with:

- Multiple concurrent connections to Redis
- Round-robin distribution of operations
- Automatic connection health checks and recovery
- Configurable pool size
- Metrics for monitoring

### Implementation

The Redis connection pool is implemented using:

- A custom connection pool manager
- The ioredis library for robust Redis connections
- Automatic reconnection with exponential backoff
- Prometheus metrics for monitoring

### Configuration

```
# Redis Configuration
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=
REDIS_POOL_SIZE=10
```

### Metrics and Monitoring

The Redis connection pool exposes the following Prometheus metrics:

- `gateway_redis_connections`: Gauge of active Redis connections
- `gateway_redis_operations_total{operation="op",status="status"}`: Counter for Redis operations
- `gateway_redis_operation_duration_seconds{operation="op"}`: Histogram of operation durations

### Admin Endpoints

- `GET /admin/redis`: Get Redis connection pool statistics

### Fallback Behavior

In development mode, the API Gateway is designed to continue functioning even when Redis is unavailable. Features that depend on Redis (circuit breaker, rate limiting) are automatically disabled with a warning log. This allows for easier local development.

## Rate Limiting

### Overview

Rate limiting protects services from being overwhelmed by excessive requests. The API Gateway implements a token bucket algorithm with:

- Per-route configuration
- Client identification (authenticated or by IP)
- Redis-backed distributed state
- Standard rate limit headers

For detailed information on rate limiting, see [rate-limiting.md](./rate-limiting.md).

## Operational Considerations

### Redis Dependency Management

Since multiple critical functions depend on Redis:

1. **High Availability**: For production, consider using Redis Cluster or Redis Sentinel
2. **Monitoring**: Monitor Redis metrics closely, including connection counts and operation latencies
3. **Graceful Degradation**: The gateway continues to function in development mode without Redis
4. **Connection Pool Sizing**: Set the pool size based on the number of gateway instances and expected throughput

### Circuit Breaker Tuning

When tuning circuit breakers:

1. **Failure Threshold**: Set based on service characteristics - lower for critical services, higher for less critical ones
2. **Reset Timeout**: Consider the service's expected recovery time - longer for services with slower recovery
3. **Half-Open Requests**: Set based on confidence in service stability - higher values require more successful requests

### Performance Impact

These resilience patterns add minimal overhead:

- Circuit Breaker: ~1-2ms per request when Redis is available
- Connection Pooling: Reduces latency by ~30-50% compared to creating new connections
- Rate Limiting: ~2-5ms per request when Redis is available

### Recommended Monitoring Dashboards

For effective monitoring, create Grafana dashboards for:

1. **Circuit Breaker Status**: Show state of all circuit breakers, trip rates, and recovery times
2. **Redis Connection Pool**: Show connection counts, operation rates, and latencies
3. **Rate Limiting**: Show rate limit rejections, client request distribution, and rate limit utilization

## Future Enhancements

Planned enhancements to the resilience patterns:

1. **Adaptive Circuit Breakers**: Automatically adjust parameters based on service performance
2. **Active Health Checks**: Proactively check service health instead of waiting for failures
3. **Redis Cluster Support**: Upgrade to Redis Cluster for improved availability
4. **Per-Endpoint Circuit Breaking**: More granular control over specific endpoints