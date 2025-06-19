import express, { Request, Response } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';
import config from '../config';
import { createLogger } from './utils/logger';
import routes from './routes';
import { getMetrics, updateHealthMetrics, httpMetricsMiddleware } from './utils/metrics';
import { checkJwksHealth } from './middleware/jwtMiddleware';
import { HealthStatus } from './types';
import { sharedRedisService } from './services/sharedRedisService';
import { createErrorHandler } from './utils/errors';

const app = express();
const PORT = config.server.port;
const logger = createLogger('server');

// Middleware
app.use(helmet());
app.use(cors({
  origin: config.cors.origins,
  methods: config.cors.methods,
  allowedHeaders: config.cors.allowedHeaders
}));
app.use(express.json());

// Set up Morgan logging middleware with fallbacks for missing config
const loggingFormat = config.logging?.format || 'combined';
// Cast both format and options to any since morgan's typings are restrictive
app.use(morgan(loggingFormat as any, config.logging?.options as any));

app.use(httpMetricsMiddleware); // Add metrics tracking for all requests

// Health check endpoint with comprehensive status
app.get('/health', async (req: Request, res: Response): Promise<void> => {
  // Check JWKS endpoint health
  const jwksHealth = await checkJwksHealth();
  
  // Get Redis health using the health check from shared Redis service
  let redisHealth = false;
  try {
    const healthCheck = sharedRedisService.getHealthCheck();
    if (healthCheck) {
      const healthStatus = await healthCheck.checkHealth();
      redisHealth = healthStatus === 'healthy';
    }
  } catch (error) {
    const err = error as Error;
    logger.error(`Error checking Redis health: ${err.message}`);
  }
  
  // Determine overall status
  const isHealthy = jwksHealth && redisHealth;
  
  // Prepare health response
  const healthResponse: HealthStatus = { 
    status: isHealthy ? 'healthy' : 'degraded',
    version: process.env['npm_package_version'] || '0.1.0',
    environment: process.env['NODE_ENV'] || 'development',
    timestamp: new Date().toISOString(),
    components: {
      jwks: jwksHealth ? 'healthy' : 'unhealthy',
      redis: redisHealth ? 'healthy' : 'unhealthy'
    }
  };
  
  // Update health metrics
  updateHealthMetrics(healthResponse);
  
  res.status(isHealthy ? 200 : 503).json(healthResponse);
});

// Metrics endpoint for Prometheus (comprehensive)
app.get('/metrics', async (req: Request, res: Response): Promise<void> => {
  try {
    // Get metrics in Prometheus format
    const metrics = await getMetrics();
    
    res.set('Content-Type', 'text/plain');
    res.status(200).send(metrics);
  } catch (error) {
    const err = error as Error;
    logger.error(`Error generating metrics: ${err.message}`, { error: err.stack });
    res.status(500).send('# Error generating metrics\n');
  }
});

// API Routes
app.use('/auth', routes);

// Use the centralized error handler
app.use(createErrorHandler(logger));

// Start server
// Setup periodic health checks
const startHealthChecks = (): void => {
  // Check JWKS endpoint health every 5 minutes
  const jwksCheckInterval = 5 * 60 * 1000; // 5 minutes
  let jwksHealthy = true;
  
  // Initial check
  checkJwksHealth().then(healthy => {
    jwksHealthy = healthy;
    logger.info(`Initial JWKS health check: ${healthy ? 'healthy' : 'unhealthy'}`);
  });
  
  // Setup interval
  const interval = setInterval(async () => {
    try {
      const healthy = await checkJwksHealth();
      
      // Log only if status changed to reduce noise
      if (healthy !== jwksHealthy) {
        if (healthy) {
          logger.info('JWKS endpoint recovered and is now healthy');
        } else {
          logger.error('JWKS endpoint is unhealthy!');
        }
      }
      
      jwksHealthy = healthy;
    } catch (error) {
      const err = error as Error;
      logger.error(`Error during JWKS health check: ${err.message}`);
    }
  }, jwksCheckInterval);
  
  // Make sure interval is cleared on process exit
  process.on('SIGTERM', () => {
    clearInterval(interval);
  });
};

const startServer = async (): Promise<void> => {
  try {
    // Validate configuration was loaded correctly
    if (!config || !config.server || !config.auth0 || !config.redis) {
      logger.error('Invalid configuration detected. Check configuration values and restart the service.');
      process.exit(1);
    }
    
    // Log configuration in development mode
    if (process.env.NODE_ENV === 'development') {
      // Create a sanitized copy without sensitive data
      const sanitizedConfig = JSON.parse(JSON.stringify(config));
      if (sanitizedConfig.redis && sanitizedConfig.redis.password) {
        sanitizedConfig.redis.password = '***********';
      }
      logger.debug('Using configuration:', sanitizedConfig);
    }
    
    // Initialize shared Redis service
    const redisInitialized = await sharedRedisService.initialize();
    if (!redisInitialized && process.env.NODE_ENV === 'production') {
      throw new Error('Failed to initialize Redis in production environment');
    }
    
    // Start listening
    const server = app.listen(PORT, () => {
      logger.info(`Auth0 Adapter Service running on port ${PORT} in ${process.env.NODE_ENV || 'development'} mode`);
    });
    
    // Start health checks after server is up
    startHealthChecks();
    
    // Improve error handling for the HTTP server
    server.on('error', (error) => {
      logger.error(`Server error: ${error.message}`, { error: error.stack });
      
      // If port is already in use, exit the process
      if ((error as NodeJS.ErrnoException).code === 'EADDRINUSE') {
        logger.error(`Port ${PORT} is already in use. Exiting.`);
        process.exit(1);
      }
    });
  } catch (error) {
    const err = error as Error;
    logger.error(`Failed to start server: ${err.message}`, { error: err.stack });
    process.exit(1);
  }
};

startServer();

// Handle graceful shutdown
process.on('SIGTERM', async () => {
  logger.info('SIGTERM received, shutting down gracefully');
  
  try {
    // Close Redis connections using shared service
    await sharedRedisService.shutdown();
    logger.info('Successfully closed Redis connections');
  } catch (error) {
    const err = error as Error;
    logger.error(`Error during graceful shutdown: ${err.message}`, { error: err.stack });
  }
  
  process.exit(0);
});

export default app; // Export for testing