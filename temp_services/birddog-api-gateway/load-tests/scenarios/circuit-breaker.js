import http from 'k6/http';
import { check, sleep, group } from 'k6';
import { Counter, Rate, Trend } from 'k6/metrics';
import config from '../k6-config.js';

// Custom metrics
export const errorRate = new Rate('error_rate');
export const circuitBreakerCalls = new Counter('circuit_breaker_calls');
export const circuitBreakerStatus = new Counter('circuit_breaker_status');

// Sample auth token
const AUTH_TOKEN = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ0ZXN0LXVzZXIiLCJzY29wZXMiOlsiZXZlbnRzOndyaXRlIiwibGFuZG93bmVyOmFjY2VzcyJdfQ.signature'; // TODO: Replace with dynamic token generation/fetching

// Determine the profile to use based on the PROFILE environment variable
const profileName = __ENV.PROFILE || 'smoke'; // Default to 'smoke' if PROFILE is not set
const profileConfig = config.profiles[profileName] || config.profiles.smoke; // Fallback to smoke if profile doesn't exist

// Test configuration using the selected profile
export const options = {
  stages: profileConfig.stages, // Use stages from the selected profile
  thresholds: {
    ...profileConfig.thresholds, // Use thresholds from the selected profile
    // Override or add specific thresholds for circuit breaker testing if needed
    // Example: Allow higher failure rate for stress tests
    'http_req_failed': [`rate<${profileName === 'stress' ? 0.5 : 0.1}`], // Allow 50% failure in stress, 10% otherwise
  },
  ext: {
    loadimpact: {
      projectID: 123456, // Replace with your project ID if using k6 Cloud
      name: `Circuit Breaker - ${profileName}`
    }
  }
};

// Main function executed for each virtual user
export default function() {
  // Add authorization header
  const authHeaders = {
    ...config.defaults.headers,
    'Authorization': `Bearer ${AUTH_TOKEN}`
  };
  
  // Target an endpoint we expect to trigger circuit breaker
  // In a real environment, this might be a special test endpoint or a mocked slow service
  group('Circuit Breaker Test', function() {
    const res = http.get(`${config.defaults.baseUrl}/api/v1/events/slow-endpoint`, {
      headers: authHeaders,
      tags: { endpoint: 'slow-service' },
      timeout: '100ms', // Short timeout to trigger failures
    });
    
    circuitBreakerCalls.add(1);
    
    // Record circuit state based on response
    // Check body exists before trying to parse JSON
    if (res.status === 503 && res.body && res.json('code') === 'CIRCUIT_OPEN') {
      circuitBreakerStatus.add(1, { state: 'open' });
    } else if (res.status >= 200 && res.status < 300) {
      circuitBreakerStatus.add(1, { state: 'closed' });
    } else {
      circuitBreakerStatus.add(1, { state: 'error' });
    }
    
    const success = check(res, {
      // Check body exists before trying to parse JSON in the check as well
      'response status is 200 or 503 (circuit open)': (r) => r.status === 200 || (r.status === 503 && r.body && r.json('code') === 'CIRCUIT_OPEN'),
    });
    
    errorRate.add(!success, { endpoint: 'circuit-breaker' });
  });
  
  // Wait to allow circuit breaker to potentially reset
  sleep(1);
}
