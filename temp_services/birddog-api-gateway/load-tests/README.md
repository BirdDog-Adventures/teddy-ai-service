# BirdDog API Gateway Load Testing

This directory contains load testing configurations and scripts for the BirdDog API Gateway. These tests validate the gateway's performance, scalability, and resilience under various load conditions.

## Requirements

- [k6](https://k6.io/) - Modern load testing tool
- Node.js (for running the test runner script)

## Installation

1. Install k6 following the [official installation guide](https://k6.io/docs/getting-started/installation/)
2. Ensure the BirdDog API Gateway is running (locally or in a test environment)

## Test Scenarios

The load tests are organized into several scenarios, each focusing on different aspects of the API Gateway:

1. **health-check** - Tests the basic health endpoint to establish baseline performance
2. **api-routes** - Tests primary API routes including events, marketplace, and landowner endpoints
3. **circuit-breaker** - Tests circuit breaker functionality under increasing load
4. **rate-limit** - Tests rate limiting functionality with burst traffic patterns
5. **timeout-retry** - Tests timeout and retry policies with simulated slow responses

## Test Profiles

Multiple test profiles are available to simulate different load patterns:

- **smoke** - Light load to verify functionality
- **load** - Moderate load to test system behavior under expected conditions
- **stress** - Heavy load to find breaking points
- **soak** - Extended duration to find memory leaks and other issues
- **spike** - Sudden burst of traffic
- **ci** - Fast test for CI pipeline

## Running Tests

### Using the test runner script

The `run-load-test.js` script provides a convenient way to run tests with different scenarios and profiles:

```bash
node run-load-test.js [scenario] [profile]
```

Examples:

```bash
# Run health check scenario with smoke test profile
node run-load-test.js health-check smoke

# Run API routes scenario with load test profile
node run-load-test.js api-routes load

# Run all scenarios with CI profile
node run-load-test.js all ci
```

### Running tests directly with k6

You can also run a test directly using k6:

```bash
k6 run -e PROFILE=load scenarios/health-check.js
```

## Test Results

Test results are saved in the `results` directory as JSON files. These files can be analyzed using various tools or imported into a dashboard system like Grafana.

## CI/CD Integration

The load tests are designed to integrate with CI/CD pipelines. Use the `ci` profile for fast tests that can be run as part of a continuous integration process.

Example GitHub Actions workflow:

```yaml
- name: Run API Gateway Load Tests
  run: node load-tests/run-load-test.js all ci
```

## Metrics

The tests capture various metrics including:

- HTTP request duration (p95, p99, average)
- Error rates
- Custom metrics specific to each scenario
- Throughput (requests per second)

## Creating New Tests

To create a new test scenario:

1. Create a new file in the `scenarios` directory
2. Import the k6 configuration from `k6-config.js`
3. Define custom metrics
4. Implement the default function for k6 execution
5. Add your scenario to the `SCENARIOS` array in `run-load-test.js`
