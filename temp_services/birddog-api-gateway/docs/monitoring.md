# Monitoring System

This document provides an overview of the API Gateway monitoring system.

## Architecture

The monitoring system is built on these components:

1. **Prometheus** - Time-series database for metrics collection
2. **Grafana** - Visualization and dashboarding platform
3. **Loki** - Log aggregation system that pairs with Grafana
4. **Promtail** - Log shipping agent for Loki

## Metrics Collection

The API Gateway exposes metrics via a `/metrics` endpoint in Prometheus format. The metrics are collected through:

1. **Middleware-based collection** - `metricsMiddleware.ts` automatically adds instrumentation to all requests
2. **Custom metric recording** - Manual calls to increment counters or observe histograms in code
3. **Default Node.js metrics** - CPU, memory, event loop latency, etc.

### Key Metrics

| Metric | Description | Labels |
|--------|-------------|--------|
| `gateway_requests_total` | Total number of requests | method, route, status |
| `gateway_request_duration_seconds` | Request duration histogram | method, route, status |
| `gateway_errors_total` | Total API errors | method, route, error_type, status |
| `gateway_circuit_state` | Circuit breaker state | service |
| `gateway_circuit_trips_total` | Number of circuit breaker trips | service |
| `gateway_rate_limited_requests_total` | Number of rate-limited requests | route, client_id |
| `redis_pool_created_clients` | Redis connection pool clients | - |
| `gateway_traced_requests_total` | Traced requests count | correlation_id |

## Dashboards

The following Grafana dashboards are provided:

1. **API Gateway Overview** - High-level view of gateway performance
   - Request rates by route
   - Error rates
   - Response times (p95)
   - Rate limited requests
   - Circuit breaker status

2. **Circuit Breaker Dashboard** - Detailed view of circuit breakers
   - Current state
   - Trip history
   - Short-circuited requests
   - Service failure rates

3. **Redis Monitoring** - Redis connection pool and performance
   - Connection pool stats
   - Command latencies
   - Memory usage

## Alerting

Prometheus is configured with alerting rules that will trigger on:

1. High error rates (over 5%)
2. Slow responses (p95 over 1s)
3. Circuit breaker trips (more than 5 in 15 minutes)
4. Open circuit breakers
5. High rate limiting (more than 100 in 5 minutes)

## Logs

Logs are collected by Promtail and sent to Loki. The system supports structured JSON logging with:

- Correlation IDs for request tracing
- Error context
- Performance metrics
- Service and route labels

## Local Development

To run the monitoring stack locally:

```bash
cd monitoring
docker-compose up -d
```

Then access:
- Prometheus: http://localhost:9090
- Grafana: http://localhost:3000 (default login: admin/admin)
- Loki: http://localhost:3100

## Kubernetes Deployment

For production deployments, we use the kube-prometheus-stack Helm chart, which includes:

- Prometheus Operator
- Grafana
- AlertManager
- Node Exporters

Our custom dashboards are deployed via ConfigMaps.

## Future Enhancements

1. **Business metrics** - Add business-level metrics like active users, API usage by client
2. **Distributed tracing** - Enhance with OpenTelemetry tracing
3. **Anomaly detection** - Add ML-based anomaly detection for metrics
4. **SLO monitoring** - Add explicit SLO tracking and alerting