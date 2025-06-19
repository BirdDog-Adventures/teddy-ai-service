#!/usr/bin/env node

/**
 * Script to run k6 load tests with different profiles
 * 
 * Usage: 
 *   node run-load-test.js [scenario] [profile]
 *   
 * Examples:
 *   node run-load-test.js health-check smoke  # Run health check scenario with smoke test profile
 *   node run-load-test.js api-routes load      # Run API routes scenario with load test profile
 *   node run-load-test.js all ci               # Run all scenarios with CI profile
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

// Available scenarios
const SCENARIOS = [
  'health-check',
  'api-routes',
  'circuit-breaker',
  'rate-limit',
  'timeout-retry'
];

// Available profiles from k6-config.js
const PROFILES = [
  'smoke',
  'load',
  'stress',
  'soak',
  'spike',
  'ci'
];

// Parse command line arguments
const scenario = process.argv[2] || 'health-check';
const profile = process.argv[3] || 'smoke';

// Validate scenario
if (scenario !== 'all' && !SCENARIOS.includes(scenario)) {
  console.error(`Error: Unknown scenario "${scenario}". Available scenarios: ${SCENARIOS.join(', ')} or "all".`);
  process.exit(1);
}

// Validate profile
if (!PROFILES.includes(profile)) {
  console.error(`Error: Unknown profile "${profile}". Available profiles: ${PROFILES.join(', ')}.`);
  process.exit(1);
}

// Function to run a k6 test
function runTest(scenarioName, profileName) {
  console.log(`\n======================================`);
  console.log(`Running scenario: ${scenarioName} with profile: ${profileName}`);
  console.log(`======================================\n`);
  
  const scenarioPath = path.join(__dirname, 'scenarios', `${scenarioName}.js`);
  const outputPath = path.join(__dirname, 'results', `${scenarioName}-${profileName}-result.json`);
  
  // Create results directory if it doesn't exist
  if (!fs.existsSync(path.join(__dirname, 'results'))) {
    fs.mkdirSync(path.join(__dirname, 'results'), { recursive: true });
  }
  
  // Prepare k6 command
  const command = `k6 run \
    -e PROFILE=${profileName} \
    --out json=${outputPath} \
    ${scenarioPath}`;
  
  // Execute the command
  try {
    execSync(command, { stdio: 'inherit' });
    console.log(`\nResults saved to ${outputPath}`);
  } catch (error) {
    console.error(`\nTest failed with error: ${error.message}`);
    process.exit(1);
  }
}

// Run the tests
if (scenario === 'all') {
  // Run all scenarios with the selected profile
  for (const scenarioName of SCENARIOS) {
    runTest(scenarioName, profile);
  }
} else {
  // Run a single scenario
  runTest(scenario, profile);
}
