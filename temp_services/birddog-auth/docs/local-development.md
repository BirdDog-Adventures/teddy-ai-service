# Local Development Guide

This document provides guidelines and instructions for BirdDog developers working on the Auth Adapter service.

## Development Workflow

### Getting Started

1. Clone the repository:
   ```bash
   git clone <internal-repository-url>
   cd birddog-auth
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Set up your environment:
   ```bash
   cp .env.example .env
   ```
   
   Edit the `.env` file to configure your local development environment. Be sure to set the required security credentials for Redis and Auth0.

   Alternatively, you can use the credentials file approach:
   ```bash
   # Copy the example credentials file
   cp config/development-credentials.json.example config/development-credentials.json
   
   # Edit the file with your actual credentials
   nano config/development-credentials.json
   ```
   
   The credentials file should have this structure:
   ```json
   {
     "redis": {
       "username": "redisuser",
       "password": "your-secure-password",
       "tls": false,
       "poolSize": 5
     },
     "auth0": {
       "clientId": "your-auth0-client-id",
       "clientSecret": "your-auth0-client-secret"
     }
   }
   ```

4. Start the development server:
   ```bash
   npm run dev
   ```

### Code Structure

The project follows a modular structure:

- `/src` - Source code
  - `/middleware` - Express middleware
  - `/routes` - API routes
  - `/services` - Business logic
  - `/utils` - Utility functions
- `/config` - Configuration files
- `/tests` - Test files
- `/docs` - Documentation
- `/kubernetes` - Kubernetes deployment files

### Coding Standards

We follow these coding standards:

1. **ESLint**: We use ESLint to maintain code quality
   ```bash
   npm run lint
   ```

2. **Tests**: Write tests for new features and bug fixes
   ```bash
   npm test
   ```

3. **Documentation**: Update documentation when adding or changing features

4. **Commit Messages**: Follow conventional commit format:
   ```
   feat: add new permission checking functionality
   fix: resolve JWT validation issue with expired tokens
   docs: update deployment guide
   test: add tests for Redis caching
   refactor: improve error handling
   ```

## Development Process

1. **Create a Branch**: Create a new branch for your feature or bugfix
   ```bash
   git checkout -b feature/your-feature-name
   ```

2. **Make Changes**: Implement your changes with appropriate tests

3. **Run Tests**: Ensure all tests pass
   ```bash
   npm test
   ```

4. **Run Linting**: Ensure code follows style guidelines
   ```bash
   npm run lint
   ```

5. **Commit Changes**: Use clear, descriptive commit messages

6. **Update Documentation**: If your changes modify behavior, update docs

7. **Submit for Review**: Push your branch and create a merge request

8. **Code Review**: Address any feedback from reviewers

## Environment Setup

### Local Development with Docker

#### GitHub Packages Authentication Setup

Before running Docker, you must set up authentication for GitHub Packages:

1. Create a GitHub Personal Access Token with the `read:packages` scope
2. Set the token as an environment variable:

```bash
export NPM_TOKEN=your_github_token
```

#### Running the Services

The simplest way to start the services with Docker is to use the provided Makefile targets:

```bash
# Set your GitHub token first (needed to prepare dependencies)
export NPM_TOKEN=your_github_token

# Prepare dependencies (installs shared-redis from GitHub Packages)
make docker-prep

# Build and start the containers
make docker-up-build

# Or to start without rebuilding
make docker-up
```

If you prefer using Docker commands directly:

```bash
# First ensure dependencies are installed 
export NPM_TOKEN=your_github_token
./scripts/prepare-docker.sh

# Then start the containers
docker compose up --build
```

> **Note:** This project requires Docker Compose V2. Make sure you're using `docker compose` (not `docker-compose`) command.
> 
> **Important:** The preparation step will fail without the `NPM_TOKEN` environment variable, but once dependencies are installed, you can build and run without the token.

This will start both the auth service and Redis in containers with secure authentication enabled. The Redis container is configured with username/password authentication by default.

### Testing Against Auth0

To test with a real Auth0 tenant:

1. Request access to the development Auth0 tenant from the security team
2. Update your `.env` file with the Auth0 credentials
3. Start the service and test the authentication flow

Alternatively, for isolated testing:

1. Create a free Auth0 tenant for development
2. Configure an API and application according to our [Auth0 Setup Guide](auth0-setup.md)
3. Update your `.env` file with your personal Auth0 credentials
4. Start the service and test the authentication flow

## Token Validation Testing

The service implements robust token validation with several features for debugging and testing:

1. **Debug Endpoint**: Use the `/auth/debug-token` endpoint (non-production only) to see detailed token information
2. **Token Revocation**: Test token revocation with the `/auth/revoke` endpoint
3. **Health Checks**: Monitor JWKS endpoint health with the `/health` endpoint

### Testing with Postman

We provide a comprehensive Postman collection and environment templates for testing the Auth service. See our detailed [Postman Testing Guide](postman-testing.md) for complete instructions.

Quick setup:
1. Import the [Postman Collection](../postman/birddog-auth-collection.json) and [Local Environment](../postman/local-environment.json)
2. Configure your Auth0 client credentials in the environment
3. Start with the Health Check endpoint
4. Use the Authentication endpoints to get tokens
5. Test token verification, debug, and other endpoints

## Running Tests

```bash
# Run all tests
npm test

# Run tests with coverage
npm test -- --coverage

# Run a specific test file
npm test -- tests/auth0Service.test.ts
```

### Writing Tests

1. Place test files in the `tests` directory
2. Use Jest for unit and integration tests
3. Mock external dependencies when needed
4. Aim for high test coverage of critical paths

## Local Debugging

1. Use Chrome DevTools for Node.js debugging
   ```bash
   node --inspect dist/src/index.js
   ```

2. For VS Code users, a launch configuration is provided in `.vscode/launch.json`

3. Use Postman or similar tools to test API endpoints

## Updating Documentation

When making changes, be sure to:

1. Update API documentation if endpoints change
2. Update the technical debt register if addressing known issues
3. Update the deployment guide if deployment processes change
4. Add JSDoc comments to new code

## Getting Help

If you have questions or need help, please:

1. Check internal documentation on Confluence
2. Ask in the #birddog-auth Slack channel
3. Contact the project tech lead

## Additional Resources

- [Deployment Guide](deployment-guide.md)
- [Auth0 Setup Guide](auth0-setup.md)
- [Architecture Overview](architecture-diagram.md)
- [Technical Debt Register](TECHNICAL_DEBT.md)
- [Development Roadmap](ROADMAP.md)