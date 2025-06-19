// Global test setup and teardown

// Set test environment
process.env.NODE_ENV = 'test';

// This will enable the test mocks for Redis
process.env.ENABLE_REDIS_IN_TESTS = 'true';

// This will help to skip any actual connections in tests
process.env.SKIP_CONNECTIONS = 'true';

// This will ensure any promises are properly handled
process.on('unhandledRejection', (reason: unknown, promise: Promise<unknown>) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
  // In test environment just log, don't crash
  if (process.env.NODE_ENV !== 'test') {
    process.exit(1);
  }
});