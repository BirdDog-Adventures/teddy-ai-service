# Rate Limiting

## Overview

The BirdDog API Gateway implements a token bucket rate limiting algorithm to control the throughput of API requests. This document explains how the rate limiting system works, how to configure it, and how to monitor it.

## How It Works

### Token Bucket Algorithm

The rate limiting implementation uses a token bucket algorithm:

1. Each client (identified by user ID or IP) has a bucket of tokens for each route
2. Tokens are automatically refilled at a fixed rate (tokens per minute)
3. Each API request consumes one token from the bucket
4. If there are no tokens available, the request is rejected with a 429 status code
5. A burst parameter allows clients to exceed the sustained rate temporarily

### Client Identification

Clients are identified in the following order:

1. Authenticated user ID from JWT token (`https://birddogit.com/user_id`)
2. IP address from `X-Forwarded-For` header
3. Client IP address from request

### Redis Implementation

Rate limiting state is stored in Redis to support:
- Distributed deployments of the API Gateway
- Persistence across gateway restarts
- Efficient atomic operations using Lua scripting

## Configuration

### Global Configuration

Rate limiting can be configured globally in environment variables:

```
RATE_LIMIT_ENABLED=true       # Enable/disable rate limiting globally
RATE_LIMIT_DEFAULT_RPM=60     # Default requests per minute (60 = 1 RPS)
RATE_LIMIT_DEFAULT_BURST=10   # Default burst size
```

### Route-Specific Configuration

Rate limits can be configured on a per-route basis in the `routeConfig.ts` file:

```typescript
{
  path: '/api/v1/events/*',
  service: 'event-service',
  port: 80,
  rateLimit: {
    requestsPerMinute: 300,  // 5 RPS
    burstSize: 50           // Allow bursts up to 50 requests
  }
}
```

## Response Headers

The following headers are included in API responses to help clients manage their rate limit usage:

| Header | Description |
|--------|-------------|
| `X-RateLimit-Limit` | The maximum number of requests allowed in a minute |
| `X-RateLimit-Remaining` | The number of requests remaining in the current window |
| `X-RateLimit-Reset` | The Unix timestamp when the rate limit will reset |

## Rate Limit Exceeded Response

When a client exceeds their rate limit, the API Gateway returns:

- HTTP Status: `429 Too Many Requests`
- Response body:
  ```json
  {
    "success": false,
    "code": 3004,
    "message": "Rate limit exceeded",
    "status": 429,
    "timestamp": "2023-03-01T12:00:00.000Z",
    "context": {
      "path": "/api/v1/events",
      "limit": 300,
      "resetIn": 30
    }
  }
  ```

## Monitoring and Operations

### Logging

Rate limit events are logged at the following levels:

- `WARN`: Rate limit exceeded
- `ERROR`: Rate limiting errors (Redis unavailable, etc.)
- `DEBUG`: Rate limit checks and current usage (when debug logging enabled)

Example log for exceeded rate limit:
```
{"level":"warn","message":"Rate limit exceeded","timestamp":"2023-03-01T12:00:00.000Z","clientId":"user123","clientType":"authenticated","path":"/api/v1/events","limit":300,"remaining":0,"resetIn":"30s"}
```

### Metrics

The following Prometheus metrics are available:

#### Counters
- `gateway_rate_limit_exceeded_total{route="path", clientType="type"}` - Count of rate limit exceeded events
- `gateway_rate_limited_requests_total{route="path", status="status"}` - Total requests subject to rate limiting by status (received, allowed, limited)

#### Gauges
- `gateway_rate_limit_remaining{route="path", clientType="type"}` - Remaining tokens in rate limit bucket

#### Histograms
- `gateway_rate_limit_consumption{route="path"}` - Distribution of token consumption ratio (0.0-1.0)

#### Summaries
- `gateway_rate_limit_reset_seconds{route="path"}` - Time until rate limit reset in seconds

### Monitoring Endpoints

#### Prometheus Metrics
```
GET /metrics
```

Returns all Prometheus metrics in the standard Prometheus exposition format.

#### Rate Limit Statistics
```
GET /admin/rate-limits
Authorization: X-Admin-API-Key: your-admin-key
```

Returns detailed rate limit statistics including:
- Per-route usage statistics
- Number of rate-limited clients
- Average and minimum remaining tokens
- Total number of active rate limit buckets

Example response:
```json
{
  "success": true,
  "timestamp": "2023-03-01T12:00:00.000Z",
  "stats": {
    "api/v1/events": {
      "total": 50,
      "limited": 5,
      "avgRemaining": 42.5,
      "minRemaining": 0,
      "routes": {}
    }
  },
  "totalKeys": 100
}
```

### Debugging

To debug rate limiting issues:

1. Check Redis is available and functioning
2. Verify the client identifier (user ID or IP)
3. Inspect the rate limit headers in responses
4. Check for rate limit exceeded logs

## Client Best Practices

Clients should implement the following best practices:

1. **Respect rate limit headers**: Check `X-RateLimit-Remaining` and adjust request rate accordingly
2. **Implement backoff**: When receiving 429 errors, back off and retry after `X-RateLimit-Reset`
3. **Cache responses**: Reduce API calls by caching responses when appropriate
4. **Batch requests**: Combine multiple operations in a single request when possible

## Security Considerations

- Rate limits help protect against brute force attacks
- User-based rate limiting prevents one user from impacting others
- IP-based fallback prevents unauthenticated abuse
- Different rate limits for different endpoints allow appropriate access patterns

## Operational Recommendations

- Monitor rate limit exceeded events to identify potential API misuse or client bugs
- Adjust rate limits based on actual usage patterns and system capacity
- Consider different limits for different client categories (internal, partner, public)
- Ensure Redis high availability for rate limit enforcement