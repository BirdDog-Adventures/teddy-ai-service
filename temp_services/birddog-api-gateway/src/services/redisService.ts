import {
  RedisFactory,
  IRedisClient,
  IRedisHealthCheck,
  IRedisMetrics,
  RedisOptions, // Corrected type name
} from '@birddog-adventures/shared-redis';
import { config } from '../../config'; // Assuming config includes necessary redis details
import { Logger } from '../utils/logger';
// Assuming secrets are handled via config or a separate utility needs to be added/used
// import * as secretsManager from '../utils/secretsManager'; // Placeholder if needed

let redisClient: IRedisClient | null = null;
let healthCheck: IRedisHealthCheck | null = null;
let redisMetrics: IRedisMetrics | null = null; // Keep track of metrics instance

/**
 * Initialize the shared Redis service for the API Gateway
 */
export async function initialize(): Promise<boolean> {
  // Prevent re-initialization
  if (redisClient) {
    Logger.info('Redis service already initialized.');
    return true;
  }

  // Skip Redis setup if running tests and not explicitly enabled
  if (process.env['NODE_ENV'] === 'test' && !process.env['ENABLE_REDIS_IN_TESTS']) {
    Logger.info('Skipping Redis connection in test environment');
    // Optionally create mock instances if needed for tests not mocking at a higher level
    return true;
  }

  // Skip Redis in development mode if SKIP_REDIS_DEV is set
  if (process.env['NODE_ENV'] === 'development' && process.env['SKIP_REDIS_DEV']) {
    Logger.info('Skipping Redis connection in development environment due to SKIP_REDIS_DEV setting');
    // Optionally create mock instances if needed
    return true;
  }

  try {
    // TODO: Implement proper secret fetching if not handled by config
    // const username = await secretsManager.getSecret('redis.username');
    // const password = await secretsManager.getSecret('redis.password');
    // TODO: Implement proper secret fetching if not handled by config
    // const username = await secretsManager.getSecret('redis.username');
    // const password = await secretsManager.getSecret('redis.password');
    const username = config.redis.username || undefined; // Assuming config holds these for now, despite potential type warnings
    const password = config.redis.password || undefined;
    const useTLS = config.redis.tls || false; // Changed from ssl to tls

    // Configure Redis options
    const redisOptions: RedisOptions = { // Corrected type name
      host: config.redis.host,
      port: config.redis.port,
      tls: useTLS ? { rejectUnauthorized: false } : undefined, // Allow self-signed in dev/staging
      username: username,
      password: password,
      enableMetrics: true, // Enable internal metrics collection
      logger: Logger, // Pass the application logger
      connectionName: 'api-gateway-redis', // Optional: Name for connection identification
      retryStrategy: (times: number) => {
         if (times > 5) { // More robust retry limit
           Logger.warn('Redis connection retry limit reached, giving up');
           return null; // Stop retrying
         }
         // Exponential backoff with jitter
         const delay = Math.min(Math.pow(2, times) * 1000 + Math.random() * 500, 30000);
         Logger.debug(`Redis connection retry attempt ${times}, delaying for ${delay}ms`);
         return delay;
      },
      connectTimeout: 10000, // Increased timeout
      // Pool size is managed internally by the shared library if pooling is enabled there
      // poolSize: config.redis.poolSize || 10, // Not directly configured here anymore
    };

    // In production, require valid certificates if using TLS
    if (process.env['NODE_ENV'] === 'production' && useTLS) {
      redisOptions.tls = {
        rejectUnauthorized: true, // Enforce valid certs in prod
      };
    }

    Logger.info(`Initializing Redis connection to ${config.redis.host}:${config.redis.port}`);

    // Create Redis client using the factory
    redisClient = RedisFactory.createClient(redisOptions);

    // Create health check
    healthCheck = RedisFactory.createHealthCheck(redisClient);

    // Set up Redis metrics (registers metrics automatically)
    redisMetrics = RedisFactory.createMetrics('api_gateway'); // Use a specific service name

    // Test connection using the health check
    Logger.info('Testing Redis connection...');
    if (healthCheck) {
      const healthStatus = await healthCheck.checkHealth();
      if (healthStatus === 'healthy') {
        Logger.info('Redis connection successful and health check passed.');
        // Register the health check (optional, depends on health check framework)
        // healthCheck.registerHealthCheck('redis');
        return true;
      } else {
        Logger.error(`Redis health check failed: ${healthStatus}. Initialization failed.`);
        // Clean up partially initialized resources
        await closeRedisConnection();
        return false;
      }
    } else {
      // Should not happen if factory methods work correctly
      Logger.error('Failed to create Redis health check instance. Initialization failed.');
      await closeRedisConnection();
      return false;
    }
  } catch (error) {
    const err = error as Error;
    Logger.error(`Failed to initialize Redis service: ${err.message}`, { error: err.stack });
    await closeRedisConnection(); // Ensure cleanup on error

    // In production, rethrow to prevent starting without Redis if critical
    if (process.env['NODE_ENV'] === 'production') {
       throw error;
    }

    return false;
  }
}

/**
 * Get the initialized Redis client instance.
 * Throws an error if the client is not initialized.
 */
export function getRedisClient(): IRedisClient {
  if (!redisClient) {
    // Log error and throw, as using an uninitialized client is problematic
    Logger.error('Redis client accessed before initialization.');
    throw new Error('Redis client is not initialized. Call initialize() first.');
  }
  return redisClient;
}

/**
 * Get the Redis health check instance.
 */
export function getHealthCheck(): IRedisHealthCheck | null {
    return healthCheck;
}

/**
 * Get the Redis metrics instance.
 */
export function getMetrics(): IRedisMetrics | null {
    return redisMetrics;
}


/**
 * Close the Redis connection.
 */
export async function closeRedisConnection(): Promise<void> {
  if (redisClient) {
    Logger.info('Shutting down Redis connection...');
    try {
      await redisClient.close();
      Logger.info('Redis connection closed successfully.');
    } catch (error) {
      Logger.error('Error closing Redis connection', { error: (error as Error).message });
    } finally {
      // Clear references regardless of close success/failure
      redisClient = null;
      healthCheck = null;
      redisMetrics = null;
    }
  } else {
    Logger.info('Redis connection already closed or never initialized.');
  }
}

// === Wrapper functions using the shared IRedisClient ===

/**
 * Set a value in Redis with expiration (in seconds).
 */
export async function setWithExpiry(
  key: string,
  value: string,
  expirySeconds: number
): Promise<boolean> {
  const client = getRedisClient(); // Throws if not initialized
  try {
    // The shared client's 'set' method handles metrics internally
    // Adjusted based on TS error: passing expiry directly as third argument
    return await client.set(key, value, expirySeconds);
  } catch (error) {
    // Error logging is often handled within the shared client/logger,
    // but specific context can be logged here if needed.
    Logger.error(`Redis setWithExpiry operation failed for key: ${key}`, { error: (error as Error).message });
    return false; // Indicate failure
  }
}

/**
 * Get a value from Redis.
 */
export async function get(key: string): Promise<string | null> {
  const client = getRedisClient();
  try {
    // Use the generic version for type safety if needed, otherwise string is fine
    return await client.get<string>(key);
  } catch (error) {
    Logger.error(`Redis get operation failed for key: ${key}`, { error: (error as Error).message });
    return null;
  }
}

/**
 * Delete a key from Redis. Returns true if the key was deleted, false otherwise.
 */
export async function del(key: string): Promise<boolean> {
  const client = getRedisClient();
  try {
    return await client.del(key);
  } catch (error) {
    Logger.error(`Redis del operation failed for key: ${key}`, { error: (error as Error).message });
    return false;
  }
}

/**
 * Set hash fields in Redis. Optionally set an expiration time (in seconds).
 */
export async function hmset(
  key: string,
  data: Record<string, unknown>, // Allow various types for hash values
  expirySeconds?: number
): Promise<boolean> {
  const client = getRedisClient();
  try {
    return await client.hmset(key, data, expirySeconds);
  } catch (error) {
    Logger.error(`Redis hmset operation failed for key: ${key}`, { error: (error as Error).message });
    return false;
  }
}

/**
 * Get all hash fields from Redis. Returns null if the key doesn't exist or an error occurs.
 */
export async function hgetall(key: string): Promise<Record<string, string> | null> {
  const client = getRedisClient();
  try {
    // The shared client might return a generic object type
    const result = await client.hgetall<Record<string, string>>(key);
    // Check if the result is empty (key doesn't exist)
    return result && Object.keys(result).length > 0 ? result : null;
  } catch (error) {
    Logger.error(`Redis hgetall operation failed for key: ${key}`, { error: (error as Error).message });
    return null;
  }
}

/**
 * Execute a Lua script in Redis.
 * Note: Ensure the script, keys, and args match the expected format for IRedisClient.eval.
 */
export async function evalScript<T = any>(
  script: string,
  keys: string[],
  args: string[]
): Promise<T | null> {
  const client = getRedisClient();
  try {
    // The shared client's eval might have a slightly different signature
    // Adjust based on the actual IRedisClient interface definition
    return await client.eval<T>(script, keys, args);
  } catch (error) {
    Logger.error('Redis eval operation failed', { error: (error as Error).message, keys });
    return null;
  }
}

/**
 * Get multiple values from Redis. Returns an array with null for keys not found or errors.
 */
export async function mget(...keys: string[]): Promise<(string | null)[]> {
  const client = getRedisClient();
  try {
    // Use the generic version for type safety if needed
    return await client.mget<string>(keys);
  } catch (error) {
    Logger.error('Redis mget operation failed', { error: (error as Error).message, keys });
    // Return null for all keys on error to indicate failure
    return keys.map(() => null);
  }
}

/**
 * Set multiple key-value pairs in Redis.
 */
export async function mset(data: Record<string, unknown>): Promise<boolean> {
  const client = getRedisClient();
  try {
    return await client.mset(data);
  } catch (error) {
    Logger.error('Redis mset operation failed', { error: (error as Error).message, keys: Object.keys(data) });
    return false;
  }
}

/**
 * Get Redis server information.
 */
export async function getInfo(): Promise<string | null> {
  const client = getRedisClient();
  try {
    return await client.info();
  } catch (error) {
    Logger.error('Redis info operation failed', { error: (error as Error).message });
    return null;
  }
}

/**
 * Increment a counter in Redis. Returns the value after incrementing or null on error.
 */
export async function incr(key: string): Promise<number | null> {
  const client = getRedisClient();
  try {
    return await client.incr(key);
  } catch (error) {
    Logger.error(`Redis incr operation failed for key: ${key}`, { error: (error as Error).message });
    return null;
  }
}

/**
 * Check if a key exists in Redis.
 */
export async function exists(key: string): Promise<boolean> {
    const client = getRedisClient();
    try {
        return await client.exists(key);
    } catch (error) {
        Logger.error(`Redis exists operation failed for key: ${key}`, { error: (error as Error).message });
        return false;
    }
}

/**
 * Get Redis pool/client statistics (basic info).
 * Note: Detailed stats are now handled by the IRedisMetrics instance.
 */
export async function getPoolStats(): Promise<Record<string, any>> {
  const client = redisClient; // Check the current state, don't throw if called before init for stats
  const basicStats: Record<string, any> = {
    host: config.redis.host,
    port: config.redis.port,
    connectionName: 'api-gateway-redis',
    initialized: !!client,
    healthStatus: 'unknown',
  };

  if (healthCheck) {
    try {
        // Use getDetailedStatus for more info if available
        if (typeof healthCheck.getDetailedStatus === 'function') {
            const detailedStatus = await healthCheck.getDetailedStatus();
            basicStats.healthStatus = detailedStatus.isConnected ? 'healthy' : 'unhealthy';
            basicStats.redisInfo = detailedStatus; // Include detailed status
        } else {
            basicStats.healthStatus = await healthCheck.checkHealth();
        }
    } catch (error) {
        basicStats.healthStatus = 'error';
        Logger.warn('Failed to get Redis health status for stats', { error: (error as Error).message });
    }
  }

  // Metrics can be retrieved separately using getMetrics() if needed
  // For example: const metricsSnapshot = redisMetrics?.getMetrics();

  return basicStats;
}
