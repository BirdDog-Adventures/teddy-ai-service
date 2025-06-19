import { RedisFactory, IRedisClient, ICacheManager, IRedisMetrics, IRedisHealthCheck } from '@birddog-adventures/shared-redis';
import { createLogger } from '../utils/logger';
// Removed unused import: import { metrics } from '../utils/metrics';
import config from '../../config';
import * as secretsManager from '../utils/secretsManager';
import EventEmitter from 'events'; // Moved import to top level

const logger = createLogger('sharedRedisService');

/**
 * Shared Redis services for the authentication service
 */
class SharedRedisService {
  private redisClient: IRedisClient | null = null;
  private permissionCache: ICacheManager | null = null;
  private tokenCache: ICacheManager | null = null;
  private healthCheck: IRedisHealthCheck | null = null;
  private redisMetrics: IRedisMetrics | null = null;
  
  /**
   * Create mock instances for testing and dev environments
   * @private
   */
  private createMockInstances(): void {
    // Create an event emitter for the mock Redis client
    // Removed require statement as import is now at top level
    const mockRedisClient = new EventEmitter() as IRedisClient;
    
    // Implement required IRedisClient interface methods (prefix unused args with _)
    mockRedisClient.get = async <T>(_key: string): Promise<T | null> => null;
    mockRedisClient.set = async (_key: string, _value: unknown, _ttlInSeconds?: number): Promise<boolean> => true;
    mockRedisClient.del = async (_key: string): Promise<boolean> => true;
    mockRedisClient.mget = async <T>(keys: string[]): Promise<(T | null)[]> => keys.map(() => null); // keys is used
    mockRedisClient.mset = async (_items: Record<string, unknown>): Promise<boolean> => true;
    mockRedisClient.exists = async (_key: string): Promise<boolean> => false;
    mockRedisClient.incr = async (_key: string, _increment?: number): Promise<number> => 1;
    mockRedisClient.hmset = async (_key: string, _values: Record<string, unknown>, _ttlInSeconds?: number): Promise<boolean> => true;
    mockRedisClient.hgetall = async <T>(_key: string): Promise<T | null> => null;
    mockRedisClient.eval = async <T>(_script: string, _keys: string[], _args: string[]): Promise<T> => null as any;
    mockRedisClient.info = async (): Promise<string> => "redis_version:mock";
    mockRedisClient.getNativeClient = () => null as any;
    mockRedisClient.close = async (): Promise<void> => { /* Mock close */ }; // Added comment for empty async arrow
    
    // Store the mock client
    this.redisClient = mockRedisClient;
    // Create mock Redis metrics (prefix unused args with _ and add comments for empty methods)
    this.redisMetrics = {
      trackOperation: (_operation: string) => () => { /* Mock track */ },
      recordError: (_operation: string, _error: Error) => { /* Mock error */ },
      setConnectionCount: (_count: number) => { /* Mock count */ },
      setPoolUtilization: (_utilization: number) => { /* Mock utilization */ },
      recordMetric: (_name: string, _value: number, _labels?: Record<string, string>) => { /* Mock metric */ },
      registerCustomMetric: (_name: string, _type: any, _help: string, _labelNames?: string[]) => { /* Mock register */ },
      getMetrics: () => ({
        connectionCount: 0,
        connectionErrors: 0,
        operationsTotal: {},
        operationErrors: {},
        latency: { p50: 0, p90: 0, p99: 0 },
        poolUtilization: 0,
        customMetrics: {}
      })
    };
    
    logger.info('Created mock Redis instances for testing/development');
    
    // Create simple mock instances that don't throw errors
    const mockCacheManager: ICacheManager = {
      get: async () => null,
      set: async () => true as any,
      invalidate: async () => true as any,
      invalidatePattern: async () => 0,
      invalidateByTags: async (_tags) => 0, // Prefixed unused tags
      withCache: async (_key, callback, _options) => await callback() // Prefixed unused key and options
    };
    
    // Assign mock instances
    this.permissionCache = mockCacheManager;
    this.tokenCache = mockCacheManager;
    
    // Create mock health check that always returns healthy
    this.healthCheck = {
      checkHealth: async () => 'healthy' as any,
      getDetailedStatus: async () => ({
        isConnected: true,
        host: 'mock-redis-host',
        port: 6379,
        mode: 'standalone',
        operationsTotal: 0
      }),
      registerHealthCheck: (name: string) => {
        logger.info(`Registered health check: ${name} (mock implementation)`);
      }
    };
  }
  
  /**
   * Initialize the shared Redis services
   */
  async initialize(): Promise<boolean> {
    // Skip Redis setup if running tests and not explicitly enabled
    if (process.env['NODE_ENV'] === 'test' && !process.env['ENABLE_REDIS_IN_TESTS']) {
      logger.info('Skipping Redis connection in test environment');
      
      // Create mock instances for tests to avoid null references
      this.createMockInstances();
      return true;
    }
    
    // Skip Redis in development mode if SKIP_REDIS_DEV is set
    if (process.env['NODE_ENV'] === 'development' && process.env['SKIP_REDIS_DEV']) {
      logger.info('Skipping Redis connection in development environment due to SKIP_REDIS_DEV setting');
      
      // Create mock instances for development to avoid null references
      this.createMockInstances();
      return true;
    }

    try {
      // Load Redis credentials
      const username = await secretsManager.getSecret('redis.username');
      const password = await secretsManager.getSecret('redis.password');
      const useTLS = config.redis.ssl || false;

      // Configure Redis options
      const redisOptions: Record<string, any> = {
        host: config.redis.host,
        port: config.redis.port,
        tls: useTLS ? { rejectUnauthorized: false } : undefined,
        username: username || undefined,
        password: password || undefined,
        enableMetrics: true,
        logger: logger
      };

      // In production, require valid certificates
      if (process.env['NODE_ENV'] === 'production' && useTLS) {
        redisOptions['tls'] = {
          rejectUnauthorized: true
        };
      }

      // Create Redis connection pool
      const poolSize = process.env['NODE_ENV'] === 'production' 
        ? (Number(process.env['REDIS_POOL_SIZE']) || 10) 
        : (Number(process.env['REDIS_POOL_SIZE']) || 5);

      logger.info(`Setting up Redis connection pool with ${poolSize} connections`);

      // Create Redis client with connection pool
      this.redisClient = RedisFactory.createClient(redisOptions);
      
      // Create cache managers with appropriate TTLs
      this.permissionCache = RedisFactory.createCacheManager(this.redisClient, {
        namespace: 'permissions',
        ttl: config.redis.ttl.permission || 300
      });
      
      this.tokenCache = RedisFactory.createCacheManager(this.redisClient, {
        namespace: 'tokens',
        ttl: config.redis.ttl.token || 3600
      });
      
      // Create health check
      this.healthCheck = RedisFactory.createHealthCheck(this.redisClient);
      
      // Set up Redis metrics
      this.redisMetrics = RedisFactory.createMetrics('auth_service');
      
      // Test connection using the health check
      logger.info('Testing Redis connection...');
      const healthCheck = this.getHealthCheck();
      if (healthCheck) {
        const healthStatus = await healthCheck.checkHealth();
        if (healthStatus === 'healthy') {
          logger.info('Redis connection successful');
          return true;
        } else {
          logger.error(`Redis health check failed: ${healthStatus}`);
          return false;
        }
      } else {
        // If no health check is available, assume connection is good if client exists
        logger.info('No health check available, assuming Redis connection is good');
        return this.redisClient !== null;
      }
    } catch (error) {
      const err = error as Error;
      logger.error(`Failed to initialize Redis service: ${err.message}`, { error: err.stack });
      
      // In production, we might want to throw to prevent starting without Redis
      if (process.env['NODE_ENV'] === 'production') {
        throw error;
      }
      
      return false;
    }
  }

  /**
   * Get the Redis client
   */
  getRedisClient(): IRedisClient | null {
    return this.redisClient;
  }

  /**
   * Get the permission cache manager
   */
  getPermissionCache(): ICacheManager | null {
    return this.permissionCache;
  }

  /**
   * Get the token cache manager
   */
  getTokenCache(): ICacheManager | null {
    return this.tokenCache;
  }

  /**
   * Get the Redis health check
   */
  getHealthCheck(): IRedisHealthCheck | null {
    return this.healthCheck;
  }

  /**
   * Get Redis metrics
   */
  getRedisMetrics(): IRedisMetrics | null {
    return this.redisMetrics;
  }

  /**
   * Shutdown Redis connections
   */
  async shutdown(): Promise<void> {
    if (this.redisClient) {
      logger.info('Shutting down Redis connections');
      
      // Get the health check to properly shut down its timers
      const healthCheck = this.getHealthCheck();
      if (healthCheck && typeof (healthCheck as any).shutdown === 'function') {
        await (healthCheck as any).shutdown();
      }
      
      // Clear all references
      this.redisClient = null;
      this.permissionCache = null;
      this.tokenCache = null;
      this.healthCheck = null;
      this.redisMetrics = null;
      
      logger.info('Redis connections closed successfully');
    }
  }
}

// Export a singleton instance
export const sharedRedisService = new SharedRedisService();
