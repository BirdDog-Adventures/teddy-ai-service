import express, { Request, Response, NextFunction } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { json, urlencoded } from 'body-parser';
import { config } from '../config';
import { routes } from './routes/routeConfig';
import { routingMiddleware } from './middleware/routingMiddleware';
import { authMiddleware } from './middleware/authMiddleware';
import { rateLimitMiddleware } from './middleware/rateLimitMiddleware';
import { circuitBreakerMiddleware, circuitBreakerResponseHandler } from './middleware/circuitBreakerMiddleware';
import { errorMiddleware } from './middleware/errorMiddleware';
import { requestIdMiddleware } from './middleware/requestIdMiddleware';
import { requestLoggingMiddleware } from './utils/logger';
import { metricsMiddleware } from './middleware/metricsMiddleware';
import { Logger, configureLogger } from './utils/logger';
import { healthCheck } from './utils/healthCheck';
import * as redisService from './services/redisService';
import { metricsEndpoint, rateLimitStats, updateRedisMetrics } from './utils/metrics';
import { adminMiddleware } from './middleware/adminMiddleware';
import { getCircuitBreakerStats, resetCircuitBreaker } from './controllers/adminController';
import { getTraceDetails, listRecentTraces } from './controllers/tracingController';
import { testEndpointsRouter } from './utils/testEndpoints';

// Configure logger with config
configureLogger(config);

// Create Express app
const app = express();

// Make config available to middleware
app.locals.config = config;

// Apply global middleware in correct order
app.use(helmet());
app.use(cors());
app.use(json({ limit: '1mb' }));
app.use(urlencoded({ extended: true }));
// Add request ID early in the middleware chain
app.use(requestIdMiddleware);
// Then apply logging middleware that uses the request ID
app.use(requestLoggingMiddleware);
// Apply metrics middleware
app.use(metricsMiddleware);

// Health check endpoints (no auth required)
app.get('/health', healthCheck);
app.get('/health/detailed', healthCheck);

// Monitoring endpoints
app.get('/metrics', metricsEndpoint);
app.get('/admin/rate-limits', adminMiddleware, rateLimitStats);
app.get('/admin/circuit-breakers', adminMiddleware, getCircuitBreakerStats);
app.post('/admin/circuit-breakers/:service/reset', adminMiddleware, resetCircuitBreaker);

// Tracing endpoints
app.get('/admin/traces', adminMiddleware, listRecentTraces);
app.get('/admin/traces/:correlationId', adminMiddleware, getTraceDetails);

// Redis monitoring endpoint
app.get('/admin/redis', adminMiddleware, async (req, res) => {
  try {
    const stats = await redisService.getPoolStats();
    res.json({
      success: true,
      timestamp: new Date().toISOString(),
      redis: stats
    });
  } catch (error) {
    Logger.error('Error retrieving Redis stats', {
      error: (error as Error).message
    });
    
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve Redis statistics',
      timestamp: new Date().toISOString()
    });
  }
});

// Register test endpoints for load testing
app.use(testEndpointsRouter);

// API Routes
routes.forEach(route => {
  const routePath = route.path.replace('/*', '');

  // Apply middleware chain in appropriate order
  const middleware = [
    // Apply auth middleware if required by route config
    route.authentication?.required ? authMiddleware(route) : (req: Request, res: Response, next: NextFunction) => next(),
    // Apply rate limiting middleware (will be skipped if not configured)
    rateLimitMiddleware(route),
    // Apply circuit breaker middleware (will be skipped if disabled)
    circuitBreakerMiddleware(route),
    // Response handler for circuit breaker
    circuitBreakerResponseHandler(),
    // Apply routing middleware
    routingMiddleware
  ];

  // Register route handler with middleware
  app.use(routePath, middleware);
});

// Error handling middleware
app.use(errorMiddleware);

// Start the server
const PORT = config.port || 3000;

if (require.main === module) {
  // Log configuration information (safely)
  const { getSafeConfig, logConfig } = require('../config');
  logConfig();
  Logger.info('Starting API Gateway with configuration:', getSafeConfig());
  
  // Initialize Redis
  redisService.initialize();
  
  // Set up periodic Redis metrics collection
  const metricsInterval = setInterval(async () => {
    await updateRedisMetrics();
  }, 15000); // Update every 15 seconds
  
  // Only start the server if this file is run directly
  const server = app.listen(PORT, () => {
    Logger.info(`API Gateway started on port ${PORT}`);
    Logger.info(`Environment: ${config.environment}`);
  });

  // Handle graceful shutdown
  process.on('SIGTERM', async () => {
    Logger.info('SIGTERM received, shutting down gracefully');
    
    // Clear metrics interval
    clearInterval(metricsInterval);
    
    // Close Redis connection
    await redisService.closeRedisConnection();
    
    // Close HTTP server
    server.close(() => {
      Logger.info('HTTP server closed');
      process.exit(0);
    });
    
    // Force exit after timeout if server doesn't close
    setTimeout(() => {
      Logger.error('Forced shutdown after timeout');
      process.exit(1);
    }, 10000);
  });
}

export default app;