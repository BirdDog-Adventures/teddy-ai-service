// Minimal test configuration
export default {
  server: {
    port: 3000
  },
  auth0: {
    domain: 'test.auth0.com',
    audience: 'https://test-api'
  },
  redis: {
    host: 'localhost',
    port: 6379,
    ttl: {
      token: 3600,
      permission: 300
    }
  },
  logging: {
    format: 'combined'
  },
  cors: {
    origins: ['http://localhost:3000'],
    methods: ['GET', 'POST'],
    allowedHeaders: ['Content-Type', 'Authorization']
  }
};