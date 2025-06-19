# Load Testing

## Overview

This document describes the load testing strategy for the BirdDog API Gateway. Load testing is an essential part of ensuring the gateway meets its performance and scalability requirements while maintaining reliability under various load conditions.

## Load Testing Objectives

1. **Verify performance requirements** - Ensure the gateway meets the performance requirements defined in the PRD:
   - Gateway latency < 10ms overhead (p95)
   - Support for 5,000+ requests per second
   - Horizontal scaling to handle 10x current load

2. **Identify bottlenecks** - Discover system bottlenecks before they affect production services

3. **Validate resilience patterns** - Test circuit breaker, retry, and timeout mechanisms

4. **Verify rate limiting** - Ensure rate limiting properly protects services

5. **Ensure scalability** - Validate horizontal scaling capabilities

## Test Types

### 1. Smoke Testing

- **Purpose**: Quick verification to ensure basic functionality works under minimal load
- **Load Profile**: 5 concurrent users for ~40 seconds
- **Success Criteria**: No errors, p95 response time < 100ms

### 2. Load Testing

- **Purpose**: Validate performance under expected production load
- **Load Profile**: 50 concurrent users for ~3 minutes
- **Success Criteria**: p95 response time < 200ms, error rate < 1%

### 3. Stress Testing

- **Purpose**: Find the breaking point of the system
- **Load Profile**: Gradually increasing load up to 300 concurrent users
- **Success Criteria**: Graceful degradation, error handling works correctly

### 4. Soak Testing

- **Purpose**: Find memory leaks and resource exhaustion issues
- **Load Profile**: Moderate load (50 users) for an extended period (5+ minutes)
- **Success Criteria**: No degradation in performance over time

### 5. Spike Testing

- **Purpose**: Test system behavior during sudden traffic spikes
- **Load Profile**: Sudden jump from 10 to 200 concurrent users
- **Success Criteria**: System recovers quickly, rate limiting functions properly

## Test Scenarios

### Health Check Endpoint

- Target: `/health`
- Expected behavior: Fast response (<10ms), minimal resource usage
- Purpose: Establish baseline performance

### API Route Testing

- Targets: Various endpoints including `/api/v1/events/*`, `/api/v1/marketplace/*`, etc.
- Expected behavior: Routes correctly handle authenticated requests
- Purpose: Validate core routing functionality

### Circuit Breaker Testing

- Target: Endpoints configured with circuit breaker
- Expected behavior: Circuit opens after failures, half-open state allows probe requests
- Purpose: Verify circuit breaker prevents cascading failures

### Rate Limit Testing

- Target: Rate-limited endpoints
- Expected behavior: Requests exceeding limits receive 429 responses
- Purpose: Verify rate limiting protects backend services

### Timeout and Retry Testing

- Target: Endpoints with retry policies
- Expected behavior: Requests retry based on configuration, timeouts trigger correctly
- Purpose: Validate retry and timeout mechanisms

## Implementation

The load testing implementation uses [k6](https://k6.io/), a modern load testing tool that provides:

- JavaScript-based test scripting
- Detailed metrics collection
- Support for various load profiles
- CI/CD integration

Test scripts are organized in the `load-tests` directory and include:

1. Configuration file (`k6-config.js`) with test profiles
2. Scenario implementations in the `scenarios` directory
3. Runner script for easy test execution

## CI/CD Integration

Load tests are integrated into our CI/CD pipeline to provide continuous performance validation:

1. **Pull Requests**: Basic smoke tests run on relevant PRs
2. **Scheduled Tests**: Full test suite runs on a weekly schedule
3. **Manual Triggers**: Tests can be manually triggered via GitHub Actions

Test results are stored as artifacts and can be reviewed as part of the CI/CD process.

## Local Development

Developers can run load tests locally using:

```bash
node load-tests/run-load-test.js [scenario] [profile]
```

This is particularly useful for testing performance changes before pushing code.

## Test Environment

Load tests can be run against different environments:

1. **Local**: Testing during development
2. **Development**: Shared test environment
3. **Staging**: Pre-production environment for final validation

The test environment should closely match production in terms of configuration and dependencies, though it may use scaled-down resources.

## Metrics and Reporting

Key metrics collected during load testing include:

1. **Response Times**: p95, p99, average
2. **Error Rates**: Overall and by endpoint
3. **Throughput**: Requests per second
4. **Resource Usage**: CPU, memory, network
5. **Custom Metrics**: Circuit breaker states, rate limit rejections, etc.

These metrics are collected by k6 and can be exported to various visualization tools including Grafana dashboards.

## Future Enhancements

1. **Distributed Testing**: Implement distributed load testing for higher load profiles
2. **Chaos Testing**: Add fault injection to test resilience more thoroughly
3. **Performance Budgets**: Establish performance budgets with automatic alerts
4. **Continuous Profiling**: Add application profiling during load tests
5. **Automated Analysis**: Implement automated analysis of test results
