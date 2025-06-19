# BirdDog Auth Adapter Service

This service acts as an adapter between Auth0 and BirdDog's core services, providing:

- Token verification and validation
- Role-based access control
- Permission checking
- Integration with Auth0 as the identity provider

## Architecture

This service is part of BirdDog's authentication microservice architecture, as described in the architecture document. It serves as the bridge between Auth0 and BirdDog's core services.

## Development

For detailed information on local development setup, workflows, and best practices, please refer to our [Local Development Guide](docs/local-development.md).

### Prerequisites

- Node.js 18+
- Redis (for caching)
- Auth0 tenant
- Docker and Docker Compose (optional)

### GitHub Packages Authentication (Required)

This project uses the `@birddog-adventures/shared-redis` package from GitHub Packages, which requires authentication:

1. **Create a GitHub Personal Access Token**:
   - Go to GitHub → Settings → Developer settings → Personal access tokens → Tokens (classic)
   - Generate a new token with the `read:packages` scope
   - **Note:** Store this token securely, as you won't be able to see it again

2. **For Local Development**:
   - Add this token to your `.npmrc` file:
     ```
     //npm.pkg.github.com/:_authToken=YOUR_GITHUB_TOKEN
     @birddog-adventures:registry=https://npm.pkg.github.com
     ```
   - Run `npm install` to install dependencies

3. **For Docker Builds**:
   - You **must** provide your GitHub token via the `NPM_TOKEN` environment variable:
     ```bash
     NPM_TOKEN=your_github_token docker compose up --build
     ```
   - Or export it first:
     ```bash
     export NPM_TOKEN=your_github_token
     make docker-up-build
     ```

> **Important**: Docker builds will fail without the `NPM_TOKEN` environment variable.

### Quick Start

1. Clone the repository
2. Copy the example environment file:
   ```bash
   cp .env.example .env
   ```
3. Update environment variables in `.env`
4. Install dependencies:
   ```bash
   npm install
   ```
5. Start the service:
   ```bash
   npm run dev
   ```
   
   Or with Docker:
   ```bash
   # Set your GitHub token first (needed to prepare dependencies)
   export NPM_TOKEN=your_github_token
   
   # Build and start containers
   make docker-up-build
   
   # Or use separate steps
   make docker-prep   # Installs dependencies including private packages from GitHub
   make docker-build  # Builds the Docker image
   make docker-up     # Starts the containers
   ```
   
   > **Note:** This project requires Docker Compose V2 and a GitHub token for accessing private packages during the preparation step.

See the [Local Development Guide](docs/local-development.md) for complete instructions.

## API Endpoints

For a complete API reference, see the [API Documentation](docs/API.md).

### Verify Token

```
GET /auth/verify
Authorization: Bearer {jwt_token}
```

Verifies a JWT token and returns the user information.

### Token Refresh

```
POST /auth/refresh
Content-Type: application/json

{
  "refresh_token": "your-refresh-token"
}
```

Refreshes an access token using a refresh token.

### Token Exchange

```
POST /auth/token
Content-Type: application/json

{
  "code": "authorization-code",
  "redirect_uri": "https://your-app.com/callback"
}
```

Exchanges an authorization code for access and refresh tokens.

### Check Permission

```
POST /auth/check-permission
Authorization: Bearer {jwt_token}
Content-Type: application/json

{
  "resource": "property",
  "resourceId": "prop_123456",
  "action": "read"
}
```

Checks if the authenticated user has permission to perform the specified action on the resource.

### Health Check

```
GET /health
```

Returns the health status of the service.

## Client Integration

For detailed information on integrating client applications with this service, please refer to our [Client Integration Guide](docs/client-integration.md).

## Testing

### Unit Tests

Run unit tests:

```bash
npm test
```

Generate coverage report:

```bash
npm run test:coverage
```

### API Testing with Postman

We provide comprehensive Postman collections and environments for testing the Auth API:

- [Postman Testing Guide](docs/postman-testing.md)
- [Postman Collection](postman/birddog-auth-collection.json)
- [Environment Templates](postman/)

This allows you to easily test authentication flows, token validation, and permission checks across all environments.

### Test Coverage

The service has excellent test coverage with the following metrics:

| Metric     | Coverage | Target |
|------------|----------|--------|
| Statements | 87.5%    | 80%    |
| Branches   | 74.9%    | 69.9%  |
| Functions  | 87.6%    | 80%    |
| Lines      | 87.5%    | 80%    |

All key services, including auth0Service, jwtMiddleware, and permissionCacheService, have comprehensive tests covering both happy paths and error handling cases.

For detailed test coverage information, see [Test Coverage Summary](docs/test-coverage-summary.md).

## Caching

The service fully implements the `@birddog-adventures/shared-redis` package for caching:
- JWT token validation results
- Permission check results
- Token refresh operations
- Token revocation across multiple instances

Performance features:
- Connection pooling with automatic recovery
- Resource-specific TTLs with dynamic adjustment
- Comprehensive metrics collection
- Advanced caching patterns with tags and pattern-based invalidation
- Circuit breaker support for improved resilience
- Exponential backoff with jitter for connection retries

Implementation highlights:
- Centralized SharedRedisService wrapper with full interface implementation
- Uses GitHub Packages for seamless dependency management
- Standardized Redis patterns across all BirdDog services
- Dedicated cache managers for permissions and tokens
- Comprehensive testing with complete mock implementations
- Type-safe interfaces for all Redis operations
- Complete migration from legacy Redis implementation to shared package

This reduces load on Auth0 and significantly improves response times, especially under high traffic conditions. The shared Redis implementation also enhances reliability and maintainability across the platform.

## Deployment Guide

### Environment Configuration

The service supports multiple deployment environments:

| Environment | Auth0 Tenant | GCP Project | API URL |
|-------------|--------------|------------|---------|
| Development | birddog-dev  | bd-dev-420020 | https://api-dev.birddogit.com |
| Staging     | birddog-staging | bd-staging-XXXXX | https://api-staging.birddogit.com |
| Production  | birddog | bd-prod-XXXXX | https://api.birddogit.com |

### GCP Deployment

#### 1. Build and Push Docker Image

```bash
# Set environment variables
export PROJECT_ID=bd-dev-420020  # For dev environment
export SERVICE_NAME=auth0-adapter
export VERSION=v1.0.0

# Build the Docker image
docker build -t gcr.io/$PROJECT_ID/$SERVICE_NAME:$VERSION .

# Push to Google Container Registry
docker push gcr.io/$PROJECT_ID/$SERVICE_NAME:$VERSION
```

#### 2. Deploy to GKE

```bash
# Set the correct GCP project
gcloud config set project $PROJECT_ID

# Apply Kubernetes configuration
kubectl apply -f kubernetes/deployment.yaml
kubectl apply -f kubernetes/service.yaml
```

#### 3. Environment-Specific Configuration

Create a Kubernetes ConfigMap and Secret for environment-specific configuration:

```bash
# Create ConfigMap for non-sensitive configuration
kubectl create configmap auth0-adapter-config \
  --from-literal=NODE_ENV=production \
  --from-literal=PORT=8080 \
  --from-literal=LOG_LEVEL=info \
  --from-literal=ALLOWED_ORIGINS=https://app-dev.birddogit.com \
  --from-literal=REDIS_POOL_SIZE=5

# Create Secret for sensitive configuration
kubectl create secret generic auth0-adapter-secrets \
  --from-literal=AUTH0_DOMAIN=birddog-dev.us.auth0.com \
  --from-literal=AUTH0_AUDIENCE=https://api-dev.birddogit.com
```

#### 4. CI/CD Integration

For automated deployment, see the `.github/workflows/` directory for GitHub Actions workflows or similar CI/CD configuration.

### Monitoring and Logging

- Logs are sent to GCP Cloud Logging
- Metrics are exposed for Prometheus collection
- Use GCP Cloud Monitoring dashboards to monitor service health

### Scaling and High Availability

The service is designed to be horizontally scalable. Configure the Kubernetes deployment with appropriate resource requests, limits, and replica counts based on the environment:

- Development: 1-2 replicas
- Staging: 2-3 replicas
- Production: 3+ replicas with pod anti-affinity rules

For high availability:
- Deploy across multiple zones
- Configure appropriate health checks
- Set up autoscaling based on CPU and memory usage

## Security Features

- **Secrets Management**: All sensitive credentials are stored securely using a dedicated secrets manager that supports:
  - Environment-specific credentials files
  - Fallback to environment variables
  - Secure handling of Auth0 and Redis credentials

- **Secure Redis**: Redis connections are protected with:
  - Username/password authentication
  - Optional TLS encryption
  - Secure URL handling to prevent credential leakage

- **JWT Security**: Enhanced token validation with robust error handling:
  - RS256 asymmetric signing with JWKS endpoint monitoring
  - Comprehensive validation with audience, issuer, and lifetime checks
  - Smart caching with token-specific TTLs
  - Proactive health checks and fallback mechanisms
  - Token revocation support

- **API Security**:
  - All API endpoints require valid JWT tokens except `/health` and `/metrics`
  - Health and metrics endpoints do not expose sensitive information
  - Custom error handling with standardized error responses
  - Clear error codes and descriptions for better client debugging

- **Error Handling**:
  - Comprehensive error class hierarchy with proper inheritance
  - Consistent error serialization and response formatting
  - Specialized error types (Auth0Error, ValidationError, etc.)
  - Centralized error handling middleware

- **Deployment Security**:
  - Kubernetes secrets for all sensitive configuration
  - Proper RBAC for accessing secrets
  - Environment-specific credential management

## Production Readiness

The service is actively working toward production readiness with the following completed milestones:

- **TypeScript Migration**: Fully converted from JavaScript to TypeScript for improved type safety
- **TypeScript-aware CI/CD**: Updated CI/CD pipelines with TypeScript builds, linting, and type checking
- **Comprehensive Test Coverage**: Exceeding all target thresholds (see [Test Coverage Summary](docs/test-coverage-summary.md))
- **Custom Error Classes**: Implemented a robust error handling system with specialized error types
- **Token Refresh Handling**: Added complete support for token refresh and authorization code exchange
- **Advanced Permission Caching**: Implemented resource-specific caching with invalidation APIs
- **Secure Redis Connections**: Added TLS support and credential management
- **Detailed Metrics**: Implemented comprehensive Prometheus-compatible metrics
- **Pre-production Checklist**: Created a thorough [Pre-production Checklist](docs/pre-production-checklist.md) covering security, performance, configuration, monitoring, and operational readiness

For complete details on the current status and roadmap, see [Production Readiness](docs/production-readiness.md) and [Technical Debt Register](docs/technical-debt.md).