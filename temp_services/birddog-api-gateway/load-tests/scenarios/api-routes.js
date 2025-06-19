import http from 'k6/http';
import { check, sleep, group } from 'k6';
import { Counter, Rate, Trend } from 'k6/metrics';
import config from '../k6-config.js';

// Custom metrics
export const errorRate = new Rate('error_rate');
export const routeCallCounter = new Counter('route_calls');
export const routeDuration = new Trend('route_duration');

// Sample auth token - in real tests, you'd use a token generator function
// or a list of pre-generated tokens
const AUTH_TOKEN = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ0ZXN0LXVzZXIiLCJzY29wZXMiOlsiZXZlbnRzOndyaXRlIiwibGFuZG93bmVyOmFjY2VzcyJdfQ.signature'; // TODO: Replace with dynamic token generation/fetching

// Determine the profile to use based on the PROFILE environment variable
const profileName = __ENV.PROFILE || 'smoke'; // Default to 'smoke' if PROFILE is not set
const profileConfig = config.profiles[profileName] || config.profiles.smoke; // Fallback to smoke if profile doesn't exist

// Test configuration using the selected profile
export const options = {
  stages: profileConfig.stages,
  thresholds: {
    ...profileConfig.thresholds, // Use thresholds from the selected profile
    // Add specific thresholds for this scenario if needed, potentially overriding profile ones
    'route_duration{route:events}': [`p(95)<${profileConfig.thresholds?.http_req_duration?.[0]?.match(/\d+/)?.[0] || 300}`], // Example: Use profile p95 or default 300ms
    'route_duration{route:marketplace}': [`p(95)<${profileConfig.thresholds?.http_req_duration?.[0]?.match(/\d+/)?.[0] || 250}`], // Example: Use profile p95 or default 250ms
  },
  ext: {
    loadimpact: {
      projectID: 123456, // Replace with your project ID if using k6 Cloud
      name: `API Routes - ${profileName}`
    }
  }
};

// Main function executed for each virtual user
export default function() {
  // Add authorization header for authenticated routes
  const authHeaders = {
    ...config.defaults.headers,
    'Authorization': `Bearer ${AUTH_TOKEN}`
  };
  
  // Test the events route
  group('Events API', function() {
    const startTime = Date.now();
    const res = http.get(`${config.defaults.baseUrl}/api/v1/events/status`, {
      headers: authHeaders,
      tags: { route: 'events' }
    });
    const duration = Date.now() - startTime;
    
    routeCallCounter.add(1, { route: 'events' });
    routeDuration.add(duration, { route: 'events' });
    
    const success = check(res, {
      'events status is 200': (r) => r.status === 200,
      'events response time < 300ms': (r) => r.timings.duration < 300,
    });
    
    errorRate.add(!success, { route: 'events' });
  });
  
  // Test the marketplace route
  group('Marketplace API', function() {
    const startTime = Date.now();
    const res = http.get(`${config.defaults.baseUrl}/api/v1/marketplace/listings`, {
      headers: authHeaders,
      tags: { route: 'marketplace' }
    });
    const duration = Date.now() - startTime;
    
    routeCallCounter.add(1, { route: 'marketplace' });
    routeDuration.add(duration, { route: 'marketplace' });
    
    const success = check(res, {
      'marketplace status is 200': (r) => r.status === 200,
      'marketplace response time < 250ms': (r) => r.timings.duration < 250,
    });
    
    errorRate.add(!success, { route: 'marketplace' });
  });
  
  // Test the landowner route
  group('Landowner API', function() {
    const startTime = Date.now();
    const res = http.get(`${config.defaults.baseUrl}/api/v1/landowner/profile`, {
      headers: authHeaders,
      tags: { route: 'landowner' }
    });
    const duration = Date.now() - startTime;
    
    routeCallCounter.add(1, { route: 'landowner' });
    routeDuration.add(duration, { route: 'landowner' });
    
    const success = check(res, {
      'landowner status is 200': (r) => r.status === 200,
      'landowner response time < 250ms': (r) => r.timings.duration < 250,
    });
    
    errorRate.add(!success, { route: 'landowner' });
  });
  
  // Wait before next iteration
  sleep(1);
}
