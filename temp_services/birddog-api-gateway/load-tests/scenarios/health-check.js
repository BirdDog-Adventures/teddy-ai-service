import http from 'k6/http';
import { check, sleep } from 'k6';
import { Counter, Rate, Trend } from 'k6/metrics';
import config from '../k6-config.js';

// Custom metrics
export const errorRate = new Rate('error_rate');
export const healthCheckCalls = new Counter('health_check_calls');
export const healthCheckDuration = new Trend('health_check_duration');

// Determine the profile to use based on the PROFILE environment variable
const profileName = __ENV.PROFILE || 'smoke'; // Default to 'smoke' if PROFILE is not set
const profileConfig = config.profiles[profileName] || config.profiles.smoke; // Fallback to smoke if profile doesn't exist

// Test configuration using the selected profile
export const options = {
  stages: profileConfig.stages,
  thresholds: profileConfig.thresholds,
  ext: {
    loadimpact: {
      projectID: 123456, // Replace with your project ID if using k6 Cloud
      // The name of the test run in k6 Cloud
      name: `Health Check - ${profileName}`
    }
  }
};

// Main function executed for each virtual user
export default function() {
  // Request the health endpoint
  const startTime = new Date();
  // Use baseUrl from defaults, can be overridden per profile if needed
  const res = http.get(`${config.defaults.baseUrl}/health`, {
    headers: config.defaults.headers, // Use default headers, can be overridden
  });
  const duration = Date.now() - startTime; // Use Date.now() for better precision
  
  // Record metrics
  healthCheckCalls.add(1);
  healthCheckDuration.add(duration);
  
  // Check the response
  const success = check(res, {
    'status is 200': (r) => r.status === 200,
    'response time < 200ms': (r) => r.timings.duration < 200,
    // Only check JSON body if status is 200 and body exists
    'contains status healthy': (r) => r.status === 200 && r.body && r.json('status') === 'healthy',
  });
  
  // Record error rate
  errorRate.add(!success);
  
  // Wait before next iteration
  sleep(1);
}
