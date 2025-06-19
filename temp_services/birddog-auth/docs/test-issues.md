# Testing Issues and Solutions

## Hanging Tests Issue

When running the test suite with `npm test`, Jest may appear to hang and not exit properly. This document explains the causes and solutions.

### Causes

1. **Async Operations**: Some tests involve asynchronous operations that aren't properly closed or resolved.

2. **Unclosed Resource Handles**: 
   - Redis connections not properly closed
   - AWS SDK clients that remain open
   - `setTimeout` calls that don't complete during the test run

3. **Open Promises**: Promise chains that don't properly resolve or reject.

### Specific Issues

1. **TokenValidationService**: Uses `setTimeout` to clean up revoked tokens, which keeps the Node.js event loop active.

2. **Redis Utility**: Creates persistent connections that aren't properly closed in tests.

3. **Secrets Manager**: AWS SDK clients that may remain open.

4. **Metrics Module**: Prometheus client that registers metrics globally.

### Solutions Implemented

1. **Force Exit Flag**: Added `--forceExit` to Jest command in package.json to ensure Jest exits after completing tests.

2. **Fake Timers**: Added `jest.useFakeTimers()` and `jest.runAllTimers()` in the TokenValidationService tests to prevent hanging `setTimeout` calls.

3. **Proper Mocking**: Implemented proper mocking of external dependencies to prevent actual connections.

4. **Mock Strategy**: Simplified tests for utility modules to focus on structure instead of implementation details.

5. **Cleanup Hooks**: Added `afterAll` hooks to clean up resources.

### Test Strategy for Utilities

For utility modules that interact with external services (Redis, AWS Secrets Manager, etc.), we use a simplified testing approach:

1. **Structure Testing**: Verify the module exports the expected methods and properties.

2. **Mock Dependencies**: Properly mock external dependencies to prevent actual connections.

3. **Interface Testing**: Test the public interface instead of implementation details.

4. **Close Handles**: Ensure all resources are closed after tests.

### Running Tests

To run tests without hanging issues:

```bash
# Use the npm script with forceExit flag
npm test

# Or run Jest directly with additional options
npx jest --forceExit --detectOpenHandles
```

### Coverage Gaps

Current test coverage is around 63% overall. The major gaps are in utility modules:

- `redis.js`: 12.19% coverage
- `secretsManager.js`: 34.32% coverage
- `metrics.js`: 0% coverage

These modules should be prioritized for additional test coverage in future work.