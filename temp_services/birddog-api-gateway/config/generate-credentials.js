/**
 * Script to generate development-credentials.json from environment variables
 * Used in Docker to create credentials file from environment variables
 */

const fs = require('fs');
const path = require('path');

// Path to the credentials file
const credentialsPath = path.resolve(__dirname, 'development-credentials.json');

// Check if file already exists
if (fs.existsSync(credentialsPath)) {
  console.log('development-credentials.json already exists, skipping generation');
  process.exit(0);
}

// Create credentials object from environment variables
const credentials = {
  auth0: {
    domain: process.env.AUTH0_DOMAIN,
    audience: process.env.AUTH0_AUDIENCE,
    clientId: process.env.AUTH0_CLIENT_ID,
    clientSecret: process.env.AUTH0_CLIENT_SECRET,
  },
  redis: {
    host: process.env.REDIS_HOST,
    port: process.env.REDIS_PORT ? parseInt(process.env.REDIS_PORT, 10) : 6379,
    password: process.env.REDIS_PASSWORD,
    tls: process.env.REDIS_TLS === 'true',
  },
};

// Remove undefined values
Object.keys(credentials).forEach(section => {
  Object.keys(credentials[section]).forEach(key => {
    if (credentials[section][key] === undefined) {
      delete credentials[section][key];
    }
  });
});

// Write to file
try {
  fs.writeFileSync(credentialsPath, JSON.stringify(credentials, null, 2));
  console.log('Generated development-credentials.json from environment variables');
} catch (error) {
  console.error('Failed to write development-credentials.json:', error.message);
  process.exit(1);
}