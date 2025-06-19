# Mock Services

This directory contains mock implementations of the services that the API Gateway depends on. These mocks are intended for local development and testing purposes only.

## Available Mocks

### Auth Service

A simplified implementation of the Authentication Service that can validate tokens and provide JWKs.

To run independently:
```bash
cd auth-service
npm install
npm start
```

### Event Service

A mock implementation of the Event Pipeline service for testing event submission.

To run independently:
```bash
cd event-service
npm install
npm start
```

## Usage with API Gateway

The mock services are configured in the root `docker-compose.yml` file and will start automatically when you run:

```bash
docker-compose up
```

## Configuration

You can configure how the mock services behave by editing their respective `.env` files:

- `auth-service/.env`
- `event-service/.env`

## Adding New Mock Services

1. Create a directory for your service: `mkdir -p mocks/my-service`
2. Add a package.json, index.js, and Dockerfile
3. Add your service to the docker-compose.yml file
4. Document the service in this README