# Local Development

This guide provides instructions for setting up and working with the BirdDog API Gateway in a local development environment.

## Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js**: v18 or later
- **npm**: v9 or later
- **Redis**: v6.2 or later (optional for local development, but recommended)
- **Git**: Latest version

## Getting Started

### 1. Clone the Repository

```bash
git clone <repository-url>
cd birddog-api-gateway
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables and Credentials

The API Gateway uses a multi-tier configuration system that combines:

1. Environment-specific configuration files
2. Environment variables for operational settings
3. Development credentials for sensitive data

#### 3.1 Environment Variables

```bash
cp .env.example .env
```

Edit the `.env` file with appropriate values for your local environment:

```
# Server Configuration
NODE_ENV=development
PORT=3000
DOMAIN=localhost

# Auth0 Configuration
AUTH0_DOMAIN=your-auth0-domain.auth0.com
AUTH0_AUDIENCE=your-api-audience

# Redis Configuration
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=
REDIS_POOL_SIZE=10

# Rate Limiting
RATE_LIMIT_ENABLED=true
RATE_LIMIT_DEFAULT_RPM=60
RATE_LIMIT_DEFAULT_BURST=10

# Circuit Breaker
CIRCUIT_BREAKER_ENABLED=true
CIRCUIT_BREAKER_FAILURE_THRESHOLD=5
CIRCUIT_BREAKER_RESET_TIMEOUT=30000
CIRCUIT_BREAKER_HALF_OPEN_REQUESTS=3

# Logging
LOG_LEVEL=debug

# Admin API
ADMIN_API_KEY=development-key
```

#### 3.2 Development Credentials

For sensitive configuration that shouldn't be stored in environment variables, use the development credentials system:

```bash
npm run setup-dev
```

This creates a `config/development-credentials.json` file (gitignored) that you can edit:

```json
{
  "auth0": {
    "domain": "your-auth0-domain.auth0.com",
    "audience": "your-api-audience",
    "clientId": "your-client-id",
    "clientSecret": "your-client-secret"
  },
  "redis": {
    "host": "localhost",
    "port": 6379,
    "password": "your-password-if-needed"
  }
}
```

The configuration system will automatically merge values from:
1. Base environment config (dev/test/prod)
2. Environment variables
3. Development credentials (if present)

> **Note**: When using Docker Compose, the API Gateway will automatically generate the credentials file from environment variables defined in the `.env` file and Docker Compose configuration.

### 4. Start Redis (Optional but Recommended)

Redis is used for rate limiting, circuit breaker state management, and other features. While the API Gateway can run without Redis in development mode (with limited functionality), it's recommended to have Redis available.

If you have Redis installed locally:

```bash
redis-server
```

Alternatively, you can use Docker:

```bash
docker run -d -p 6379:6379 --name gateway-redis redis:6.2-alpine
```

> Note: If Redis is unavailable in development mode, rate limiting and circuit breaker features will be automatically disabled with a warning log. This allows for basic development without requiring Redis.

### 5. Set Up Development Credentials

```bash
npm run setup-dev
```

Edit the generated `config/development-credentials.json` file with appropriate values for your local development.

### 6. Start the Development Server

```bash
npm run start:dev
```

This will start the server with hot-reloading enabled. The server will be available at http://localhost:3000 (or the port specified in your .env file).

## Using Docker for Development

If you prefer to use Docker for development, follow these steps:

1. Create a `.env` file from the template:

```bash
cp .env.example .env
```

2. Edit the `.env` file with appropriate values. Make sure to set the following required variables:

```
# Auth0 Settings
AUTH0_DOMAIN=your-auth0-domain.auth0.com
AUTH0_AUDIENCE=your-audience

# Redis Settings
REDIS_HOST=redis
```

3. Start the Docker containers:

```bash
docker-compose up
```

This will start:
- The API Gateway on port 3000
- Redis on port 6379
- Mock services for auth and events

The Docker setup will automatically generate a `config/development-credentials.json` file based on your environment variables in the `.env` file. This enables seamless development without manually creating credential files.

### Troubleshooting Docker Setup

If you encounter issues with the Docker setup:

1. Check your `.env` file has all required variables
2. Ensure Redis container is running: `docker ps | grep redis`
3. View logs for specific containers: `docker-compose logs api-gateway`
4. Rebuild containers after significant changes: `docker-compose build --no-cache`

## Development Workflow

### Running Tests

```bash
# Run all tests
npm test

# Run tests with coverage
npm run test:coverage

# Run tests in watch mode
npm run test:watch
```

### Linting

```bash
# Lint code
npm run lint

# Fix linting issues automatically when possible
npm run lint -- --fix
```

### Type Checking

```bash
npm run typecheck
```

### Building for Production

```bash
npm run build
```

This will compile TypeScript to JavaScript in the `dist` directory.

## Working with Routes

The API Gateway uses a declarative route configuration system. To add a new route:

1. Open the route configuration file at `src/routes/routeConfig.ts`
2. Add a new route object to the `routes` array:

```typescript
{
  path: '/api/v1/your-service/*',
  service: 'your-service.namespace.svc.cluster.local',
  port: 80,
  timeout: 10000,
  authentication: {
    required: true,
    scopes: ['your-service:access']
  },
  rateLimit: {
    requestsPerMinute: 60,
    burstSize: 10
  },
  circuitBreaker: {
    enabled: true,
    failureThreshold: 5,
    resetTimeout: 30000,
    halfOpenRequests: 3
  }
}
```

## Resilience Features

### Rate Limiting

Rate limiting is configured per route with the following parameters:

- `requestsPerMinute`: Maximum number of requests allowed per minute
- `burstSize`: Maximum burst size allowed

You can monitor rate limiting activity through the `/admin/rate-limits` endpoint (requires admin API key).

### Circuit Breaker Pattern

The circuit breaker pattern prevents cascading failures by temporarily blocking requests to failing services. Configuration options include:

- `enabled`: Enable/disable circuit breaker for specific routes
- `failureThreshold`: Number of failures before opening the circuit
- `resetTimeout`: Time in milliseconds to wait before transitioning to half-open state
- `halfOpenRequests`: Number of successful requests needed to close the circuit

You can monitor circuit breaker states through the `/admin/circuit-breakers` endpoint and manually reset circuits with a POST to `/admin/circuit-breakers/{service}/reset` (both require admin API key).

## Redis Connection Pooling

The gateway uses a connection pool to efficiently manage Redis connections. The pool size can be configured through the `REDIS_POOL_SIZE` environment variable (default: 10).

Redis connection status can be monitored through the `/admin/redis` endpoint (requires admin API key).

## Debugging

### VS Code Configuration

Create a `.vscode/launch.json` file with the following configuration:

```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "type": "node",
      "request": "launch",
      "name": "Debug API Gateway",
      "skipFiles": ["<node_internals>/**"],
      "program": "${workspaceFolder}/node_modules/ts-node-dev/lib/bin.js",
      "args": ["--respawn", "--transpile-only", "src/app.ts"],
      "restart": true,
      "envFile": "${workspaceFolder}/.env",
      "console": "integratedTerminal"
    }
  ]
}
```

### Debug Logs

Set `LOG_LEVEL=debug` in your `.env` file to see detailed logs during development.

## Testing with Services

### Using Mock Services

For local development, you might want to use mock services instead of connecting to real microservices:

1. Start the mock services (if available):

```bash
npm run mocks
```

2. Update your `.env` file to point to these mock services:

```
# Mock Service Configuration
USE_MOCK_SERVICES=true
MOCK_AUTH_SERVICE_URL=http://localhost:3001
MOCK_EVENT_SERVICE_URL=http://localhost:3002
```

### Connecting to a Local Auth Service

For more advanced local development, you can connect the API Gateway to a locally running instance of the birddog-auth service. This approach allows you to test with the actual auth service implementation rather than mocks.

> There is a temporary guide available in the repository for the development team: `docs/local-auth-service.md`. This guide includes detailed instructions for different setup options, but it's temporarily excluded from version control for internal use only.

## Admin Endpoints

The following admin endpoints are available for monitoring and management:

- `/health`: Basic health check (public)
- `/health/detailed`: Detailed health check (public)
- `/metrics`: Prometheus metrics (admin auth required)
- `/admin/rate-limits`: Rate limiting statistics (admin auth required)
- `/admin/circuit-breakers`: Circuit breaker states (admin auth required)
- `/admin/redis`: Redis connection pool stats (admin auth required)

To access protected admin endpoints, include the header `X-Admin-API-Key` with the value from your `.env` file.

## Documentation

API documentation is automatically generated and available at:

```
http://localhost:3000/docs
```

## Troubleshooting

### Common Issues

#### Redis Connection Errors

- Verify Redis is running: `redis-cli ping`
- Check your Redis connection settings in `.env`
- Ensure no firewall is blocking the Redis port
- In development mode, the gateway will continue to function even if Redis is unavailable, but with limited functionality

#### Authorization Issues

- Verify your Auth0 configuration in `.env`
- Check that your JWT is valid and has the required scopes
- Make sure your test tokens haven't expired

#### Service Discovery Problems

- For local development, your routes might need to use `localhost` instead of service DNS names
- Verify the services you're trying to connect to are running
- Check port configurations for services

#### Circuit Breaker Tripping Frequently

- Increase the `failureThreshold` for the affected route
- Increase the `resetTimeout` to give the service more time to recover
- Check the service logs for errors that might be causing the failures
- Use the admin endpoint `/admin/circuit-breakers/{service}/reset` to manually reset a circuit