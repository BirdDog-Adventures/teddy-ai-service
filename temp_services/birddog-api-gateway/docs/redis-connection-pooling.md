# Redis Connection Pooling

## Overview

The BirdDog API Gateway implements Redis connection pooling to efficiently manage connections to Redis across multiple gateway features including rate limiting, circuit breaker, and caching. This document explains the implementation, configuration options, and monitoring capabilities.

## Implementation Details

The Redis connection pool maintains a set of persistent connections to the Redis server and distributes operations across these connections using a simple round-robin strategy. This approach provides several benefits:

- **Improved Performance**: Reuses existing connections rather than creating new ones for each operation
- **Better Resource Utilization**: Shares connections across different gateway features
- **Increased Resilience**: Automatically replaces failed connections
- **Efficient Load Distribution**: Spreads operations across multiple connections

## Configuration

The Redis connection pool can be configured using the following environment variables:

| Variable | Description | Default |
|----------|-------------|---------|
| `REDIS_HOST` | Redis server hostname | `localhost` |
| `REDIS_PORT` | Redis server port | `6379` |
| `REDIS_PASSWORD` | Redis server password | `undefined` |
| `REDIS_POOL_SIZE` | Number of connections in the pool | `10` |

These settings can also be found in the `config/index.ts` file:

```typescript
redis: {
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT || '6379', 10),
  password: process.env.REDIS_PASSWORD,
  poolSize: parseInt(process.env.REDIS_POOL_SIZE || '10', 10)
}
```

## Connection Management

The Redis connection pool handles several key aspects of connection management:

### 1. Connection Creation
When initialized, the pool creates the specified number of connections to Redis:

```typescript
for (let i = 0; i < this.poolSize; i++) {
  const client = new Redis(this.connectionOptions);
  // Add event listeners
  client.on('error', (err) => {
    // Error handling and connection replacement
  });
  client.on('connect', () => {
    // Connection established
  });
  this.pool.push(client);
}
```

### 2. Connection Distribution
When an operation needs to be performed, the pool supplies a connection using a round-robin approach:

```typescript
public getConnection(): Redis | null {
  if (!this.initialized || this.pool.length === 0) {
    return null;
  }
  
  // Simple round-robin selection
  const connection = this.pool.shift();
  if (connection) {
    this.pool.push(connection);
    return connection;
  }
  
  return null;
}
```

### 3. Error Handling
The pool automatically detects and replaces failed connections:

```typescript
client.on('error', (err) => {
  Logger.error(`Redis connection ${i} error`, { error: err.message });
  
  // Update metrics
  redisConnectionsGauge.dec();
  
  // Replace bad connections
  this.replaceConnection(index);
});
```

### 4. Graceful Shutdown
The pool properly closes all connections during service shutdown:

```typescript
public async closeAll(): Promise<void> {
  const closePromises = this.pool.map(client => client.quit());
  await Promise.all(closePromises);
  this.pool = [];
  this.initialized = false;
  
  // Update metrics
  redisConnectionsGauge.set(0);
  
  Logger.info('All Redis connections closed');
}
```

## Metrics and Monitoring

The Redis connection pool exposes several Prometheus metrics to help monitor its health and performance:

| Metric | Type | Description |
|--------|------|-------------|
| `gateway_redis_connections` | Gauge | Number of active Redis connections |
| `gateway_redis_operations_total` | Counter | Total number of Redis operations by type and status |
| `gateway_redis_operation_duration_seconds` | Histogram | Duration of Redis operations in seconds |

These metrics can be accessed through the standard `/metrics` endpoint.

### Redis Admin Endpoint

A dedicated admin endpoint is available for monitoring the Redis connection pool:

```
GET /admin/redis
```

This endpoint requires admin authentication and returns detailed information about the Redis connection pool, including:

- Pool size and configuration
- Connection status
- Redis server information (from INFO command)
- Operation statistics

Example response:

```json
{
  "success": true,
  "timestamp": "2025-03-30T12:34:56.789Z",
  "redis": {
    "poolSize": 10,
    "host": "localhost",
    "port": 6379,
    "isConnected": true,
    "operationsTotal": 1234,
    "redisInfo": "# Server\r\nredis_version:6.2.6\r\nredis_git_sha1:00000000\r\nredis_git_dirty:0\r\nredis_build_id:c6f3693d9334f0e9\r\nredis_mode:standalone\r\nos:Linux 5.4.0-1077-aws x86_64\r\n..."
  }
}
```

## Best Practices

1. **Pool Sizing**: The recommended pool size is 5-10 connections per gateway instance. For high-throughput environments, consider increasing the pool size.

2. **Monitoring**: Regularly monitor the `gateway_redis_operations_total` and `gateway_redis_operation_duration_seconds` metrics to identify potential performance issues.

3. **Error Handling**: The pool automatically handles connection errors, but application code should still handle Redis operation failures gracefully.

4. **Resource Management**: Remember that each connection consumes resources on both the gateway and Redis server. Size the pool appropriately for your environment.

## Implementation Notes

The implementation uses the `ioredis` library with these settings for optimal performance:

- **Connection Timeout**: 10 seconds
- **Keep-Alive**: Enabled with 10-second interval
- **Auto-Pipelining**: Enabled for better performance
- **Auto-Resubscribe**: Enabled for reliability
- **Retry Strategy**: Exponential backoff with maximum delay of 2 seconds

## Redis Server Recommendations

For optimal performance with this connection pool, configure your Redis server with:

1. **Max Clients**: At least 3x the total number of connections across all gateway instances
2. **Timeout**: At least 30 seconds to prevent premature connection termination
3. **tcp-keepalive**: Set to 60 seconds to detect dead connections

## Troubleshooting

Common issues and solutions:

1. **Frequent Reconnections**
   - Check network stability between gateway and Redis
   - Verify Redis server has sufficient resources
   - Confirm max_clients setting isn't being exceeded

2. **Slow Operations**
   - Check Redis server load
   - Verify Redis server memory usage
   - Consider enabling Redis persistence in a different thread/process

3. **Connection Pool Depletion**
   - Increase pool size
   - Check for operations that don't properly release connections
   - Monitor operation duration to identify slow commands