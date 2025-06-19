import http from 'k6/http';
import { check, sleep, group } from 'k6';
import { Counter, Rate, Trend } from 'k6/metrics';
import config from '../k6-config.js';

// Custom metrics
export const errorRate = new Rate('error_rate');
export const rateLimitCalls = new Counter('rate_limit_calls');
export const rateLimitStatus = new Counter('rate_limit_status');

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
    // Override or add specific thresholds for rate limit testing
    // Allow higher failure rate as 429 responses are expected failures in this context
    'http_req_failed': [`rate<${profileName === 'stress' || profileName === 'spike' ? 0.8 : 0.5}`], // Allow 80% failure in stress/spike, 50% otherwise
  },
  ext: {
    loadimpact: {
      projectID: 123456, // Replace with your project ID if using k6 Cloud
      name: `Rate Limit - ${profileName}`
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
  
  // Target a rate-limited endpoint
  group('Rate Limit Test', function() {
    // Using same user ID for all requests to trigger rate limiting
    const res = http.get(`${config.defaults.baseUrl}/api/v1/events/batch`, {
      headers: authHeaders,
      tags: { endpoint: 'rate-limited' },
    });
    
    rateLimitCalls.add(1);
    
    // Record rate limit status
    if (res.status === 429) {
      rateLimitStatus.add(1, { status: 'limited' });
      
      // Check for rate limit headers
      check(res, {
        'has rate limit headers': (r) => 
          r.headers['X-RateLimit-Limit'] !== undefined &&
          r.headers['X-RateLimit-Remaining'] !== undefined,
        // Check body exists before trying to parse JSON
        'has correct rate limit message': (r) => 
          r.body && r.json('code') === 'RATE_LIMIT_EXCEEDED',
      });
    } else if (res.status >= 200 && res.status < 300) {
      rateLimitStatus.add(1, { status: 'allowed' });
    } else {
      rateLimitStatus.add(1, { status: 'error' });
    }
    
    const success = check(res, {
      'response status is 200 or 429 (rate limited)': (r) => 
        r.status === 200 || r.status === 429,
    });
    
    errorRate.add(!success, { endpoint: 'rate-limit' });
  });
  
  // No sleep between iterations to increase request frequency
  // This helps trigger rate limiting faster
}
