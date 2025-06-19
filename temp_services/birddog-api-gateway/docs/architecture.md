## 1. System Overview

This document provides a detailed technical architecture for BirdDog's API Gateway, which serves as the unified entry point for all client interactions with BirdDog's microservices. The API Gateway provides centralized routing, security enforcement, monitoring, and cross-cutting concerns across the entire platform.

The system follows a cloud-native, layered architecture designed to be:

- **Scalable**: Horizontally scalable to handle thousands of requests per second
- **Secure**: Enforcing authentication, authorization, and other security policies
- **Resilient**: Fault-tolerant with circuit breaking, rate limiting, and graceful degradation
- **Observable**: Comprehensive logging, monitoring, and alerting
- **Extensible**: Modular design to easily add new services and capabilities
- **Maintainable**: Modern TypeScript codebase with typed interfaces and standardized patterns

### 1.1 Architecture Principles

- **API-First Design**: Consistent API patterns across all services
- **Defense in Depth**: Multiple layers of security controls
- **Single Point of Entry**: All client traffic flows through the gateway
- **Independent Service Evolution**: Services can be deployed and scaled independently
- **Separation of Concerns**: Clear boundaries between gateway and service responsibilities
- **Infrastructure as Code**: All configurations managed in version control

### 1.2 System Context

The API Gateway sits between client applications and BirdDog's microservices, providing:

- Unified entry point for all API requests
- Authentication and authorization enforcement
- Request routing and load balancing
- Traffic management and rate limiting
- Request/response transformation
- Cross-cutting concerns (logging, monitoring, etc.)
- Developer experience improvements

## 2. Component Architecture

### 2.1 High-Level Component Diagram

The system consists of the following primary components:

1. **Client Layer**
    - Web Application (Next.js)
    - Mobile Applications
    - Partner Integrations
    - Admin Portal
2. **External Services Layer**
    - Cloud Load Balancer
    - Cloud CDN
    - Cloud Armor (DDoS Protection)
3. **API Gateway Layer**
    - Routing Engine
    - Security Middleware
    - Traffic Management
    - Monitoring and Logging
    - API Documentation
4. **Service Layer**
    - Authentication Service
    - Event Pipeline
    - Java Backend (existing)
    - Future Microservices
5. **Shared Infrastructure**
    - Redis Cache
    - Monitoring and Logging
    - Configuration Management

### 2.2 Detailed Component Specifications

### 2.2.1 API Gateway Core

| Component | Specification |
| --- | --- |
| **Technology** | Node.js with Express.js |
| **API Framework** | Express.js with TypeScript |
| **Routing** | Path-based routing with middleware |
| **Security** | JWT validation, rate limiting |
| **Traffic Management** | Circuit breaking, retry, timeout |
| **Deployment** | Containerized (Docker/Kubernetes) |
| **Scaling** | Horizontal scaling with load balancer |
| **Performance** | <5ms p95 overhead for routing |

### 2.2.2 Security Layer

| Component | Specification |
| --- | --- |
| **Authentication** | JWT validation with Auth0 integration |
| **Authorization** | Role-based and scope-based access control |
| **Rate Limiting** | Token bucket algorithm with Redis backing |
| **IP Filtering** | Allowlist/blocklist with Cloud Armor |
| **TLS** | TLS 1.3 with perfect forward secrecy |
| **API Keys** | Optional API key authentication for partners |
| **Secrets Management** | GCP Secret Manager integration |

### 2.2.3 Monitoring & Observability

| Component | Specification |
| --- | --- |
| **Logging** | Structured JSON logging |
| **Metrics** | Prometheus metrics with custom dashboards |
| **Tracing** | Distributed tracing with correlation IDs |
| **Alerting** | Alert definitions with PagerDuty integration |
| **Health Checks** | Active and passive health monitoring |
| **Dashboards** | Grafana dashboards for key metrics |
| **Reporting** | Usage and trend reporting |

### 2.2.4 Developer Experience

| Component | Specification |
| --- | --- |
| **Documentation** | OpenAPI specification with Swagger UI |
| **SDK Generation** | TypeScript client generation |
| **Testing Tools** | Request validation and mocking |
| **Sandbox Environment** | Isolated environment for testing |
| **Analytics Dashboard** | API usage analytics |
| **Developer Portal** | Self-service API management |

## 3. Routing Architecture

### 3.1 Routing Configuration

The API Gateway uses a declarative configuration approach for routing:

```tsx
// routeConfig.ts
export interface RouteConfig {
  path: string;
  service: string;
  port: number;
  methods?: string[];
  stripPrefix?: boolean;
  rewrite?: Record<string, string>;
  timeout?: number;
  retries?: number;
  authentication?: AuthConfig;
  rateLimit?: RateLimitConfig;
}

export const routes: RouteConfig[] = [
  // Authentication Service routes
  {
    path: '/api/v1/auth/*',
    service: 'auth0-adapter.birddog-authentication.svc.cluster.local',
    port: 80,
    timeout: 5000,
    authentication: { required: false } // Auth service handles its own auth
  },
  {
    path: '/oauth/*',
    service: 'auth0-adapter.birddog-authentication.svc.cluster.local',
    port: 80,
    timeout: 10000,
    authentication: { required: false }
  },

  // Event Pipeline routes
  {
    path: '/api/v1/events/*',
    service: 'event-ingestion-api.birddog-events.svc.cluster.local',
    port: 80,
    timeout: 30000,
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
    service: 'java-backend.birddog-core.svc.cluster.local',
    port: 8080,
    timeout: 15000,
    authentication: {
      required: true
    }
  },
  {
    path: '/api/v1/landowner/*',
    service: 'java-backend.birddog-core.svc.cluster.local',
    port: 8080,
    timeout: 15000,
    authentication: {
      required: true,
      scopes: ['landowner:access']
    }
  }
];

```

### 3.2 Routing Implementation

```tsx
// routingMiddleware.ts
import { Request, Response, NextFunction } from 'express';
import { routes, RouteConfig } from './routeConfig';
import { HttpClient } from '../utils/httpClient';
import { Logger } from '../utils/logger';

export const routingMiddleware = async (req: Request, res: Response, next: NextFunction) => {
  try {
    // Find matching route
    const route = findMatchingRoute(req.path);
    if (!route) {
      return res.status(404).json({
        success: false,
        code: 'ROUTE_NOT_FOUND',
        message: 'The requested API endpoint does not exist'
      });
    }

    // Forward request to service
    const response = await forwardRequest(req, route);

    // Send response back to client
    res.status(response.status)
       .set(filterResponseHeaders(response.headers))
       .send(response.data);

    // Log successful request
    Logger.info('Request forwarded successfully', {
      path: req.path,
      service: route.service,
      status: response.status,
      duration: response.duration
    });

  } catch (error) {
    // Handle errors
    Logger.error('Error forwarding request', {
      path: req.path,
      error: error.message
    });

    if (error.timeout) {
      return res.status(504).json({
        success: false,
        code: 'GATEWAY_TIMEOUT',
        message: 'The service took too long to respond'
      });
    }

    return res.status(502).json({
      success: false,
      code: 'BAD_GATEWAY',
      message: 'Error connecting to the service'
    });
  }
};

function findMatchingRoute(path: string): RouteConfig | undefined {
  // Find the route that matches the path
  return routes.find(route => {
    const pathPattern = route.path.replace('/*', '');
    return path.startsWith(pathPattern);
  });
}

async function forwardRequest(req: Request, route: RouteConfig) {
  const client = new HttpClient({
    baseURL: `http://${route.service}:${route.port}`,
    timeout: route.timeout || 10000
  });

  // Forward the request
  return client.request({
    method: req.method,
    url: req.path,
    headers: filterRequestHeaders(req.headers),
    data: req.body,
    params: req.query
  });
}

function filterRequestHeaders(headers: Record<string, any>): Record<string, any> {
  // Filter out headers that shouldn't be forwarded
  const { host, connection, ...forwardHeaders } = headers;
  return forwardHeaders;
}

function filterResponseHeaders(headers: Record<string, any>): Record<string, any> {
  // Filter out headers that shouldn't be returned to client
  const { 'transfer-encoding': _, ...clientHeaders } = headers;
  return clientHeaders;
}

```

### 3.3 Routing Flow Diagram

```mermaid
sequenceDiagram
    participant Client
    participant LoadBalancer as Cloud Load Balancer
    participant Gateway as API Gateway
    participant Auth as Authentication Service
    participant Service as Backend Service

    Client->>LoadBalancer: Request with JWT
    LoadBalancer->>Gateway: Forward request
    Gateway->>Gateway: Find matching route
    Gateway->>Gateway: JWT validation

    alt JWT validation needed
        Gateway->>Auth: Validate token
        Auth->>Gateway: Token validation result
    end

    Gateway->>Gateway: Apply request policies
    Gateway->>Service: Forward request
    Service->>Gateway: Service response
    Gateway->>Gateway: Apply response policies
    Gateway->>LoadBalancer: Return response
    LoadBalancer->>Client: Response

```

## 4. Security Architecture

### 4.1 Authentication Flow

The API Gateway implements a defense-in-depth security approach by validating authentication at multiple levels:

```tsx
// authMiddleware.ts
import { Request, Response, NextFunction } from 'express';
import { verifyToken } from '../services/authService';
import { RouteConfig } from './routeConfig';
import { BirdDogError, ErrorCode } from '../utils/errors';

export interface AuthConfig {
  required: boolean;
  scopes?: string[];
}

export const authMiddleware = (routeConfig: RouteConfig) => async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  // Skip authentication if not required for this route
  if (!routeConfig.authentication?.required) {
    return next();
  }

  try {
    // Extract token from Authorization header
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new BirdDogError(
        ErrorCode.AUTHENTICATION_ERROR,
        'Authentication required',
        { context: { path: req.path } }
      );
    }

    const token = authHeader.substring(7);

    // Verify the token
    const decodedToken = await verifyToken(token);

    // Attach user context to request
    req.user = decodedToken;

    // Check scopes if required
    if (routeConfig.authentication.scopes) {
      const userScopes = decodedToken.scopes || [];
      const requiredScopes = routeConfig.authentication.scopes;

      const hasRequiredScopes = requiredScopes.every(scope =>
        userScopes.includes(scope)
      );

      if (!hasRequiredScopes) {
        throw new BirdDogError(
          ErrorCode.AUTHORIZATION_ERROR,
          'Insufficient permissions',
          {
            context: {
              path: req.path,
              requiredScopes,
              userScopes
            }
          }
        );
      }
    }

    // Authentication successful
    next();

  } catch (error) {
    if (error instanceof BirdDogError) {
      return res.status(error.httpStatus).json(error.toJSON());
    }

    return res.status(401).json({
      success: false,
      code: 'AUTHENTICATION_ERROR',
      message: 'Invalid authentication credentials',
      status: 401,
      timestamp: new Date().toISOString()
    });
  }
};

```

### 4.2 Token Validation Service

```tsx
// authService.ts
import jwt from 'jsonwebtoken';
import jwksClient from 'jwks-rsa';
import { redisClient } from '../services/redisClient';
import { config } from '../config';
import { BirdDogError, ErrorCode } from '../utils/errors';

const client = jwksClient({
  jwksUri: `https://${config.auth0.domain}/.well-known/jwks.json`,
  cache: true,
  rateLimit: true,
  jwksRequestsPerMinute: 5
});

// Cache TTL in seconds
const TOKEN_CACHE_TTL = 3600; // 1 hour

export async function verifyToken(token: string) {
  try {
    // Check cache first
    const cacheKey = `auth:token:${createTokenHash(token)}`;
    const cachedToken = await redisClient.get(cacheKey);

    if (cachedToken) {
      return JSON.parse(cachedToken);
    }

    // Decode token (without verification) to get the key ID
    const decoded = jwt.decode(token, { complete: true });

    if (!decoded || typeof decoded !== 'object') {
      throw new BirdDogError(
        ErrorCode.TOKEN_VALIDATION_ERROR,
        'Invalid token format'
      );
    }

    // Get the key ID from the token header
    const kid = decoded.header.kid;
    if (!kid) {
      throw new BirdDogError(
        ErrorCode.TOKEN_VALIDATION_ERROR,
        'Missing key identifier in token'
      );
    }

    // Get the signing key
    const signingKey = await getSigningKey(kid);

    // Verify the token
    const verifiedToken = jwt.verify(token, signingKey, {
      audience: config.auth0.audience,
      issuer: `https://${config.auth0.domain}/`,
      algorithms: ['RS256']
    });

    // Cache the verified token
    await redisClient.set(
      cacheKey,
      JSON.stringify(verifiedToken),
      'EX',
      TOKEN_CACHE_TTL
    );

    return verifiedToken;

  } catch (error) {
    if (error instanceof BirdDogError) {
      throw error;
    }

    throw new BirdDogError(
      ErrorCode.TOKEN_VALIDATION_ERROR,
      'Token validation failed',
      { originalError: error }
    );
  }
}

async function getSigningKey(kid: string): Promise<string> {
  try {
    // Try to get the key from cache
    const cacheKey = `auth:jwk:${kid}`;
    const cachedKey = await redisClient.get(cacheKey);

    if (cachedKey) {
      return cachedKey;
    }

    // Fetch the key from Auth0
    const key = await client.getSigningKey(kid);
    const publicKey = key.getPublicKey();

    // Cache the key for future use
    await redisClient.set(cacheKey, publicKey, 'EX', 86400); // 24 hours

    return publicKey;

  } catch (error) {
    throw new BirdDogError(
      ErrorCode.DEPENDENCY_ERROR,
      'Failed to get signing key',
      { originalError: error }
    );
  }
}

function createTokenHash(token: string): string {
  // Create a hash of the token for caching
  // This avoids storing the full token in cache keys
  const crypto = require('crypto');
  return crypto.createHash('sha256').update(token).digest('hex');
}

```

### 4.3 Rate Limiting

```tsx
// rateLimitMiddleware.ts
import { Request, Response, NextFunction } from 'express';
import { redisClient } from '../services/redisClient';
import { RouteConfig } from './routeConfig';
import { Logger } from '../utils/logger';

export interface RateLimitConfig {
  requestsPerMinute: number;
  burstSize: number;
}

export const rateLimitMiddleware = (routeConfig: RouteConfig) => async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  // Skip rate limiting if not configured for this route
  if (!routeConfig.rateLimit) {
    return next();
  }

  try {
    // Determine the client identifier (user ID or IP)
    const clientId = req.user?.sub || req.ip;

    // Create Redis key for this client and endpoint
    const key = `ratelimit:${routeConfig.path}:${clientId}`;

    // Implement token bucket algorithm using Redis
    const requestsPerMinute = routeConfig.rateLimit.requestsPerMinute;
    const burstSize = routeConfig.rateLimit.burstSize;

    // Get current bucket state
    const bucket = await redisClient.hgetall(key) || {
      tokens: burstSize.toString(),
      last: Date.now().toString()
    };

    // Parse current values
    let tokens = parseInt(bucket.tokens, 10);
    const last = parseInt(bucket.last, 10);
    const now = Date.now();

    // Calculate token refill based on time elapsed
    const timePassed = now - last;
    const refillRate = requestsPerMinute / 60000; // tokens per millisecond
    const refillTokens = Math.floor(timePassed * refillRate);

    // Update token count, not exceeding the burst size
    tokens = Math.min(tokens + refillTokens, burstSize);

    if (tokens < 1) {
      // Too many requests
      const resetTime = Math.ceil((1 - tokens) / refillRate);

      res.set('X-RateLimit-Limit', requestsPerMinute.toString());
      res.set('X-RateLimit-Remaining', '0');
      res.set('X-RateLimit-Reset', resetTime.toString());

      return res.status(429).json({
        success: false,
        code: 'RATE_LIMIT_EXCEEDED',
        message: 'Too many requests, please try again later',
        status: 429,
        timestamp: new Date().toISOString()
      });
    }

    // Consume a token
    tokens--;

    // Update bucket in Redis
    await redisClient.hmset(key, {
      tokens: tokens.toString(),
      last: now.toString()
    });

    // Set key expiration to ensure cleanup
    await redisClient.expire(key, 60); // 1 minute TTL

    // Set rate limit headers
    res.set('X-RateLimit-Limit', requestsPerMinute.toString());
    res.set('X-RateLimit-Remaining', tokens.toString());

    // Continue to next middleware
    next();

  } catch (error) {
    // Log error but don't block request
    Logger.error('Rate limit error', { error: error.message });
    next();
  }
};

```

### 4.4 Circuit Breaker

```tsx
// circuitBreaker.ts
import { ServiceState, CircuitBreakerConfig } from '../types';
import { redisClient } from '../services/redisClient';
import { Logger } from '../utils/logger';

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

  async getState(): Promise<ServiceState> {
    const key = `circuit:${this.service}`;
    const state = await redisClient.hgetall(key);

    if (!state || !state.status) {
      // Default to closed if no state exists
      return ServiceState.CLOSED;
    }

    return state.status as ServiceState;
  }

  async recordSuccess(): Promise<void> {
    const key = `circuit:${this.service}`;
    const state = await redisClient.hgetall(key);

    if (!state || state.status === ServiceState.CLOSED) {
      // Already closed, nothing to do
      return;
    }

    if (state.status === ServiceState.HALF_OPEN) {
      const successCount = parseInt(state.successCount || '0', 10) + 1;

      if (successCount >= this.halfOpenRequests) {
        // Close the circuit
        await redisClient.hmset(key, {
          status: ServiceState.CLOSED,
          failureCount: '0',
          successCount: '0',
          lastUpdated: Date.now().toString()
        });

        Logger.info(`Circuit closed for service ${this.service}`);
      } else {
        // Update success count
        await redisClient.hset(key, 'successCount', successCount.toString());
      }
    }
  }

  async recordFailure(): Promise<void> {
    const key = `circuit:${this.service}`;
    const state = await redisClient.hgetall(key);

    if (!state || !state.status) {
      // Initialize with first failure
      await redisClient.hmset(key, {
        status: ServiceState.CLOSED,
        failureCount: '1',
        successCount: '0',
        lastUpdated: Date.now().toString()
      });
      return;
    }

    if (state.status === ServiceState.OPEN) {
      // Already open, just update timestamp
      await redisClient.hset(key, 'lastUpdated', Date.now().toString());
      return;
    }

    const failureCount = parseInt(state.failureCount || '0', 10) + 1;

    if (state.status === ServiceState.CLOSED && failureCount >= this.failureThreshold) {
      // Open the circuit
      await redisClient.hmset(key, {
        status: ServiceState.OPEN,
        failureCount: failureCount.toString(),
        lastUpdated: Date.now().toString()
      });

      // Schedule automatic transition to half-open
      setTimeout(async () => {
        const currentState = await redisClient.hgetall(key);
        if (currentState && currentState.status === ServiceState.OPEN) {
          await redisClient.hmset(key, {
            status: ServiceState.HALF_OPEN,
            successCount: '0',
            lastUpdated: Date.now().toString()
          });

          Logger.info(`Circuit half-open for service ${this.service}`);
        }
      }, this.resetTimeout);

      Logger.warn(`Circuit opened for service ${this.service}`);
    } else if (state.status === ServiceState.CLOSED) {
      // Update failure count
      await redisClient.hset(key, 'failureCount', failureCount.toString());
    }
  }
}

```

## 5. Monitoring and Observability

### 5.1 Structured Logging

```tsx
// logger.ts
import winston from 'winston';
import { config } from '../config';

const logLevel = config.environment === 'production' ? 'info' : 'debug';

const logger = winston.createLogger({
  level: logLevel,
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  defaultMeta: { service: 'api-gateway' },
  transports: [
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.printf(({ timestamp, level, message, ...rest }) => {
          const meta = Object.keys(rest).length ? JSON.stringify(rest) : '';
          return `${timestamp} [${level}]: ${message} ${meta}`;
        })
      )
    })
  ]
});

// Add request context middleware
export const requestLoggingMiddleware = (req, res, next) => {
  // Generate a unique correlation ID for this request if not present
  const correlationId = req.headers['x-correlation-id'] ||
                        `req-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

  // Add the correlation ID to response headers
  res.set('x-correlation-id', correlationId);

  // Create a request-scoped logger with this context
  req.logger = logger.child({
    correlationId,
    method: req.method,
    path: req.path,
    ip: req.ip,
    userAgent: req.headers['user-agent']
  });

  // Log the request
  req.logger.info('Request received');

  // Track response time
  const startTime = Date.now();

  // Log the response when completed
  res.on('finish', () => {
    const duration = Date.now() - startTime;

    req.logger.info('Request completed', {
      statusCode: res.statusCode,
      duration,
      contentLength: res.get('content-length')
    });
  });

  next();
};

export const Logger = {
  debug: (message, meta = {}) => logger.debug(message, meta),
  info: (message, meta = {}) => logger.info(message, meta),
  warn: (message, meta = {}) => logger.warn(message, meta),
  error: (message, meta = {}) => logger.error(message, meta)
};

```

### 5.2 Metrics Collection

```tsx
// metrics.ts
import client from 'prom-client';
import { Request, Response, NextFunction } from 'express';

// Create a Registry to register metrics
const register = new client.Registry();

// Enable the default metrics
client.collectDefaultMetrics({ register });

// Create custom metrics
const httpRequestsTotal = new client.Counter({
  name: 'http_requests_total',
  help: 'Total number of HTTP requests',
  labelNames: ['method', 'path', 'status'],
  registers: [register]
});

const httpRequestDurationSeconds = new client.Histogram({
  name: 'http_request_duration_seconds',
  help: 'HTTP request duration in seconds',
  labelNames: ['method', 'path', 'status'],
  buckets: [0.01, 0.05, 0.1, 0.5, 1, 2, 5, 10],
  registers: [register]
});

const activeConnections = new client.Gauge({
  name: 'active_connections',
  help: 'Number of active connections',
  registers: [register]
});

// Middleware to collect metrics
export const metricsMiddleware = (req: Request, res: Response, next: NextFunction) => {
  const start = Date.now();

  activeConnections.inc();

  res.on('finish', () => {
    const duration = (Date.now() - start) / 1000;

    httpRequestsTotal.inc({
      method: req.method,
      path: req.route?.path || 'unknown',
      status: res.statusCode
    });

    httpRequestDurationSeconds.observe(
      {
        method: req.method,
        path: req.route?.path || 'unknown',
        status: res.statusCode
      },
      duration
    );

    activeConnections.dec();
  });

  next();
};

// Metrics endpoint
export const metricsEndpoint = async (req: Request, res: Response) => {
  res.set('Content-Type', register.contentType);
  res.end(await register.metrics());
};

```

### 5.3 Health Checks

```tsx
// healthCheck.ts
import { Request, Response } from 'express';
import { redisClient } from '../services/redisClient';
import { routes } from '../routes/routeConfig';
import { Logger } from '../utils/logger';
import { HttpClient } from '../utils/httpClient';

interface HealthStatus {
  status: 'healthy' | 'degraded' | 'unhealthy';
  version: string;
  timestamp: string;
  components: {
    redis: ComponentStatus;
    services: Record<string, ComponentStatus>;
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

const httpClient = new HttpClient({ timeout: 5000 });

export const healthCheck = async (req: Request, res: Response) => {
  try {
    // Basic health check endpoint - publicly accessible
    if (req.path === '/health') {
      return res.status(200).json({
        status: 'healthy',
        service: 'api-gateway',
        timestamp: new Date().toISOString(),
        version: process.env.VERSION || '1.0.0'
      });
    }

    // Detailed health check - requires authentication
    const health: HealthStatus = {
      status: 'healthy',
      version: process.env.VERSION || '1.0.0',
      timestamp: new Date().toISOString(),
      components: {
        redis: await checkRedisHealth(),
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
    const componentStatuses = [
      health.components.redis,
      ...Object.values(health.components.services)
    ];

    if (componentStatuses.some(c => c.status === 'unhealthy')) {
      health.status = 'unhealthy';
    } else if (componentStatuses.some(c => c.status === 'degraded')) {
      health.status = 'degraded';
    }

    // Return appropriate status code
    const statusCode = health.status === 'healthy' ? 200 :
                       health.status === 'degraded' ? 200 : 503;

    return res.status(statusCode).json(health);
  } catch (error) {
    Logger.error('Health check failed', { error: error.message });

    return res.status(500).json({
      status: 'unhealthy',
      timestamp: new Date().toISOString(),
      error: 'Health check failed'
    });
  }
};

async function checkRedisHealth(): Promise<ComponentStatus> {
  try {
    // Check Redis connection
    const ping = await redisClient.ping();

    return {
      status: ping === 'PONG' ? 'healthy' : 'degraded',
      lastChecked: new Date().toISOString()
    };
  } catch (error) {
    Logger.error('Redis health check failed', { error: error.message });

    return {
      status: 'unhealthy',
      message: 'Failed to connect to Redis',
      lastChecked: new Date().toISOString()
    };
  }
}

async function checkServiceHealth(): Promise<Record<string, ComponentStatus>> {
  const serviceHealth: Record<string, ComponentStatus> = {};

  // Get unique services from routes
  const uniqueServices = [...new Set(routes.map(r => r.service))];

  // Check each service
  for (const service of uniqueServices) {
    try {
      const serviceName = service.split('.')[0];
      const healthUrl = `http://${service}/health`;

      const response = await httpClient.get(healthUrl, { timeout: 2000 });

      serviceHealth[serviceName] = {
        status: response.data?.status === 'ok' ? 'healthy' : 'degraded',
        lastChecked: new Date().toISOString()
      };
    } catch (error) {
      serviceHealth[service.split('.')[0]] = {
        status: 'unhealthy',
        message: `Failed to reach service: ${error.message}`,
        lastChecked: new Date().toISOString()
      };
    }
  }

  return serviceHealth;
}

```

## 6. Error Handling

### 6.1 Error Classification

```tsx
// errors.ts
export enum ErrorCode {
  // Validation Errors (1000-1999)
  VALIDATION_ERROR = 1001,
  INVALID_REQUEST = 1002,
  SCHEMA_ERROR = 1003,

  // Gateway Errors (2000-2999)
  ROUTING_ERROR = 2001,
  REQUEST_TIMEOUT = 2002,
  SERVICE_UNAVAILABLE = 2003,
  CIRCUIT_OPEN = 2004,

  // Security Errors (3000-3999)
  AUTHENTICATION_ERROR = 3001,
  AUTHORIZATION_ERROR = 3002,
  TOKEN_VALIDATION_ERROR = 3003,
  RATE_LIMIT_EXCEEDED = 3004,

  // Integration Errors (4000-4999)
  DEPENDENCY_ERROR = 4001,
  INTEGRATION_ERROR = 4002,

  // System Errors (5000-5999)
  CONFIGURATION_ERROR = 5001,
  RUNTIME_ERROR = 5002,

  // Unknown Error
  UNKNOWN_ERROR = 9999
}

// Map error codes to HTTP status codes
export const ErrorHttpStatusMap: Record<ErrorCode, number> = {
  [ErrorCode.VALIDATION_ERROR]: 400,
  [ErrorCode.INVALID_REQUEST]: 400,
  [ErrorCode.SCHEMA_ERROR]: 400,

  [ErrorCode.ROUTING_ERROR]: 404,
  [ErrorCode.REQUEST_TIMEOUT]: 504,
  [ErrorCode.SERVICE_UNAVAILABLE]: 503,
  [ErrorCode.CIRCUIT_OPEN]: 503,

  [ErrorCode.AUTHENTICATION_ERROR]: 401,
  [ErrorCode.AUTHORIZATION_ERROR]: 403,
  [ErrorCode.TOKEN_VALIDATION_ERROR]: 401,
  [ErrorCode.RATE_LIMIT_EXCEEDED]: 429,

  [ErrorCode.DEPENDENCY_ERROR]: 502,
  [ErrorCode.INTEGRATION_ERROR]: 502,

  [ErrorCode.CONFIGURATION_ERROR]: 500,
  [ErrorCode.RUNTIME_ERROR]: 500,

  [ErrorCode.UNKNOWN_ERROR]: 500
};

export class BirdDogError extends Error {
  code: ErrorCode;
  context?: Record<string, any>;
  originalError?: Error;
  httpStatus: number;

  constructor(
    code: ErrorCode,
    message: string,
    options?: {
      context?: Record<string, any>;
      originalError?: Error | unknown;
    }
  ) {
    super(message);
    this.name = 'BirdDogError';
    this.code = code;
    this.context = options?.context;

    // Store original error if provided
    if (options?.originalError instanceof Error) {
      this.originalError = options.originalError;
    }

    // Map error code to HTTP status
    this.httpStatus = ErrorHttpStatusMap[code] || 500;

    // Capture stack trace
    Error.captureStackTrace(this, this.constructor);
  }

  toJSON(): Record<string, any> {
    return {
      success: false,
      code: this.code,
      message: this.message,
      status: this.httpStatus,
      timestamp: new Date().toISOString(),
      ...(this.context && { context: this.context })
    };
  }
}

```

### 6.2 Error Handling Middleware

```tsx
// errorMiddleware.ts
import { Request, Response, NextFunction } from 'express';
import { BirdDogError, ErrorCode } from '../utils/errors';
import { Logger } from '../utils/logger';

export const errorMiddleware = (
  error: Error,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  // Log the error
  Logger.error('Request error', {
    path: req.path,
    method: req.method,
    error: error.message,
    stack: error.stack
  });

  // Check if it's our custom error type
  if (error instanceof BirdDogError) {
    return res.status(error.httpStatus).json(error.toJSON());
  }

  // Handle specific known error types
  if (error.name === 'SyntaxError') {
    const badRequestError = new BirdDogError(
      ErrorCode.VALIDATION_ERROR,
      'Invalid JSON in request body',
      { originalError: error }
    );

    return res.status(400).json(badRequestError.toJSON());
  }

  if (error.name === 'URIError') {
    const badRequestError = new BirdDogError(
      ErrorCode.VALIDATION_ERROR,
      'Invalid URI in request',
      { originalError: error }
    );

    return res.status(400).json(badRequestError.toJSON());
  }

  // Handle timeout errors
  if (error.name === 'TimeoutError' || error.message?.includes('timeout')) {
    const timeoutError = new BirdDogError(
      ErrorCode.REQUEST_TIMEOUT,
      'Request to service timed out',
      { originalError: error }
    );

    return res.status(504).json(timeoutError.toJSON());
  }

  // Generic error handler for unhandled errors
  const genericError = new BirdDogError(
    ErrorCode.UNKNOWN_ERROR,
    'An unexpected error occurred',
    { originalError: error }
  );

  return res.status(500).json(genericError.toJSON());
};

```

## 7. API Documentation

### 7.1 OpenAPI Specification

```tsx
// openApiGenerator.ts
import { OpenAPIObject, PathItemObject, OperationObject } from 'openapi3-ts';
import { routes, RouteConfig } from '../routes/routeConfig';
import { config } from '../config';

export function generateOpenApiSpec(): OpenAPIObject {
  const spec: OpenAPIObject = {
    openapi: '3.0.0',
    info: {
      title: 'BirdDog API',
      version: '1.0.0',
      description: 'API for BirdDog platform'
    },
    servers: [
      {
        url: `https://api.${config.domain}`,
        description: 'Production API'
      },
      {
        url: `https://api.staging.${config.domain}`,
        description: 'Staging API'
      }
    ],
    paths: {},
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT'
        }
      },
      schemas: {
        Error: {
          type: 'object',
          properties: {
            success: {
              type: 'boolean',
              example: false
            },
            code: {
              type: 'integer',
              example: 3001
            },
            message: {
              type: 'string',
              example: 'Authentication required'
            },
            status: {
              type: 'integer',
              example: 401
            },
            timestamp: {
              type: 'string',
              format: 'date-time',
              example: '2025-03-20T12:34:56.789Z'
            }
          }
        }
      }
    }
  };

  // Generate paths from routes
  for (const route of routes) {
    const pathPattern = route.path.replace('/*', '');

    const pathItem: PathItemObject = spec.paths[pathPattern] || {};

    // Add operations (assuming all methods for simplicity)
    const methods = route.methods || ['get', 'post', 'put', 'delete'];

    for (const method of methods) {
      const operation: OperationObject = {
        summary: `${method.toUpperCase()} ${pathPattern}`,
        description: `${method.toUpperCase()} request to ${route.service}`,
        operationId: `${method}${pathPattern.replace(/\//g, '_')}`,
        responses: {
          '200': {
            description: 'Successful operation'
          },
          '401': {
            description: 'Unauthorized',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error'
                }
              }
            }
          },
          '403': {
            description: 'Forbidden',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error'
                }
              }
            }
          }
        }
      };

      // Add security requirement if authentication is required
      if (route.authentication?.required) {
        operation.security = [{ bearerAuth: [] }];
      }

      pathItem[method] = operation;
    }

    spec.paths[pathPattern] = pathItem;
  }

  return spec;
}

```

### 7.2 Documentation Endpoints

```tsx
// docsRoutes.ts
import { Router } from 'express';
import swaggerUi from 'swagger-ui-express';
import { generateOpenApiSpec } from '../utils/openApiGenerator';

const router = Router();

// Generate OpenAPI spec
const openApiSpec = generateOpenApiSpec();

// Serve Swagger UI
router.use('/docs', swaggerUi.serve);
router.get('/docs', swaggerUi.setup(openApiSpec));

// Serve raw OpenAPI spec
router.get('/openapi.json', (req, res) => {
  res.json(openApiSpec);
});

export const docsRoutes = router;

```

## 8. Application Bootstrap

### 8.1 Application Setup

```tsx
// app.ts
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { json, urlencoded } from 'body-parser';
import { routes } from './routes/routeConfig';
import { authMiddleware } from './middleware/authMiddleware';
import { rateLimitMiddleware } from './middleware/rateLimitMiddleware';
import { routingMiddleware } from './middleware/routingMiddleware';
import { errorMiddleware } from './middleware/errorMiddleware';
import { requestLoggingMiddleware } from './utils/logger';
import { metricsMiddleware, metricsEndpoint } from './utils/metrics';
import { healthCheck } from './utils/healthCheck';
import { docsRoutes } from './routes/docsRoutes';
import { config } from './config';
import { Logger } from './utils/logger';

// Create Express app
const app = express();

// Apply global middleware
app.use(helmet());
app.use(cors());
app.use(json({ limit: '1mb' }));
app.use(urlencoded({ extended: true }));
app.use(requestLoggingMiddleware);
app.use(metricsMiddleware);

// Health check endpoints (no auth required)
app.get('/health', healthCheck);
app.get('/health/detailed', healthCheck);

// Metrics endpoint (internal access only)
app.get('/metrics', metricsEndpoint);

// API Documentation
app.use(docsRoutes);

// API Routes
routes.forEach(route => {
  const routePath = route.path.replace('/*', '');

  // Apply route-specific middleware
  const middleware = [
    route.authentication?.required ? authMiddleware(route) : (req, res, next) => next(),
    route.rateLimit ? rateLimitMiddleware(route) : (req, res, next) => next(),
    routingMiddleware
  ];

  // Register route handler
  app.use(routePath, middleware);
});

// Error handling middleware
app.use(errorMiddleware);

// Start the server
const PORT = config.port || 3000;

app.listen(PORT, () => {
  Logger.info(`API Gateway started on port ${PORT}`);
  Logger.info(`Environment: ${config.environment}`);
  Logger.info(`Documentation available at: http://localhost:${PORT}/docs`);
});

// Handle graceful shutdown
process.on('SIGTERM', () => {
  Logger.info('SIGTERM received, shutting down gracefully');
  // Close server and other connections
  process.exit(0);
});

export default app;

```

### 8.2 Configuration Management

```tsx
// config.ts
interface AppConfig {
  environment: string;
  port: number;
  domain: string;
  auth0: {
    domain: string;
    audience: string;
  };
  redis: {
    host: string;
    port: number;
    password?: string;
  };
}

// Load environment variables
const environment = process.env.NODE_ENV || 'development';

// Base configuration
const baseConfig: AppConfig = {
  environment,
  port: parseInt(process.env.PORT || '3000', 10),
  domain: process.env.DOMAIN || 'birddogit.com',
  auth0: {
    domain: process.env.AUTH0_DOMAIN || 'birddog.us.auth0.com',
    audience: process.env.AUTH0_AUDIENCE || 'https://api.birddogit.com'
  },
  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379', 10),
    password: process.env.REDIS_PASSWORD
  }
};

// Environment-specific configurations
const environmentConfigs: Record<string, Partial<AppConfig>> = {
  development: {
    // Development overrides
  },
  test: {
    // Test overrides
    redis: {
      host: 'localhost',
      port: 6379
    }
  },
  production: {
    // Production overrides
  }
};

// Merge configurations
export const config: AppConfig = {
  ...baseConfig,
  ...(environmentConfigs[environment] || {})
};

```

## 9. Deployment Architecture

### 9.1 Kubernetes Deployment

```yaml
# gateway-deployment.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: api-gateway
  namespace: birddog-gateway
spec:
  replicas: 3
  selector:
    matchLabels:
      app: api-gateway
  template:
    metadata:
      labels:
        app: api-gateway
    spec:
      containers:
      - name: api-gateway
        image: gcr.io/birddog/api-gateway:1.0.0
        ports:
        - containerPort: 3000
        env:
        - name: NODE_ENV
          value: "production"
        - name: PORT
          value: "3000"
        - name: DOMAIN
          value: "birddogit.com"
        - name: AUTH0_DOMAIN
          valueFrom:
            secretKeyRef:
              name: auth-secrets
              key: auth0-domain
        - name: AUTH0_AUDIENCE
          valueFrom:
            secretKeyRef:
              name: auth-secrets
              key: auth0-audience
        - name: REDIS_HOST
          value: "gateway-redis"
        - name: REDIS_PORT
          value: "6379"
        - name: REDIS_PASSWORD
          valueFrom:
            secretKeyRef:
              name: redis-secrets
              key: redis-password
        resources:
          requests:
            memory: "256Mi"
            cpu: "100m"
          limits:
            memory: "512Mi"
            cpu: "200m"
        readinessProbe:
          httpGet:
            path: /health
            port: 3000
          initialDelaySeconds: 5
          periodSeconds: 10
        livenessProbe:
          httpGet:
            path: /health
            port: 3000
          initialDelaySeconds: 15
          periodSeconds: 20
---
apiVersion: v1
kind: Service
metadata:
  name: api-gateway
  namespace: birddog-gateway
spec:
  selector:
    app: api-gateway
  ports:
  - port: 80
    targetPort: 3000
  type: ClusterIP
---
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: api-gateway-ingress
  namespace: birddog-gateway
  annotations:
    kubernetes.io/ingress.class: "gce"
    kubernetes.io/ingress.global-static-ip-name: "birddog-api-ip"
    networking.gke.io/managed-certificates: "birddog-api-cert"
spec:
  rules:
  - host: api.birddogit.com
    http:
      paths:
      - path: /
        pathType: Prefix
        backend:
          service:
            name: api-gateway
            port:
              number: 80

```

### 9.2 Redis Deployment

```yaml
# redis-deployment.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: gateway-redis
  namespace: birddog-gateway
spec:
  replicas: 1  # Consider redis cluster for production
  selector:
    matchLabels:
      app: gateway-redis
  template:
    metadata:
      labels:
        app: gateway-redis
    spec:
      containers:
      - name: redis
        image: redis:6.2-alpine
        command: ["redis-server", "--requirepass", "$(REDIS_PASSWORD)"]
        ports:
        - containerPort: 6379
        env:
        - name: REDIS_PASSWORD
          valueFrom:
            secretKeyRef:
              name: redis-secrets
              key: redis-password
        resources:
          requests:
            memory: "256Mi"
            cpu: "100m"
          limits:
            memory: "512Mi"
            cpu: "200m"
        volumeMounts:
        - name: redis-data
          mountPath: /data
      volumes:
      - name: redis-data
        emptyDir: {}  # Consider persistent volume for production
---
apiVersion: v1
kind: Service
metadata:
  name: gateway-redis
  namespace: birddog-gateway
spec:
  selector:
    app: gateway-redis
  ports:
  - port: 6379
    targetPort: 6379
  type: ClusterIP

```

## 10. Integration Plan with Existing Services

### 10.1 Java Backend Integration

The API Gateway will integrate with the existing Java Backend through these patterns:

1. **Request Routing**:
    - All requests to `/api/v1/marketplace/*` and `/api/v1/landowner/*` will be routed to the Java Backend
    - The Gateway will preserve all required headers and query parameters
2. **Authentication Integration**:
    - The Gateway will validate JWT tokens and forward authenticated requests to the Java Backend
    - For endpoints requiring specific permissions, the Gateway will check scopes before routing
3. **Event Publishing**:
    - The Java Backend will publish events to the Event Pipeline through the Gateway
    - All event requests will include proper authentication credentials

### 10.2 Authentication Service Integration

The Gateway will integrate with the Authentication Service in these ways:

1. **Token Validation**:
    - The Gateway will use the Auth0 JWKs to validate token signatures locally
    - Redis will be used to cache validation results for performance
2. **Authentication Flow**:
    - Authentication requests will be routed to the Auth0 Adapter
    - The Gateway will not modify authentication requests or responses
3. **Shared Sessions**:
    - Redis will be used to store shared session data
    - The Gateway and Auth Service will use consistent session handling

### 10.3 Event Pipeline Integration

The Gateway will integrate with the Event Pipeline through:

1. **Event Submission**:
    - All event submission requests will be routed to the Event Pipeline
    - The Gateway will enforce authentication and rate limiting for events
2. **Batch Processing**:
    - Large batch requests will be allowed with appropriate timeout settings
    - The Gateway will handle long-running event processing requests

## 11. Implementation Roadmap

### 11.1 Phase 1: Core Gateway (Weeks 1-2)

- Set up base Express application
- Implement routing middleware
- Configure authentication integration with Auth0
- Set up monitoring and logging basics
- Deploy initial version to development environment

### 11.2 Phase 2: Security & Observability (Weeks 3-4)

- Implement comprehensive rate limiting
- Add circuit breaker pattern
- Set up detailed logging and metrics
- Configure health checks and alerting
- Deploy to staging environment with security testing

### 11.3 Phase 3: Developer Experience & Documentation (Weeks 5-6)

- Generate OpenAPI specifications
- Set up Swagger UI for documentation
- Create developer portal basics
- Implement SDK generation
- Deploy to production with comprehensive documentation

## 12. Conclusion

This technical architecture provides a comprehensive plan for implementing BirdDog's API Gateway using Node.js/TypeScript. The design follows cloud-native principles, ensuring scalability, security, and maintainability while aligning with the existing Authentication Service and Event Pipeline architectures.

The Gateway will serve as the unified entry point for all client interactions, providing consistent authentication, monitoring, and routing across BirdDog's growing microservices ecosystem.