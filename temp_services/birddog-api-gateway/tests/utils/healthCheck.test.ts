import request from 'supertest';
import express from 'express';
import { healthCheck } from '../../src/utils/healthCheck';

// Mock the required modules
jest.mock('../../src/routes/routeConfig', () => ({
  routes: []
}));

jest.mock('../../src/utils/logger', () => ({
  Logger: {
    info: jest.fn(),
    error: jest.fn(),
    warn: jest.fn(),
    debug: jest.fn()
  }
}));

describe('Health Check Utility', () => {
  let app: express.Application;

  beforeEach(() => {
    app = express();
    app.get('/health', healthCheck);
    app.get('/health/detailed', healthCheck);
  });

  it('should return a 200 status for basic health check', async () => {
    const response = await request(app).get('/health');
    
    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('status', 'healthy');
    expect(response.body).toHaveProperty('service', 'api-gateway');
    expect(response.body).toHaveProperty('timestamp');
    expect(response.body).toHaveProperty('version');
  });

  it('should return a 200 status for detailed health check', async () => {
    const response = await request(app).get('/health/detailed');
    
    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('status');
    expect(response.body).toHaveProperty('components');
    expect(response.body.components).toHaveProperty('services');
  });

  it('should include metrics when requested', async () => {
    const response = await request(app).get('/health/detailed?metrics=true');
    
    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('metrics');
    expect(response.body.metrics).toHaveProperty('uptime');
    expect(response.body.metrics).toHaveProperty('memory');
    expect(response.body.metrics).toHaveProperty('cpu');
  });
});