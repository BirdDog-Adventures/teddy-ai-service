import { ServiceState, CircuitBreakerConfig } from '../types';
import * as redisService from './redisService';
import { Logger } from '../utils/logger';
import { config } from '../../config';
import { circuitStateGauge } from '../utils/metrics';

/**
 * CircuitBreaker implementation based on the circuit breaker pattern
 * Uses Redis to maintain distributed state across multiple gateway instances
 */
export class CircuitBreaker {
  private service: string;
  private failureThreshold: number;
  private resetTimeout: number;
  private halfOpenRequests: number;

  constructor(config: CircuitBreakerConfig) {
    this.service = config.service;
    this.failureThreshold = config.failureThreshold || 5;
    this.resetTimeout = config.resetTimeout || 30000; // 30 seconds
    this.halfOpenRequests = config.halfOpenRequests || 3;
  }

  /**
   * Get the current state of the circuit
   * @returns Current service state (CLOSED, OPEN, or HALF_OPEN)
   */
  async getState(): Promise<ServiceState> {
    const key = `circuit:${this.service}`;
    const redis = redisService.getRedisClient();
    
    if (!redis) {
      // If Redis is unavailable, default to closed state
      // This prevents Redis failures from blocking all service requests
      return ServiceState.CLOSED;
    }
    
    try {
      const state = await redisService.hgetall(key);

      if (!state || !state.status) {
        // Default to closed if no state exists
        return ServiceState.CLOSED;
      }

      return state.status as ServiceState;
    } catch (error) {
      Logger.error('Error getting circuit state from Redis', { 
        service: this.service,
        error: (error as Error).message 
      });
      // Fail open - default to closed if Redis fails
      return ServiceState.CLOSED;
    }
  }

  /**
   * Record a successful request to the service
   * This may transition the circuit from HALF_OPEN to CLOSED
   */
  async recordSuccess(): Promise<void> {
    const key = `circuit:${this.service}`;
    const redis = redisService.getRedisClient();
    
    if (!redis) {
      return;
    }
    
    try {
      const state = await redisService.hgetall(key);

      if (!state || state.status === ServiceState.CLOSED) {
        // Already closed, nothing to do
        return;
      }

      if (state.status === ServiceState.HALF_OPEN) {
        const successCount = parseInt(state.successCount || '0', 10) + 1;

        if (successCount >= this.halfOpenRequests) {
          // Close the circuit after enough successful requests
          await redisService.hmset(key, {
            status: ServiceState.CLOSED,
            failureCount: '0',
            successCount: '0',
            lastUpdated: Date.now().toString()
          });

          // Update metrics
          circuitStateGauge.set({ service: this.service }, 0);

          Logger.info(`Circuit closed for service ${this.service}`, {
            service: this.service,
            previousSuccessCount: successCount - 1
          });
        } else {
          // Update success count
          await redisService.hmset(key, {
            successCount: successCount.toString(),
            lastUpdated: Date.now().toString()
          });
        }
      }
    } catch (error) {
      Logger.error('Error recording success in circuit breaker', { 
        service: this.service,
        error: (error as Error).message 
      });
    }
  }

  /**
   * Record a failed request to the service
   * This may transition the circuit from CLOSED to OPEN
   */
  async recordFailure(): Promise<void> {
    const key = `circuit:${this.service}`;
    const redis = redisService.getRedisClient();
    
    if (!redis) {
      return;
    }
    
    try {
      const state = await redisService.hgetall(key);

      if (!state || !state.status) {
        // Initialize with first failure
        await redisService.hmset(key, {
          status: ServiceState.CLOSED,
          failureCount: '1',
          successCount: '0',
          lastUpdated: Date.now().toString()
        });
        return;
      }

      if (state.status === ServiceState.OPEN) {
        // Already open, just update timestamp
        await redisService.hmset(key, {
          lastUpdated: Date.now().toString()
        });
        return;
      }

      const failureCount = parseInt(state.failureCount || '0', 10) + 1;

      if (state.status === ServiceState.CLOSED && failureCount >= this.failureThreshold) {
        // Open the circuit
        await redisService.hmset(key, {
          status: ServiceState.OPEN,
          failureCount: failureCount.toString(),
          lastUpdated: Date.now().toString()
        });

        // Update metrics
        circuitStateGauge.set({ service: this.service }, 2);

        // Schedule automatic transition to half-open
        this.scheduleHalfOpen(key);

        Logger.warn(`Circuit opened for service ${this.service}`, {
          service: this.service,
          failureCount,
          failureThreshold: this.failureThreshold,
          resetTimeout: this.resetTimeout
        });
      } else if (state.status === ServiceState.CLOSED) {
        // Update failure count
        await redisService.hmset(key, {
          failureCount: failureCount.toString(),
          lastUpdated: Date.now().toString()
        });
      } else if (state.status === ServiceState.HALF_OPEN) {
        // If a failure happens in half-open state, go back to open
        await redisService.hmset(key, {
          status: ServiceState.OPEN,
          failureCount: '1',
          successCount: '0',
          lastUpdated: Date.now().toString()
        });

        // Schedule automatic transition to half-open
        this.scheduleHalfOpen(key);

        Logger.warn(`Circuit re-opened after failure in half-open state for service ${this.service}`, {
          service: this.service
        });
      }
    } catch (error) {
      Logger.error('Error recording failure in circuit breaker', { 
        service: this.service,
        error: (error as Error).message 
      });
    }
  }

  /**
   * Reset the circuit to the closed state
   * Usually used for manual override or testing
   */
  async reset(): Promise<void> {
    const key = `circuit:${this.service}`;
    const redis = redisService.getRedisClient();
    
    if (!redis) {
      return;
    }
    
    try {
      await redisService.hmset(key, {
        status: ServiceState.CLOSED,
        failureCount: '0',
        successCount: '0',
        lastUpdated: Date.now().toString()
      });

      // Update metrics
      circuitStateGauge.set({ service: this.service }, 0);

      Logger.info(`Circuit manually reset for service ${this.service}`, {
        service: this.service
      });
    } catch (error) {
      Logger.error('Error resetting circuit breaker', { 
        service: this.service,
        error: (error as Error).message 
      });
    }
  }

  /**
   * Force transition to half-open state
   * @param key Redis key for the circuit state
   */
  private async scheduleHalfOpen(key: string): Promise<void> {
    const redis = redisService.getRedisClient();
    
    if (!redis) {
      return;
    }
    
    // We're using setTimeout for local scheduling
    // For production systems, consider using a more reliable distributed
    // scheduling mechanism like Redis pub/sub with expiry notification
    setTimeout(async () => {
      try {
        const currentState = await redisService.hgetall(key);
        if (currentState && currentState.status === ServiceState.OPEN) {
          const lastUpdated = parseInt(currentState.lastUpdated || '0', 10);
          const now = Date.now();
          
          // Only transition if enough time has passed since last update
          if (now - lastUpdated >= this.resetTimeout) {
            await redisService.hmset(key, {
              status: ServiceState.HALF_OPEN,
              successCount: '0',
              lastUpdated: now.toString()
            });

            // Update metrics
            circuitStateGauge.set({ service: this.service }, 1);

            Logger.info(`Circuit half-open for service ${this.service}`, {
              service: this.service,
              timeInOpenState: now - lastUpdated
            });
          }
        }
      } catch (error) {
        Logger.error('Error transitioning circuit to half-open state', { 
          service: this.service,
          error: (error as Error).message 
        });
      }
    }, this.resetTimeout);
  }

  /**
   * Get detailed statistics about the circuit
   * Useful for monitoring and debugging
   */
  async getStats(): Promise<Record<string, any>> {
    const key = `circuit:${this.service}`;
    const redis = redisService.getRedisClient();
    
    if (!redis) {
      return {
        service: this.service,
        status: ServiceState.CLOSED,
        available: false,
        message: 'Redis unavailable - defaulting to CLOSED state'
      };
    }
    
    try {
      const state = await redisService.hgetall(key);

      if (!state || !state.status) {
        return {
          service: this.service,
          status: ServiceState.CLOSED,
          failureCount: 0,
          successCount: 0,
          lastUpdated: null,
          config: {
            failureThreshold: this.failureThreshold,
            resetTimeout: this.resetTimeout,
            halfOpenRequests: this.halfOpenRequests
          }
        };
      }

      const lastUpdated = parseInt(state.lastUpdated || '0', 10);
      
      return {
        service: this.service,
        status: state.status,
        failureCount: parseInt(state.failureCount || '0', 10),
        successCount: parseInt(state.successCount || '0', 10),
        lastUpdated: new Date(lastUpdated).toISOString(),
        timeInCurrentState: Date.now() - lastUpdated,
        config: {
          failureThreshold: this.failureThreshold,
          resetTimeout: this.resetTimeout,
          halfOpenRequests: this.halfOpenRequests
        }
      };
    } catch (error) {
      Logger.error('Error getting circuit breaker stats', { 
        service: this.service,
        error: (error as Error).message 
      });
      
      return {
        service: this.service,
        status: 'UNKNOWN',
        error: (error as Error).message
      };
    }
  }
}

// Circuit breaker instance cache 
const circuitBreakers = new Map<string, CircuitBreaker>();

/**
 * Get a circuit breaker instance for a service
 */
export function getCircuitBreaker(serviceName: string): CircuitBreaker {
  if (!circuitBreakers.has(serviceName)) {
    // Create instance with default config
    const breaker = new CircuitBreaker({
      service: serviceName,
      failureThreshold: config.circuitBreaker?.defaultFailureThreshold || 5,
      resetTimeout: config.circuitBreaker?.defaultResetTimeout || 30000,
      halfOpenRequests: config.circuitBreaker?.defaultHalfOpenRequests || 3
    });
    
    circuitBreakers.set(serviceName, breaker);
    return breaker;
  }
  
  return circuitBreakers.get(serviceName)!;
}

/**
 * Get stats for all circuit breakers
 */
export async function getAllCircuitBreakersStats(): Promise<Record<string, any>[]> {
  const stats: Record<string, any>[] = [];
  
  for (const breaker of circuitBreakers.values()) {
    stats.push(await breaker.getStats());
  }
  
  return stats;
}