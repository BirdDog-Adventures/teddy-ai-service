# BirdDog Auth Service Monitoring

This directory contains monitoring configurations for the BirdDog Auth Service.

## Overview

The monitoring setup follows BirdDog's standardized monitoring practices, matching the approach used in the Event Data Pipeline. It consists of:

1. Prometheus metrics exposed through a `/metrics` endpoint
2. Grafana dashboard configuration for visualization
3. Alert configurations for Prometheus AlertManager

## Metrics

The service exposes numerous metrics through the `/metrics` endpoint, including:

- Basic metrics (process CPU, memory, uptime)
- Token validation metrics (success/failure rates, latency)
- Cache operation metrics (hit/miss rates, latency)
- HTTP request metrics (rates by path/method, latency)
- Component health (Redis, JWKS endpoint)

## Dashboard

The included dashboard.json file can be imported into Grafana to create a comprehensive monitoring dashboard. The dashboard includes:

- Service health indicators for Redis and JWKS
- Token validation performance panels
- HTTP request rates and latency
- Cache performance metrics
- System resource utilization

## Alerts

Configured alerts in alerts.yaml include:

- Service availability alerts (service down)
- Component health alerts (Redis, JWKS endpoint)
- Performance alerts (high latency, error rates)
- Resource utilization alerts (memory, CPU)
- Cache performance alerts (low hit rate)

## Setting Up Monitoring

### Prometheus

Add the following job to your Prometheus configuration:

```yaml
scrape_configs:
  - job_name: 'birddog-auth'
    scrape_interval: 15s
    metrics_path: '/metrics'
    static_configs:
      - targets: ['auth-service:8080']
```

### Alertmanager

Import the alerts.yaml file into your Prometheus configuration.

### Grafana

Import the dashboard.json file through the Grafana UI to create the BirdDog Auth Service dashboard.

## Integration with Existing Monitoring

This monitoring configuration aligns with BirdDog's existing monitoring practices, particularly the Event Data Pipeline monitoring system, for consistency across services.