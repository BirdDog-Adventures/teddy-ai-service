import { AuthConfig, RateLimitConfig, RouteCircuitBreakerConfig, RouteRetryConfig } from '../types';

export interface RouteConfig {
  path: string;
  service: string;
  port: number;
  methods?: string[];
  stripPrefix?: boolean;
  rewrite?: Record<string, string>;
  timeout?: number;
  retry?: boolean | RouteRetryConfig;
  authentication?: AuthConfig;
  rateLimit?: RateLimitConfig;
  circuitBreaker?: boolean | RouteCircuitBreakerConfig;
}

// Default route configurations that apply to all environments
export const routes: RouteConfig[] = [
  // Authentication Service routes
  {
    path: '/api/v1/auth/*',
    service: process.env.AUTH_SERVICE_HOST || 'auth0-adapter.birddog-authentication.svc.cluster.local',
    port: parseInt(process.env.AUTH_SERVICE_PORT || '80', 10),
    timeout: 5000,
    retry: {
      attempts: 2,
      methods: ['GET', 'POST'],
      statusCodes: [502, 503, 504],
      backoff: {
        initialDelay: 100,
        maxDelay: 3000
      }
    },
    authentication: { required: false } // Auth service handles its own auth
  },
  {
    path: '/oauth/*',
    service: process.env.AUTH_SERVICE_HOST || 'auth0-adapter.birddog-authentication.svc.cluster.local',
    port: parseInt(process.env.AUTH_SERVICE_PORT || '80', 10),
    timeout: 10000,
    retry: true, // Use default retry policy
    authentication: { required: false }
  },

  // Event Pipeline routes
  {
    path: '/api/v1/events/*',
    service: process.env.EVENT_SERVICE_HOST || 'event-ingestion-api.birddog-events.svc.cluster.local',
    port: parseInt(process.env.EVENT_SERVICE_PORT || '80', 10),
    timeout: 30000,
    retry: {
      attempts: 3,
      methods: ['POST'],
      backoff: {
        initialDelay: 200,
        maxDelay: 5000,
        factor: 3
      }
    },
    authentication: {
      required: true,
      scopes: ['events:write']
    },
    rateLimit: {
      requestsPerMinute: 300,
      burstSize: 50
    }
  },

  // Java Backend routes
  {
    path: '/api/v1/marketplace/*',
    service: process.env.JAVA_BACKEND_HOST || 'java-backend.birddog-core.svc.cluster.local',
    port: parseInt(process.env.JAVA_BACKEND_PORT || '8080', 10),
    timeout: 15000,
    retry: {
      attempts: 2,
      methods: ['GET']
    },
    authentication: {
      required: true
    },
    circuitBreaker: {
      enabled: true,
      failureThreshold: 3,
      resetTimeout: 60000, // 1 minute
      halfOpenRequests: 2
    }
  },
  {
    path: '/api/v1/landowner/*',
    service: process.env.JAVA_BACKEND_HOST || 'java-backend.birddog-core.svc.cluster.local',
    port: parseInt(process.env.JAVA_BACKEND_PORT || '8080', 10),
    timeout: 15000,
    retry: {
      attempts: 2,
      methods: ['GET']
    },
    authentication: {
      required: true,
      scopes: ['landowner:access']
    },
    circuitBreaker: {
      enabled: true,
      failureThreshold: 3,
      resetTimeout: 60000, // 1 minute
      halfOpenRequests: 2
    }
  }
];

// Helper function to find a matching route for a given path
export function findMatchingRoute(path: string): RouteConfig | undefined {
  return routes.find(route => {
    if (route.path.endsWith('/*')) {
      // For wildcard routes, check if the path starts with the route prefix
      const prefix = route.path.slice(0, -2); // Remove '/*'
      return path.startsWith(prefix);
    } else {
      // For exact routes, check for exact match
      return path === route.path;
    }
  });
}