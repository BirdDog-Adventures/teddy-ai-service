import { Request, Response } from 'express';
import * as redisService from '../../src/services/redisService';
import { Logger } from '../../src/utils/logger';

// Mock the Logger
jest.mock('../../src/utils/logger', () => ({
  Logger: {
    error: jest.fn(),
    warn: jest.fn(),
    info: jest.fn(),
    debug: jest.fn(),
  },
}));

// Mock Redis service
jest.mock('../../src/services/redisService', () => ({
  getPoolStats: jest.fn(),
  getRedisClient: jest.fn(),
}));

// Import only the metricsEndpoint function to test
const { metricsEndpoint } = jest.requireActual('../../src/utils/metrics');

describe('Metrics Module', () => {
  let mockRequest: Partial<Request>;
  let mockResponse: Partial<Response>;
  
  beforeEach(() => {
    jest.clearAllMocks();
    
    mockRequest = {};
    mockResponse = {
      set: jest.fn(),
      status: jest.fn().mockReturnThis(),
      end: jest.fn(),
      json: jest.fn(),
    };
  });
  
  describe('metricsEndpoint', () => {
    it('should return Prometheus metrics with correct headers', async () => {
      // Create a mock registry with metrics method
      const mockRegistry = {
        contentType: 'text/plain',
        metrics: jest.fn().mockResolvedValue('mock metrics content'),
      };
      
      // Replace the registry in the metrics module
      const originalRegistry = jest.requireActual('../../src/utils/metrics').registry;
      jest.requireActual('../../src/utils/metrics').registry = mockRegistry;
      
      await metricsEndpoint(mockRequest as Request, mockResponse as Response);
      
      // Restore original registry
      jest.requireActual('../../src/utils/metrics').registry = originalRegistry;
      
      expect(mockResponse.set).toHaveBeenCalledWith('Content-Type', 'text/plain');
      expect(mockResponse.end).toHaveBeenCalledWith('mock metrics content');
    });
  });
});