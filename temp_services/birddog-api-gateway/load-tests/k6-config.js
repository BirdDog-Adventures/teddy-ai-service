// Configuration for k6 load testing
export default {
  // Default testing parameters
  defaults: {
    // Base URL for test
    baseUrl: 'http://localhost:3000',
    // Default headers to include with requests
    headers: {
      'Content-Type': 'application/json',
      'User-Agent': 'k6-load-test',
    },
    // Test stages parameters
    stages: [
      { duration: '30s', target: 20 },  // Ramp up to 20 users over 30 seconds
      { duration: '1m', target: 20 },    // Stay at 20 users for 1 minute
      { duration: '30s', target: 0 },    // Ramp down to 0 users
    ],
    // Thresholds for pass/fail criteria
    thresholds: {
      http_req_duration: ['p(95)<100', 'p(99)<200'],  // 95% of requests must complete below 100ms, 99% below 200ms
      http_req_failed: ['rate<0.01'],                 // Less than 1% of requests can fail
    },
  },
  
  // Define different test profiles
  profiles: {
    // Smoke test - light load to verify functionality
    smoke: {
      stages: [
        { duration: '10s', target: 5 },
        { duration: '20s', target: 5 },
        { duration: '10s', target: 0 },
      ],
      thresholds: {
        http_req_duration: ['p(95)<100'],
        http_req_failed: ['rate<0.01'],
      },
    },
    
    // Load test - moderate load to test system behavior under expected conditions
    load: {
      stages: [
        { duration: '30s', target: 50 },
        { duration: '2m', target: 50 },
        { duration: '30s', target: 0 },
      ],
      thresholds: {
        http_req_duration: ['p(95)<200', 'p(99)<500'],
        http_req_failed: ['rate<0.01'],
      },
    },
    
    // Stress test - heavy load to find breaking points
    stress: {
      stages: [
        { duration: '30s', target: 100 },
        { duration: '1m', target: 100 },
        { duration: '1m', target: 200 },
        { duration: '2m', target: 200 },
        { duration: '1m', target: 300 },
        { duration: '1m', target: 300 },
        { duration: '1m', target: 0 },
      ],
      thresholds: {
        http_req_duration: ['p(95)<500', 'p(99)<1500'],
        http_req_failed: ['rate<0.05'],
      },
    },
    
    // Soak test - extended duration to find memory leaks and other issues
    soak: {
      stages: [
        { duration: '1m', target: 50 },
        { duration: '5m', target: 50 },
        { duration: '1m', target: 0 },
      ],
      thresholds: {
        http_req_duration: ['p(95)<200', 'avg<100'],
        http_req_failed: ['rate<0.01'],
      },
    },
    
    // Spike test - sudden burst of traffic
    spike: {
      stages: [
        { duration: '10s', target: 10 },
        { duration: '1m', target: 10 },
        { duration: '10s', target: 200 },  // Sudden spike
        { duration: '1m', target: 200 },
        { duration: '10s', target: 10 },
        { duration: '30s', target: 0 },
      ],
      thresholds: {
        http_req_duration: ['p(99)<1500'],
        http_req_failed: ['rate<0.1'],
      },
    },
    
    // CI test - fast test for CI pipeline
    ci: {
      stages: [
        { duration: '10s', target: 10 },
        { duration: '20s', target: 10 },
        { duration: '10s', target: 0 },
      ],
      thresholds: {
        http_req_duration: ['p(95)<400'],
        http_req_failed: ['rate<0.05'],
      },
    },
  },
};
