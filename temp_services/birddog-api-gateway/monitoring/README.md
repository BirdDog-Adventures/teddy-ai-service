# Monitoring

This directory contains configuration for monitoring the BirdDog API Gateway.

## Contents

- `prometheus/` - Prometheus configuration for metrics collection
- `grafana/` - Grafana dashboards for visualization
- `docker-compose.yml` - Docker Compose setup for local monitoring stack

## Getting Started

To start the monitoring stack locally:

```bash
cd monitoring
docker-compose up -d
```

Then access:
- Prometheus: http://localhost:9090
- Grafana: http://localhost:3000 (default login: admin/admin)

## Available Dashboards

1. **API Gateway Overview** - Shows high-level metrics like request rates, error rates, and response times
2. **Circuit Breaker Dashboard** - Visualizes circuit breaker states and trip counts
3. **Rate Limiting Dashboard** - Shows rate limit statistics per route
4. **Redis Monitoring** - Displays Redis connection pool stats

## Custom Metrics

The API Gateway exposes Prometheus metrics at `/metrics`. Key metrics include:

- `gateway_request_duration_seconds` - Request duration histogram
- `gateway_requests_total` - Total number of requests
- `gateway_errors_total` - Total number of errors
- `gateway_circuit_state` - Circuit breaker state (0=closed, 1=half-open, 2=open)
- `gateway_circuit_trips_total` - Circuit breaker trip count
- And more

## Alerts

Prometheus alert rules are defined in `prometheus/alerts.yml`.
