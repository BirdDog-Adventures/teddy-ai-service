const express = require('express');
const jose = require('node-jose');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3001;

// Generate a key pair for JWT signing if it doesn't exist
let keyStore;
const keyPath = path.join(__dirname, 'keys.json');

async function setupKeys() {
  if (fs.existsSync(keyPath)) {
    const keyData = fs.readFileSync(keyPath, 'utf8');
    keyStore = await jose.JWK.asKeyStore(keyData);
  } else {
    keyStore = jose.JWK.createKeyStore();
    await keyStore.generate('RSA', 2048, { alg: 'RS256', use: 'sig' });
    fs.writeFileSync(keyPath, JSON.stringify(keyStore.toJSON(true)));
  }
}

// Middleware
app.use(express.json());

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    service: 'auth-service',
    timestamp: new Date().toISOString()
  });
});

// JWKS endpoint
app.get('/.well-known/jwks.json', (req, res) => {
  res.json(keyStore.toJSON());
});

// Mock token endpoint
app.post('/oauth/token', async (req, res) => {
  const { grant_type, username, password, client_id } = req.body;
  
  // Basic validation
  if (grant_type !== 'password' || !username || !password || !client_id) {
    return res.status(400).json({
      error: 'invalid_request',
      error_description: 'Missing required parameters'
    });
  }
  
  // Mock authentication (accept any credentials for demo)
  const now = Math.floor(Date.now() / 1000);
  const payload = {
    sub: 'user|123456',
    iss: `http://localhost:${PORT}/`,
    aud: 'https://api.birddogit.com',
    iat: now,
    exp: now + 3600,
    scope: 'openid profile email events:write landowner:access'
  };
  
  const key = keyStore.get({ use: 'sig' });
  const jwt = await jose.JWS.createSign({ format: 'compact' }, key)
    .update(JSON.stringify(payload))
    .final();
  
  res.json({
    access_token: jwt,
    token_type: 'Bearer',
    expires_in: 3600,
    scope: payload.scope
  });
});

// User info endpoint
app.get('/userinfo', (req, res) => {
  const authHeader = req.headers.authorization;
  
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      error: 'unauthorized',
      error_description: 'Missing or invalid token'
    });
  }
  
  // Mock user info (for demo, we don't validate the token)
  res.json({
    sub: 'user|123456',
    nickname: 'testuser',
    name: 'Test User',
    email: 'testuser@example.com',
    picture: 'https://example.com/avatar.png'
  });
});

// Start the server
async function startServer() {
  await setupKeys();
  app.listen(PORT, () => {
    console.log(`Mock Auth Service running on port ${PORT}`);
  });
}

startServer();