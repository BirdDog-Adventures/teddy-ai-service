import { CircuitBreaker, getCircuitBreaker } from '../../src/services/circuitBreakerService';
import { ServiceState } from '../../src/types';
import * as redisService from '../../src/services/redisService';

// Mock Redis service
jest.mock('../../src/services/redisService', () => ({
  getRedisClient: jest.fn().mockReturnValue({}), // Mock a valid Redis client
  hgetall: jest.fn(),
  hmset: jest.fn().mockResolvedValue(true),
}));

// Mock metrics
jest.mock('../../src/utils/metrics', () => ({
  circuitStateGauge: { set: jest.fn() },
}));

// Mock timers
jest.useFakeTimers();

describe('Circuit Breaker Service', () => {
  let circuitBreaker: CircuitBreaker;
  
  beforeEach(() => {
    circuitBreaker = new CircuitBreaker({
      service: 'test-service',
      failureThreshold: 3,
      resetTimeout: 30000,
      halfOpenRequests: 2,
    });
    
    jest.spyOn(global, 'setTimeout');
  });
  
  afterEach(() => {
    jest.clearAllMocks();
  });
  
  describe('getState', () => {
    it('should return CLOSED as default state', async () => {
      (redisService.hgetall as jest.Mock).mockResolvedValue(null);
      
      const state = await circuitBreaker.getState();
      
      expect(state).toBe(ServiceState.CLOSED);
      expect(redisService.hgetall).toHaveBeenCalledWith('circuit:test-service');
    });
    
    it('should return the stored state if available', async () => {
      (redisService.hgetall as jest.Mock).mockResolvedValue({
        status: ServiceState.OPEN,
        failureCount: '3',
        lastUpdated: Date.now().toString(),
      });
      
      const state = await circuitBreaker.getState();
      
      expect(state).toBe(ServiceState.OPEN);
    });
    
    it('should return CLOSED on Redis failure', async () => {
      (redisService.hgetall as jest.Mock).mockRejectedValue(new Error('Redis error'));
      
      const state = await circuitBreaker.getState();
      
      expect(state).toBe(ServiceState.CLOSED);
    });
  });
  
  describe('recordSuccess', () => {
    it('should do nothing if state is CLOSED', async () => {
      (redisService.hgetall as jest.Mock).mockResolvedValue({
        status: ServiceState.CLOSED,
      });
      
      await circuitBreaker.recordSuccess();
      
      expect(redisService.hmset).not.toHaveBeenCalled();
    });
    
    it('should increment success count in HALF_OPEN state', async () => {
      (redisService.hgetall as jest.Mock).mockResolvedValue({
        status: ServiceState.HALF_OPEN,
        successCount: '0',
      });
      
      await circuitBreaker.recordSuccess();
      
      expect(redisService.hmset).toHaveBeenCalledWith('circuit:test-service', {
        successCount: '1',
        lastUpdated: expect.any(String),
      });
    });
    
    it('should close circuit after enough successes in HALF_OPEN state', async () => {
      (redisService.hgetall as jest.Mock).mockResolvedValue({
        status: ServiceState.HALF_OPEN,
        successCount: '1', // One more success needed to reach halfOpenRequests
      });
      
      await circuitBreaker.recordSuccess();
      
      expect(redisService.hmset).toHaveBeenCalledWith('circuit:test-service', {
        status: ServiceState.CLOSED,
        failureCount: '0',
        successCount: '0',
        lastUpdated: expect.any(String),
      });
    });
  });
  
  describe('recordFailure', () => {
    it('should initialize state on first failure', async () => {
      (redisService.hgetall as jest.Mock).mockResolvedValue(null);
      
      await circuitBreaker.recordFailure();
      
      expect(redisService.hmset).toHaveBeenCalledWith('circuit:test-service', {
        status: ServiceState.CLOSED,
        failureCount: '1',
        successCount: '0',
        lastUpdated: expect.any(String),
      });
    });
    
    it('should increment failure count in CLOSED state', async () => {
      (redisService.hgetall as jest.Mock).mockResolvedValue({
        status: ServiceState.CLOSED,
        failureCount: '1',
      });
      
      await circuitBreaker.recordFailure();
      
      expect(redisService.hmset).toHaveBeenCalledWith('circuit:test-service', {
        failureCount: '2',
        lastUpdated: expect.any(String),
      });
    });
    
    it('should open circuit when failures reach threshold', async () => {
      (redisService.hgetall as jest.Mock).mockResolvedValue({
        status: ServiceState.CLOSED,
        failureCount: '2', // One more to reach threshold of 3
      });
      
      await circuitBreaker.recordFailure();
      
      expect(redisService.hmset).toHaveBeenCalledWith('circuit:test-service', {
        status: ServiceState.OPEN,
        failureCount: '3',
        lastUpdated: expect.any(String),
      });
      expect(setTimeout).toHaveBeenCalledWith(expect.any(Function), 30000);
    });
    
    it('should reopen circuit on failure in HALF_OPEN state', async () => {
      (redisService.hgetall as jest.Mock).mockResolvedValue({
        status: ServiceState.HALF_OPEN,
        successCount: '1',
      });
      
      await circuitBreaker.recordFailure();
      
      expect(redisService.hmset).toHaveBeenCalledWith('circuit:test-service', {
        status: ServiceState.OPEN,
        failureCount: '1',
        successCount: '0',
        lastUpdated: expect.any(String),
      });
    });
    
    it('should just update timestamp if already OPEN', async () => {
      (redisService.hgetall as jest.Mock).mockResolvedValue({
        status: ServiceState.OPEN,
        failureCount: '3',
      });
      
      await circuitBreaker.recordFailure();
      
      expect(redisService.hmset).toHaveBeenCalledWith('circuit:test-service', {
        lastUpdated: expect.any(String),
      });
    });
  });
  
  describe('reset', () => {
    it('should reset the circuit to CLOSED state', async () => {
      await circuitBreaker.reset();
      
      expect(redisService.hmset).toHaveBeenCalledWith('circuit:test-service', {
        status: ServiceState.CLOSED,
        failureCount: '0',
        successCount: '0',
        lastUpdated: expect.any(String),
      });
    });
  });
  
  describe('getCircuitBreaker', () => {
    it('should return the same instance for the same service', () => {
      const breaker1 = getCircuitBreaker('service-x');
      const breaker2 = getCircuitBreaker('service-x');
      
      expect(breaker1).toBe(breaker2);
    });
    
    it('should return different instances for different services', () => {
      const breaker1 = getCircuitBreaker('service-x');
      const breaker2 = getCircuitBreaker('service-y');
      
      expect(breaker1).not.toBe(breaker2);
    });
  });
});