# Monitoring & Observability Guide - BirdDog Event Pipeline

This document provides comprehensive guidance on monitoring and observability for the BirdDog Event Pipeline system, including metrics collection, logging practices, alerting strategies, and troubleshooting approaches.

## Overview

The BirdDog Event Pipeline employs a multi-layered monitoring strategy to ensure system health, performance, and reliability:

1. **Structured Logging**: Using Pino for standardized JSON logging across all components
2. **Metrics Collection**: Custom metrics for business KPIs and system performance
3. **Dashboards**: Google Cloud Monitoring dashboards for visualization
4. **Alerting**: Automated alerts for critical conditions and thresholds
5. **Tracing**: Correlation IDs for tracking events through the pipeline
6. **Health Checks**: Regular probes to verify system availability

## Logging Strategy

### Log Levels

We use the following logging levels, each with specific use cases:

| Level | Purpose | Examples |
|-------|---------|----------|
| `fatal` | Critical errors causing application to abort | Database connections permanently failing |
| `error` | Error conditions that should be investigated | Failed event processing, API errors |
| `warn` | Warning conditions that might lead to errors | Resources running low, retrying failed operations |
| `info` | Important application events (default level) | Service startup/shutdown, event processing completion |
| `debug` | Detailed information for debugging | Request/response payloads, processing steps |
| `trace` | Highly detailed debugging information | Function entry/exit, variable values |

### Log Structure

All logs follow a standardized JSON structure with these fields:

```json
{
  "level": "info",                          // Log level
  "time": "2025-03-25T12:34:56.789Z",       // ISO timestamp
  "env": "production",                      // Environment
  "service": "event-pipeline",              // Service name
  "message": "Event processed successfully", // Log message
  "event_id": "550e8400-e29b-41d4-a716-446655440000", // Event ID if applicable
  "event_type": "USER",                     // Event type if applicable
  "correlation_id": "corr-123456",          // Correlation ID for tracing
  "processing_time_ms": 45                  // Performance metrics if applicable
}
```

### Correlation IDs

All components use correlation IDs to track requests and events through the system. Correlation IDs are:

- Generated at the ingestion layer for new events
- Passed through all processing stages
- Included in all related log entries
- Helpful for tracing events through the pipeline

## Metrics Collection

### Custom Metrics

The system collects the following custom metrics:

| Metric Name | Type | Purpose | Dimensions |
|-------------|------|---------|------------|
| `events/ingestion_rate` | Counter | Rate of events being ingested | `source`, `event_type` |
| `events/processing_latency` | Histogram | Event processing time | `event_type`, `processor` |
| `events/count_by_type` | Counter | Count of events by type | `event_type`, `action` |
| `events/error_count` | Counter | Count of processing errors | `error_type`, `event_type` |
| `events/dlq_events` | Counter | Events sent to dead letter queue | `event_type`, `reason` |

### GCP Platform Metrics

We also monitor GCP-provided metrics:

- Pub/Sub topic/subscription metrics
- Kubernetes container metrics (CPU, memory)
- Logging metrics (error counts)
- Uptime check metrics

## Dashboard

The main monitoring dashboard (`/monitoring/dashboard.json`) provides a comprehensive view of the pipeline's performance and health, including:

1. **Event Ingestion Rate**: Shows the rate of events being ingested over time
2. **Event Processing Latency**: Shows p50 and p99 processing latency
3. **Error Rate**: Displays the rate of errors occurring in the system
4. **Events by Type**: Distribution of event types being processed
5. **Dead Letter Queue Size**: Number of undelivered messages in the DLQ
6. **Memory and CPU Utilization**: Resource usage of the containers

## Alerts

Alerts are configured in `/monitoring/alerts.yaml` and notify the team when critical conditions occur:

### Configured Alerts

1. **High Error Rate**: Triggers when error logs exceed 10 per minute for over 5 minutes
2. **Dead Letter Queue Growth**: Triggers when DLQ exceeds 100 messages for over 10 minutes
3. **High Processing Latency**: Triggers when p95 latency exceeds 500ms for over 5 minutes
4. **High Memory Usage**: Triggers when memory usage exceeds 85% of allocated
5. **Service Health Check Failure**: Triggers when the health check endpoint fails

### Alerting Channels

Alerts are delivered through multiple channels:
- Email to the on-call team
- Slack notifications to #birddog-alerts channel
- PagerDuty for critical after-hours alerts

## Health Checks

All services expose a `/health` endpoint that:
- Verifies critical dependencies (Pub/Sub, etc.)
- Reports readiness status
- Returns component version information
- Returns HTTP 200 for healthy, HTTP 503 for unhealthy with details

Example health check response:
```json
{
  "status": "ok",
  "service": "event-ingestion-api",
  "timestamp": "2025-03-20T12:34:56.789Z",
  "version": "1.0.0",
  "dependencies": {
    "pubsub": "ok",
    "redis": "ok"
  }
}
```

## Troubleshooting Guide

### Common Issues and Resolutions

1. **High Error Rate**
   - Check recent deployments or config changes
   - Review error logs with: `kubectl logs -l app=event-pipeline -c event-ingestion --tail=100`
   - Look for patterns in error types and affected event types
   
2. **Dead Letter Queue Growth**
   - Examine dead letter messages: `gcloud pubsub subscriptions pull --auto-ack projects/bd-dev-420020/subscriptions/events-dead-letter-sub --limit=5`
   - Check error metadata to identify failing processors
   - Check processor logs for detailed error information

3. **High Latency**
   - Check CPU/memory metrics for resource constraints
   - Review logs for slow dependencies
   - Check for network issues between components
   
4. **Service Unavailability**
   - Check Kubernetes pod status: `kubectl get pods -l app=event-pipeline`
   - Verify Pub/Sub topic and subscription status
   - Check for error logs during service startup

### Log Query Examples

**Find all errors for a specific event:**
```
resource.type="k8s_container" 
resource.labels.container_name="event-ingestion"
jsonPayload.level="error" 
jsonPayload.event_id="YOUR_EVENT_ID"
```

**Trace event through system with correlation ID:**
```
resource.type="k8s_container" 
jsonPayload.correlation_id="YOUR_CORRELATION_ID"
```

**Find slow processing events:**
```
resource.type="k8s_container" 
resource.labels.container_name="event-ingestion"
jsonPayload.processing_time_ms>500
```

## Disaster Recovery

In case of catastrophic failure:

1. Review system logs to identify the failure point
2. If necessary, redeploy the most recent stable version
3. Unprocessed messages will remain in Pub/Sub topics for 7 days
4. Once services are restored, they will resume processing from the last acknowledged message
5. Messages in the dead letter queue can be republished to their original topics if needed

## Related Documentation

- [Architecture Document](./architecture.md)
- [Deployment Guide](./deployment.md)
- [Pub/Sub Testing](./pubsub-testing.md)

---

For questions or issues with monitoring, contact the DevOps team at devops@birddog.example.com.