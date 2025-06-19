import { Router } from 'express';
import { asyncHandler } from '../middleware/error.middleware';

const router = Router();

// Basic health check
router.get('/', asyncHandler(async (req, res) => {
  res.json({
    success: true,
    data: {
      status: 'healthy',
      service: 'property-service',
      version: '1.0.0',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      environment: process.env.NODE_ENV || 'development'
    }
  });
}));

// Detailed health check
router.get('/detailed', asyncHandler(async (req, res) => {
  const memoryUsage = process.memoryUsage();
  
  res.json({
    success: true,
    data: {
      status: 'healthy',
      service: 'property-service',
      version: '1.0.0',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      environment: process.env.NODE_ENV || 'development',
      system: {
        memory: {
          rss: `${Math.round(memoryUsage.rss / 1024 / 1024)}MB`,
          heapTotal: `${Math.round(memoryUsage.heapTotal / 1024 / 1024)}MB`,
          heapUsed: `${Math.round(memoryUsage.heapUsed / 1024 / 1024)}MB`,
          external: `${Math.round(memoryUsage.external / 1024 / 1024)}MB`
        },
        cpu: process.cpuUsage(),
        platform: process.platform,
        nodeVersion: process.version
      },
      dependencies: {
        snowflake: 'pending', // Will be updated when we add Snowflake connection
        redis: 'pending',     // Will be updated when we add Redis connection
        mapbox: 'pending'     // Will be updated when we add MapBox integration
      }
    }
  });
}));

// Readiness check (for Kubernetes)
router.get('/ready', asyncHandler(async (req, res) => {
  // Add checks for required dependencies here
  const isReady = true; // For now, always ready
  
  if (isReady) {
    res.json({
      success: true,
      data: {
        status: 'ready',
        timestamp: new Date().toISOString()
      }
    });
  } else {
    res.status(503).json({
      success: false,
      error: {
        code: 'SERVICE_NOT_READY',
        message: 'Service is not ready to accept requests'
      }
    });
  }
}));

// Liveness check (for Kubernetes)
router.get('/live', asyncHandler(async (req, res) => {
  res.json({
    success: true,
    data: {
      status: 'alive',
      timestamp: new Date().toISOString()
    }
  });
}));

export { router as healthRoutes };
