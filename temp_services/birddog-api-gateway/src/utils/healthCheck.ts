import { Request, Response } from 'express';
import { routes } from '../routes/routeConfig';
import { Logger } from './logger';
import { HttpClient } from './httpClient';
import { config } from '../../config';

const VERSION = process.env.VERSION || '1.0.0';

interface HealthStatus {
  status: 'healthy' | 'degraded' | 'unhealthy';
  version: string;
  service: string;
  timestamp: string;
  components?: {
    redis?: ComponentStatus;
    services?: Record<string, ComponentStatus>;
  };
  metrics?: {
    uptime: number;
    memory: any;
    cpu: any;
  };
}

interface ComponentStatus {
  status: 'healthy' | 'degraded' | 'unhealthy';
  message?: string;
  lastChecked: string;
}

export const healthCheck = async (req: Request, res: Response): Promise<void> => {
  try {
    // Basic health check endpoint - publicly accessible
    if (req.path === '/health') {
      res.status(200).json({
        status: 'healthy',
        service: 'api-gateway',
        timestamp: new Date().toISOString(),
        version: VERSION
      });
      return;
    }

    // Detailed health check - requires authentication in production
    const health: HealthStatus = {
      status: 'healthy',
      version: VERSION,
      service: 'api-gateway',
      timestamp: new Date().toISOString(),
      components: {
        services: await checkServiceHealth()
      }
    };

    // Add system metrics if requested
    if (req.query.metrics === 'true') {
      health.metrics = {
        uptime: process.uptime(),
        memory: process.memoryUsage(),
        cpu: process.cpuUsage()
      };
    }

    // Determine overall status
    const componentStatuses = Object.values(health.components?.services || {});

    if (componentStatuses.some(c => c.status === 'unhealthy')) {
      health.status = 'unhealthy';
    } else if (componentStatuses.some(c => c.status === 'degraded')) {
      health.status = 'degraded';
    }

    // Return appropriate status code
    const statusCode = health.status === 'healthy' ? 200 :
                       health.status === 'degraded' ? 200 : 503;

    res.status(statusCode).json(health);

  } catch (error) {
    Logger.error('Health check failed', { error: (error as Error).message });

    res.status(500).json({
      status: 'unhealthy',
      service: 'api-gateway',
      timestamp: new Date().toISOString(),
      error: 'Health check failed'
    });
  }
};

async function checkServiceHealth(): Promise<Record<string, ComponentStatus>> {
  const serviceHealth: Record<string, ComponentStatus> = {};

  // Get unique services from routes
  const uniqueServices = [...new Set(routes.map(r => r.service))];

  // Check each service
  const httpClient = new HttpClient({ timeout: 2000 });

  for (const service of uniqueServices) {
    try {
      const serviceName = service.split('.')[0];
      
      // Skip health check in development mode for services that might not be available
      if (config.environment === 'development' && !service.includes('localhost')) {
        serviceHealth[serviceName] = {
          status: 'degraded',
          message: 'Health check skipped in development mode',
          lastChecked: new Date().toISOString()
        };
        continue;
      }

      const healthUrl = `http://${service}/health`;

      const response = await httpClient.get(healthUrl);

      serviceHealth[serviceName] = {
        status: response.data?.status === 'healthy' ? 'healthy' : 'degraded',
        lastChecked: new Date().toISOString()
      };
    } catch (error) {
      serviceHealth[service.split('.')[0]] = {
        status: 'unhealthy',
        message: `Failed to reach service: ${(error as Error).message}`,
        lastChecked: new Date().toISOString()
      };
    }
  }

  return serviceHealth;
}