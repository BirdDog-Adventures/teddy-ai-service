import http from 'k6/http';
import { check, sleep, group } from 'k6';
import { Counter, Rate, Trend } from 'k6/metrics';
import config from '../k6-config.js';

// Custom metrics
export const errorRate = new Rate('error_rate');
export const timeoutCalls = new Counter('timeout_calls');
export const retryAttempts = new Counter('retry_attempts');
export const finalStatus = new Counter('final_status');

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
    // Override or add specific thresholds for timeout/retry testing
    // Allow higher failure rate as timeouts (504) are expected failures in this context
    'http_req_failed': [`rate<${profileName === 'stress' ? 0.5 : 0.3}`], // Allow 50% failure in stress, 30% otherwise
  },
  ext: {
    loadimpact: {
      projectID: 123456, // Replace with your project ID if using k6 Cloud
      name: `Timeout Retry - ${profileName}`
    }
  }
};

// Main function executed for each virtual user
export default function() {
  // Add authorization header
  const authHeaders = {
    ...config.defaults.headers,
    'Authorization': `Bearer ${AUTH_TOKEN}`,
    // Special header to trigger test mode - in a real scenario
    // you might have a special test endpoint or service instead
    'X-Test-Timeout-Scenario': 'true'
  };
  
  // Call endpoint that should trigger timeout and retry logic
  group('Timeout and Retry Test', function() {
    const res = http.get(`${config.defaults.baseUrl}/api/v1/events/timeout-test`, {
      headers: authHeaders,
      tags: { endpoint: 'timeout-test' },
    });
    
    timeoutCalls.add(1);
    
    // Check for retry information in response headers (custom headers added by our gateway for testing)
    if (res.headers['X-Retry-Count']) {
      const retryCount = parseInt(res.headers['X-Retry-Count'], 10);
      retryAttempts.add(retryCount);
    }
    
    // Record final response status
    if (res.status >= 200 && res.status < 300) {
      finalStatus.add(1, { result: 'success' });
    } else if (res.status === 504) {
      finalStatus.add(1, { result: 'timeout' });
    } else {
      finalStatus.add(1, { result: 'error' });
    }
    
    const success = check(res, {
      'response eventually succeeded or properly timed out': (r) => 
        (r.status >= 200 && r.status < 300) || r.status === 504,
    });
    
    errorRate.add(!success, { endpoint: 'timeout-retry' });
  });
  
  // Wait before next iteration
  sleep(1);
}
