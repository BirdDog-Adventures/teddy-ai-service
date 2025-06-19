# BirdDog API Gateway

The BirdDog API Gateway serves as the unified entry point for all client interactions with BirdDog's microservices, providing a central point for routing, security enforcement, monitoring, and cross-cutting concerns.

## Features

- **Unified Routing**: Centralized routing to appropriate microservices
- **Authentication & Authorization**: JWT validation with Auth0 integration
- **Rate Limiting & Traffic Management**: Protection against abuse
- **Monitoring & Observability**: Comprehensive visibility into API traffic
- **Developer Experience**: OpenAPI documentation and client SDKs
- **Cross-Cutting Concerns**: Common functionality across all services

## Documentation

- [Local Development](docs/local-development.md) - Setting up a local development environment
- [Architecture](docs/Architecture.md) - Technical architecture overview
- [Configuration](docs/configuration.md) - Configuration system and environment management
- [Routing](docs/routing.md) - Details of the routing system
- [Security](docs/security.md) - Security design and implementation
- [Deployment](docs/deployment.md) - Deployment process for different environments
- [Load Testing](docs/load-testing.md) - Load testing methodology and tools
- [Roadmap](docs/roadmap.md) - Development roadmap and timeline
- [Technical Debt](docs/technical-debt.md) - Known technical debt items
- [Architectural Decisions](docs/architectural-decisions.md) - Record of architectural decisions
- [Monitoring](docs/monitoring.md) - Monitoring and observability system

## Getting Started

### Prerequisites

- Node.js (v18 or higher)
- npm or yarn
- Redis (for caching, rate limiting, etc.)

### Installation

1. Clone the repository
   ```
   git clone <repository-url>
   cd birddog-api-gateway
   ```

2. Install dependencies
   ```
   npm install
   ```

3. Set up development credentials
   ```
   npm run setup-dev
   # Edit development-credentials.json with your credentials
   ```

4. Start development server
   ```
   npm run start:dev
   ```

### Using Docker

```
# Configure environment variables
cp .env.example .env
# Edit .env with appropriate values

# Start all services with Docker Compose
docker-compose up

# Or build and run just the API Gateway
docker build -t birddog-api-gateway -f Dockerfile.dev .
docker run -p 3000:3000 birddog-api-gateway
```

When using Docker, the API Gateway will automatically generate development credentials from your environment variables.

### Starting Monitoring Stack

```
# Start the monitoring stack (Prometheus, Grafana, Loki)
cd monitoring
docker-compose up -d

# Access dashboards
# Prometheus: http://localhost:9090
# Grafana: http://localhost:3000 (admin/admin)
```

## Project Structure

```
birddog-api-gateway/
├── docs/                # Documentation
├── kubernetes/          # Kubernetes deployment manifests
├── mocks/               # Mock services for development
├── monitoring/          # Monitoring configuration (Prometheus, Grafana)
│   ├── grafana/         # Grafana dashboards and configuration
│   ├── prometheus/      # Prometheus configuration and alerts
│   ├── promtail/        # Log collection configuration
│   └── docker-compose.yml # Monitoring stack deployment
├── src/                 # Source code
│   ├── config/          # Configuration management
│   ├── middleware/      # Express middleware
│   ├── routes/          # Route definitions
│   ├── services/        # Service implementations
│   ├── types/           # TypeScript type definitions
│   ├── utils/           # Utility functions
│   └── app.ts           # Application entry point
├── tests/               # Test files
│   ├── middleware/      # Middleware tests
│   ├── services/        # Service tests
│   └── utils/           # Utility tests
├── .env.example         # Environment variables template
├── docker-compose.yml   # Docker Compose configuration
├── Dockerfile           # Production Docker configuration
└── package.json         # Project metadata and dependencies
```

## Development Workflow

```
# Start development server with hot reload
npm run start:dev

# Run tests
npm test

# Run linting and type checking
npm run lint
npm run typecheck

# Build for production
npm run build

# Start production server (uses NODE_ENV=production)
npm run start:prod

# Load testing
npm run load-test            # Run default load test
npm run load-test:smoke      # Run smoke tests for all scenarios
npm run load-test:ci         # Run CI tests for all scenarios
```

## API Documentation

When the server is running, API documentation is available at:

```
http://localhost:3000/docs
```

## Health Check

```
# Basic health check
curl http://localhost:3000/health

# Detailed health check
curl http://localhost:3000/health/detailed

# Prometheus metrics
curl http://localhost:3000/metrics
```

## Contributing

See [local-development.md](docs/local-development.md) for details on the development workflow and contribution guidelines.

## License

Proprietary - All rights reserved