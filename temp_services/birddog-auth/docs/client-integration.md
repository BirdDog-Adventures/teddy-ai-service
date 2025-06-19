# BirdDog Auth Service Client Integration Guide

This document provides comprehensive guidance for integrating client applications with the BirdDog Auth Service.

## Table of Contents

1. [Authentication Flow Overview](#authentication-flow-overview)
2. [Server-Side Implementation (Recommended)](#server-side-implementation)
3. [Client-Side Integration (Alternative)](#client-side-integration)
4. [Token Management](#token-management)
5. [Token Validation](#token-validation)
6. [Token Refresh](#token-refresh)
7. [Logout Flow](#logout-flow)
8. [Permission Checks](#permission-checks)
9. [Error Handling](#error-handling)
10. [Sample Integration Code](#sample-integration-code)
11. [Security Best Practices](#security-best-practices)

## Authentication Flow Overview

The BirdDog Auth Service uses Auth0 as the identity provider with a standard OAuth 2.0 flow:

1. **Authentication**: User is directed to Auth0 login page
2. **Authorization Code**: After successful authentication, Auth0 returns an authorization code
3. **Token Exchange**: The code is exchanged for access, refresh, and ID tokens
4. **Token Usage**: Access token is used for API requests
5. **Token Refresh**: When the access token expires, the refresh token is used to get a new one
6. **Logout**: On logout, tokens are revoked

```mermaid
sequenceDiagram
    participant User
    participant WebApp
    participant ServerApp
    participant Auth0
    participant BirdDogAuth
    participant API

    User->>WebApp: Initiate login
    WebApp->>ServerApp: Login request
    ServerApp->>Auth0: Redirect to login (client_id, redirect_uri)
    User->>Auth0: Enter credentials
    Auth0->>ServerApp: Redirect with authorization code
    ServerApp->>BirdDogAuth: Exchange code for tokens
    BirdDogAuth->>Auth0: Validate code
    Auth0->>BirdDogAuth: Return tokens
    BirdDogAuth->>ServerApp: Return tokens
    ServerApp->>ServerApp: Store tokens securely
    ServerApp->>WebApp: Set session cookie & redirect
    
    Note over WebApp,API: API Access
    WebApp->>ServerApp: API request with session cookie
    ServerApp->>API: Request with access token
    API->>BirdDogAuth: Validate token
    BirdDogAuth->>API: Token valid + user info
    API->>ServerApp: API response
    ServerApp->>WebApp: Return data
    
    Note over ServerApp,BirdDogAuth: Token Refresh
    ServerApp->>BirdDogAuth: Refresh token request
    BirdDogAuth->>Auth0: Request new tokens
    Auth0->>BirdDogAuth: Return new tokens
    BirdDogAuth->>ServerApp: Return new tokens
    
    Note over WebApp,BirdDogAuth: Logout
    User->>WebApp: Logout
    WebApp->>ServerApp: Logout request
    ServerApp->>BirdDogAuth: Revoke token
    BirdDogAuth->>Auth0: Revoke token
    ServerApp->>WebApp: Clear session
```

## Server-Side Implementation

BirdDog uses NextJS for frontend applications with Java and Node.js backend services. The recommended approach is to implement authentication on the server-side.

### NextJS Implementation (Frontend)

NextJS provides a powerful server-side rendering framework that can handle authentication securely. BirdDog's hunting platform, landowner portal, and admin portal all use NextJS.

#### 1. Install dependencies

```bash
npm install @auth0/nextjs-auth0
```

#### 2. Configure Auth0 in `.env.local`

```
# NextJS Auth0 Configuration (.env.local)
AUTH0_SECRET='LONG_RANDOM_STRING'  # Generate a secure random string
AUTH0_BASE_URL='https://app-dev.birddogit.com'
AUTH0_ISSUER_BASE_URL='https://birddog-dev.us.auth0.com'
AUTH0_CLIENT_ID='YOUR_CLIENT_ID'
AUTH0_CLIENT_SECRET='YOUR_CLIENT_SECRET'
AUTH0_SCOPE='openid profile email offline_access'
AUTH0_AUDIENCE='https://auth-dev.birddogit.com'
```

#### 3. Set up Auth0 Provider

Set up the Auth0 provider in your NextJS app:

```javascript
// pages/_app.js
import { UserProvider } from '@auth0/nextjs-auth0/client';

export default function App({ Component, pageProps }) {
  return (
    <UserProvider>
      <Component {...pageProps} />
    </UserProvider>
  );
}
```

#### 4. Create Authentication API Routes

Set up the required API routes for authentication:

```javascript
// pages/api/auth/[...auth0].js
import { handleAuth, handleLogin, handleCallback, handleLogout } from '@auth0/nextjs-auth0';

export default handleAuth({
  login: handleLogin({
    authorizationParams: {
      audience: 'https://auth-dev.birddogit.com',
      scope: 'openid profile email offline_access'
    }
  }),
  callback: handleCallback(),
  logout: handleLogout({ returnTo: '/' })
});
```

#### 5. Create Login/Logout UI Components

```jsx
// components/LoginButton.js
import { useUser } from '@auth0/nextjs-auth0/client';
import Link from 'next/link';

export default function LoginButton() {
  const { user, isLoading } = useUser();

  if (isLoading) return <button disabled>Loading...</button>;

  if (user) {
    return (
      <Link href="/api/auth/logout">
        <button>Log Out</button>
      </Link>
    );
  }

  return (
    <Link href="/api/auth/login">
      <button>Log In</button>
    </Link>
  );
}
```

#### 6. Create Protected Routes

Protect routes that require authentication:

```jsx
// pages/profile.js
import { withPageAuthRequired, useUser } from '@auth0/nextjs-auth0/client';

export default withPageAuthRequired(function Profile() {
  const { user, error, isLoading } = useUser();

  if (isLoading) return <div>Loading...</div>;
  if (error) return <div>{error.message}</div>;

  return (
    <div>
      <h1>Profile</h1>
      <pre>{JSON.stringify(user, null, 2)}</pre>
    </div>
  );
});
```

#### 7. Access APIs from NextJS

Make API calls to your backend services with the access token:

```jsx
// pages/data.js
import { withPageAuthRequired, getAccessToken } from '@auth0/nextjs-auth0';

// Server-side function that runs before rendering
export const getServerSideProps = withPageAuthRequired({
  async getServerSideProps(ctx) {
    // Get the access token from the session
    const { accessToken } = await getAccessToken(ctx.req, ctx.res);
    
    // Call your backend API with the token
    const response = await fetch('https://api-dev.birddogit.com/data', {
      headers: {
        Authorization: `Bearer ${accessToken}`
      }
    });
    
    // Handle errors
    if (!response.ok) {
      return {
        props: { error: 'Failed to fetch data' }
      };
    }
    
    // Return data as props
    const data = await response.json();
    return {
      props: { data }
    };
  }
});

// The actual page component
function DataPage({ data, error }) {
  if (error) return <div>Error: {error}</div>;
  
  return (
    <div>
      <h1>Data</h1>
      <pre>{JSON.stringify(data, null, 2)}</pre>
    </div>
  );
}

export default DataPage;
```

### Java Backend Implementation

BirdDog's current hunting and landowner platform backend uses Java services. Here's how to implement authentication:

#### 1. Add dependencies to `pom.xml`

```xml
<dependencies>
  <!-- Spring Security OAuth2 Resource Server -->
  <dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-oauth2-resource-server</artifactId>
  </dependency>
  <dependency>
    <groupId>org.springframework.security</groupId>
    <artifactId>spring-security-oauth2-jose</artifactId>
  </dependency>
</dependencies>
```

#### 2. Configure OAuth2 Resource Server

```properties
# application.properties
spring.security.oauth2.resourceserver.jwt.issuer-uri=https://birddog-dev.us.auth0.com/
auth0.audience=https://auth-dev.birddogit.com
```

#### 3. Set up Security Configuration

```java
// SecurityConfig.java
@Configuration
@EnableWebSecurity
public class SecurityConfig extends WebSecurityConfigurerAdapter {

  @Value("${auth0.audience}")
  private String audience;

  @Value("${spring.security.oauth2.resourceserver.jwt.issuer-uri}")
  private String issuer;
  
  @Override
  protected void configure(HttpSecurity http) throws Exception {
    http.authorizeRequests()
      .antMatchers("/api/public/**").permitAll()
      .antMatchers("/api/private/**").authenticated()
      .and().cors()
      .and().oauth2ResourceServer().jwt()
      .decoder(jwtDecoder());
  }
  
  JwtDecoder jwtDecoder() {
    NimbusJwtDecoder jwtDecoder = JwtDecoders.fromOidcIssuerLocation(issuer);
    
    // Token validation
    OAuth2TokenValidator<Jwt> audienceValidator = new AudienceValidator(audience);
    OAuth2TokenValidator<Jwt> withIssuer = JwtValidators.createDefaultWithIssuer(issuer);
    OAuth2TokenValidator<Jwt> withAudience = new DelegatingOAuth2TokenValidator<>(withIssuer, audienceValidator);
    
    jwtDecoder.setJwtValidator(withAudience);
    return jwtDecoder;
  }
  
  // Custom validator class for validating the audience
  public static class AudienceValidator implements OAuth2TokenValidator<Jwt> {
    private final String audience;
    
    AudienceValidator(String audience) {
      this.audience = audience;
    }
    
    @Override
    public OAuth2TokenValidatorResult validate(Jwt jwt) {
      List<String> audiences = jwt.getAudience();
      if (audiences.contains(audience)) {
        return OAuth2TokenValidatorResult.success();
      }
      return OAuth2TokenValidatorResult.failure(new OAuth2Error("invalid_token", 
        "The token was not issued for the required audience", null));
    }
  }
}
```

#### 4. Use JWT in Controllers

```java
// UserController.java
@RestController
@RequestMapping("/api/private")
public class UserController {
    
    @GetMapping("/profile")
    public ResponseEntity<Map<String, Object>> profile(JwtAuthenticationToken token) {
        Map<String, Object> user = new HashMap<>();
        Jwt jwt = token.getToken();
        
        user.put("sub", jwt.getSubject());
        
        // Extract custom claims
        Map<String, Object> claims = jwt.getClaims();
        List<String> roles = (List<String>) claims.get("https://birddogit.com/roles");
        user.put("roles", roles);
        
        return ResponseEntity.ok(user);
    }
}
```

## Client-Side Integration

While server-side implementation is recommended, here's the client-side approach for testing or SPAs:

### 1. Configure Auth0 in your client application

```javascript
// Auth0 configuration
const auth0Config = {
  domain: 'birddog-dev.us.auth0.com', // Use environment-specific domain
  clientId: 'YOUR_CLIENT_ID',
  audience: 'https://auth-dev.birddogit.com', // API identifier
  redirectUri: 'https://your-app.com/callback',
  scope: 'openid profile email offline_access' // Include offline_access for refresh tokens
};
```

### 2. Redirect the user to Auth0 for authentication

```javascript
function login() {
  // Generate a random state value for CSRF protection
  const state = generateRandomString(32);
  localStorage.setItem('auth_state', state);

  // Generate the Auth0 authorization URL
  const authUrl = `https://${auth0Config.domain}/authorize?` +
    `client_id=${auth0Config.clientId}&` +
    `redirect_uri=${encodeURIComponent(auth0Config.redirectUri)}&` +
    `response_type=code&` +
    `state=${state}&` +
    `audience=${encodeURIComponent(auth0Config.audience)}&` +
    `scope=${encodeURIComponent(auth0Config.scope)}`;

  // Redirect to Auth0
  window.location.href = authUrl;
}
```

### 3. Handle the callback and exchange the code for tokens

```javascript
async function handleCallback() {
  // Get the authorization code and state from URL
  const urlParams = new URLSearchParams(window.location.search);
  const code = urlParams.get('code');
  const state = urlParams.get('state');
  const storedState = localStorage.getItem('auth_state');
  
  // Verify state to prevent CSRF attacks
  if (!code || state !== storedState) {
    throw new Error('Invalid authentication response');
  }
  
  // Clear the stored state
  localStorage.removeItem('auth_state');
  
  // Exchange code for tokens
  const response = await fetch('https://auth-dev.birddogit.com/auth/token', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      code,
      redirect_uri: auth0Config.redirectUri
    })
  });
  
  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(`Token exchange failed: ${errorData.error_description}`);
  }
  
  // Get and store tokens
  const tokens = await response.json();
  storeTokens(tokens);
  
  // Redirect to the application
  window.location.href = '/dashboard';
}
```

## Token Management

### Server-Side Token Storage (Recommended)

For server-side applications, tokens should be stored securely on the server:

```javascript
// Server-side token storage example (Node.js)
const sessions = require('express-session');

app.use(sessions({
  secret: 'YOUR_SESSION_SECRET',
  cookie: {
    secure: process.env.NODE_ENV === 'production', // Use secure cookies in production
    httpOnly: true, // Prevent JavaScript access
    maxAge: 24 * 60 * 60 * 1000 // 24 hours
  },
  resave: false,
  saveUninitialized: false
}));

// Store tokens in the session
function storeTokens(req, tokens) {
  req.session.accessToken = tokens.access_token;
  req.session.idToken = tokens.id_token;
  req.session.refreshToken = tokens.refresh_token;
  req.session.expiresAt = Date.now() + (tokens.expires_in * 1000);
}

// Check if token is expired
function isTokenExpired(req) {
  const expiresAt = req.session.expiresAt;
  return !expiresAt || Date.now() >= expiresAt;
}

// Get access token with automatic refresh if needed
async function getAccessToken(req, res) {
  if (isTokenExpired(req)) {
    await refreshTokens(req, res);
  }
  return req.session.accessToken;
}
```

### Client-Side Token Storage (Alternative)

For testing or SPA applications:

```javascript
function storeTokens(tokens) {
  // Note: For production SPAs, consider using a secure approach like the Auth0 SPA SDK
  // This is a simplified example
  localStorage.setItem('access_token', tokens.access_token);
  localStorage.setItem('refresh_token', tokens.refresh_token);
  localStorage.setItem('id_token', tokens.id_token);
  localStorage.setItem('token_expiry', Date.now() + (tokens.expires_in * 1000));
}

function getAccessToken() {
  return localStorage.getItem('access_token');
}

function getRefreshToken() {
  return localStorage.getItem('refresh_token');
}

function isTokenExpired() {
  const expiry = localStorage.getItem('token_expiry');
  // Return true if token is expired or will expire in the next 5 minutes
  return !expiry || parseInt(expiry) <= (Date.now() + 5 * 60 * 1000);
}
```

## Token Validation

### Server-Side Token Validation (Recommended)

For server-side applications, token validation happens on the server:

```javascript
// Server-side token validation (Node.js)
const { auth } = require('express-openid-connect');
const jwt = require('jsonwebtoken');
const jwksClient = require('jwks-rsa');

// JWKS client for verifying tokens
const client = jwksClient({
  jwksUri: `https://birddog-dev.us.auth0.com/.well-known/jwks.json`
});

// Get signing key
function getSigningKey(header, callback) {
  client.getSigningKey(header.kid, function(err, key) {
    if (err) return callback(err);
    const signingKey = key.publicKey || key.rsaPublicKey;
    callback(null, signingKey);
  });
}

// Verify token middleware
async function verifyToken(req, res, next) {
  const token = req.session.accessToken;
  
  if (!token) {
    return res.status(401).json({ error: 'No token provided' });
  }
  
  // Option 1: Verify locally
  jwt.verify(token, getSigningKey, {
    audience: 'https://auth-dev.birddogit.com',
    issuer: 'https://birddog-dev.us.auth0.com/',
    algorithms: ['RS256']
  }, function(err, decoded) {
    if (err) {
      return res.status(401).json({ error: 'Invalid token' });
    }
    
    req.user = decoded;
    next();
  });
  
  // Option 2: Verify using Auth0 Adapter Service
  try {
    const response = await fetch('https://auth-dev.birddogit.com/auth/verify', {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    
    if (!response.ok) {
      return res.status(401).json({ error: 'Invalid token' });
    }
    
    const verification = await response.json();
    req.user = verification.user;
    next();
  } catch (error) {
    return res.status(500).json({ error: 'Token verification failed' });
  }
}
```

### Client-Side Token Validation (Alternative)

For client-side applications or testing purposes:

```javascript
function getUser() {
  // Parse the ID token to get user information
  // Note: In production, validate the token signature server-side
  const idToken = localStorage.getItem('id_token');
  if (!idToken) return null;
  
  try {
    // Simple parsing - in production use a JWT library with validation
    const payload = JSON.parse(atob(idToken.split('.')[1]));
    return {
      userId: payload.sub,
      email: payload.email,
      name: payload.name,
      roles: payload['https://birddogit.com/roles'] || []
    };
  } catch (error) {
    console.error('Error parsing ID token:', error);
    return null;
  }
}

async function verifyToken() {
  const accessToken = getAccessToken();
  if (!accessToken) return false;
  
  try {
    const response = await fetch('https://auth-dev.birddogit.com/auth/verify', {
      headers: {
        'Authorization': `Bearer ${accessToken}`
      }
    });
    
    if (!response.ok) {
      // Token is invalid or expired
      return false;
    }
    
    const data = await response.json();
    return data.valid;
  } catch (error) {
    console.error('Token verification error:', error);
    return false;
  }
}
```

## Token Refresh

### NextJS Token Refresh (Recommended)

For NextJS applications, token refresh is handled automatically by the NextJS Auth0 SDK:

```javascript
// The SDK handles token refresh automatically, but if you need to manually refresh:
import { getAccessToken } from '@auth0/nextjs-auth0';

// Server-side in getServerSideProps or API routes
export default async function handler(req, res) {
  try {
    // This will refresh the token if needed
    const { accessToken } = await getAccessToken(req, res);
    
    // Use the access token to call your API
    const apiResponse = await fetch('https://api-dev.birddogit.com/data', {
      headers: {
        Authorization: `Bearer ${accessToken}`
      }
    });
    
    const data = await apiResponse.json();
    res.status(200).json(data);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Failed to fetch data' });
  }
}
```

### Java Service Token Validation and Refresh

Java services validating tokens don't need to handle refresh directly - that's handled by the NextJS frontend or API Gateway. They just need to validate the tokens:

```java
// AudienceValidator.java (Custom JWT validator)
public class AudienceValidator implements OAuth2TokenValidator<Jwt> {
  private final String audience;
  
  public AudienceValidator(String audience) {
    this.audience = audience;
  }
  
  @Override
  public OAuth2TokenValidatorResult validate(Jwt jwt) {
    List<String> audiences = jwt.getAudience();
    if (audiences.contains(audience)) {
      return OAuth2TokenValidatorResult.success();
    }
    return OAuth2TokenValidatorResult.failure(
      new OAuth2Error("invalid_token", "The token was not issued for the required audience", null)
    );
  }
}
```

### Client-Side Token Refresh (Alternative)

For client-side applications or testing:

```javascript
async function refreshTokens() {
  const refreshToken = getRefreshToken();
  if (!refreshToken) {
    // No refresh token available, redirect to login
    login();
    return;
  }
  
  try {
    const response = await fetch('https://auth-dev.birddogit.com/auth/refresh', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        refresh_token: refreshToken
      })
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      
      // Handle specific error cases
      if (errorData.error === 'expired_token') {
        // Refresh token has expired, user needs to login again
        logout();
        login();
        return;
      }
      
      throw new Error(`Token refresh failed: ${errorData.error_description}`);
    }
    
    // Get and store new tokens
    const tokens = await response.json();
    storeTokens(tokens);
    
    return tokens.access_token;
  } catch (error) {
    console.error('Error refreshing token:', error);
    // If token refresh fails, redirect to login
    logout();
    login();
  }
}
```

### Auto-refresh tokens in API requests

```javascript
async function apiRequest(url, options = {}) {
  // Check if token is expired and refresh if needed
  if (isTokenExpired()) {
    await refreshTokens();
  }
  
  // Get the access token
  const accessToken = getAccessToken();
  if (!accessToken) {
    throw new Error('No access token available');
  }
  
  // Set up the request with the access token
  const requestOptions = {
    ...options,
    headers: {
      ...options.headers,
      'Authorization': `Bearer ${accessToken}`
    }
  };
  
  // Make the API request
  let response = await fetch(url, requestOptions);
  
  // If the token is expired (401), try refreshing once
  if (response.status === 401) {
    const newToken = await refreshTokens();
    
    if (newToken) {
      // Update the authorization header with the new token
      requestOptions.headers.Authorization = `Bearer ${newToken}`;
      
      // Retry the request with the new token
      response = await fetch(url, requestOptions);
    }
  }
  
  return response;
}
```

## Logout Flow

### NextJS Logout (Recommended)

In NextJS applications, logout is handled by the Auth0 SDK:

```jsx
// Simple logout button component
import { useUser } from '@auth0/nextjs-auth0/client';
import Link from 'next/link';

export function LogoutButton() {
  const { user } = useUser();
  
  if (!user) return null;
  
  return (
    <Link href="/api/auth/logout">
      <button>Logout</button>
    </Link>
  );
}
```

The logout API route is automatically created by the SDK in `pages/api/auth/[...auth0].js`. You can customize the logout behavior:

```javascript
// pages/api/auth/[...auth0].js
import { handleAuth, handleLogout } from '@auth0/nextjs-auth0';

export default handleAuth({
  // ...other handlers
  logout: handleLogout({
    returnTo: process.env.AUTH0_BASE_URL || 'https://app-dev.birddogit.com'
  })
});
```

This will:
1. End the local session in NextJS
2. Redirect to Auth0 to end the Auth0 session 
3. Redirect back to your application

### Custom API-based Logout for Token Revocation

If you need to revoke tokens explicitly (optional as Auth0 handles session end):

```javascript
// pages/api/logout-with-revocation.js
import { getAccessToken, withApiAuthRequired } from '@auth0/nextjs-auth0';

export default withApiAuthRequired(async function logout(req, res) {
  try {
    // Get the current access token
    const { accessToken } = await getAccessToken(req, res);
    
    // Optional: Revoke the token with your Auth0 Adapter service
    await fetch('https://auth-dev.birddogit.com/auth/revoke', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        token: accessToken,
        token_hint: 'access_token'
      })
    });
    
    // Redirect to the standard logout path
    res.redirect('/api/auth/logout');
  } catch (error) {
    console.error('Logout error:', error);
    res.redirect('/api/auth/logout'); // Fall back to standard logout
  }
});
```

### Client-Side Logout (Alternative)

For client-side applications or testing:

```javascript
async function logout() {
  // Get the access token for revocation
  const accessToken = getAccessToken();
  
  // Only call the revoke endpoint if we have a token
  if (accessToken) {
    try {
      await fetch('https://auth-dev.birddogit.com/auth/revoke', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          token: accessToken,
          token_hint: 'access_token'
        })
      });
    } catch (error) {
      console.error('Error revoking token:', error);
      // Continue with logout even if revocation fails
    }
  }
  
  // Clear local tokens
  localStorage.removeItem('access_token');
  localStorage.removeItem('refresh_token');
  localStorage.removeItem('id_token');
  localStorage.removeItem('token_expiry');
  
  // Redirect to login page or home
  window.location.href = '/';
}
```

## Permission Checks

### Check user permissions for resources

```javascript
async function checkPermission(resource, resourceId, action) {
  try {
    const response = await apiRequest('https://auth-dev.birddogit.com/auth/check-permission', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        resource,
        resourceId,
        action
      })
    });
    
    if (!response.ok) {
      // Permission denied or error
      return false;
    }
    
    const data = await response.json();
    return data.allowed;
  } catch (error) {
    console.error('Permission check error:', error);
    return false;
  }
}

// Example usage:
async function canUserEditProperty(propertyId) {
  return await checkPermission('property', propertyId, 'edit');
}
```

## Error Handling

### Handle common authentication errors

```javascript
class AuthError extends Error {
  constructor(message, code, description) {
    super(message);
    this.name = 'AuthError';
    this.code = code;
    this.description = description;
  }
}

async function handleAuthenticationError(response) {
  // Parse error response
  const errorData = await response.json();
  
  switch (errorData.error) {
    case 'invalid_token':
      // Token is invalid, attempt refresh or redirect to login
      if (await refreshTokens()) {
        return true; // Refresh successful
      }
      login();
      return false;
    
    case 'expired_token':
      // Token is expired, attempt refresh
      if (await refreshTokens()) {
        return true; // Refresh successful
      }
      login();
      return false;
    
    case 'insufficient_permissions':
      // User doesn't have permission
      throw new AuthError(
        'You do not have permission to perform this action',
        'insufficient_permissions',
        errorData.error_description
      );
    
    default:
      // Generic auth error
      throw new AuthError(
        'Authentication error',
        errorData.error,
        errorData.error_description
      );
  }
}
```

## Sample Integration Code

### Complete auth service for client applications

```javascript
// auth-service.js - A complete authentication service for client applications

class BirdDogAuthService {
  constructor(config) {
    this.config = {
      domain: config.domain || 'birddog-dev.us.auth0.com',
      clientId: config.clientId,
      audience: config.audience || 'https://auth-dev.birddogit.com',
      redirectUri: config.redirectUri || window.location.origin + '/callback',
      scope: config.scope || 'openid profile email offline_access',
      apiUrl: config.apiUrl || 'https://auth-dev.birddogit.com'
    };
    
    // Bind methods to this
    this.login = this.login.bind(this);
    this.logout = this.logout.bind(this);
    this.handleCallback = this.handleCallback.bind(this);
    this.isAuthenticated = this.isAuthenticated.bind(this);
    this.getUser = this.getUser.bind(this);
    this.getAccessToken = this.getAccessToken.bind(this);
    this.checkPermission = this.checkPermission.bind(this);
    this.apiRequest = this.apiRequest.bind(this);
  }
  
  // Authentication Methods
  
  login() {
    const state = this._generateRandomString(32);
    localStorage.setItem('auth_state', state);
    
    const authUrl = `https://${this.config.domain}/authorize?` +
      `client_id=${this.config.clientId}&` +
      `redirect_uri=${encodeURIComponent(this.config.redirectUri)}&` +
      `response_type=code&` +
      `state=${state}&` +
      `audience=${encodeURIComponent(this.config.audience)}&` +
      `scope=${encodeURIComponent(this.config.scope)}`;
    
    window.location.href = authUrl;
  }
  
  async handleCallback() {
    const urlParams = new URLSearchParams(window.location.search);
    const code = urlParams.get('code');
    const state = urlParams.get('state');
    const storedState = localStorage.getItem('auth_state');
    
    if (!code || state !== storedState) {
      throw new Error('Invalid authentication response');
    }
    
    localStorage.removeItem('auth_state');
    
    try {
      const response = await fetch(`${this.config.apiUrl}/auth/token`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          code,
          redirect_uri: this.config.redirectUri
        })
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(`Token exchange failed: ${errorData.error_description}`);
      }
      
      const tokens = await response.json();
      this._storeTokens(tokens);
      
      return tokens;
    } catch (error) {
      console.error('Error in auth callback:', error);
      throw error;
    }
  }
  
  async logout() {
    const accessToken = this.getAccessToken();
    
    if (accessToken) {
      try {
        await fetch(`${this.config.apiUrl}/auth/revoke`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            token: accessToken,
            token_hint: 'access_token'
          })
        });
      } catch (error) {
        console.error('Error revoking token:', error);
      }
    }
    
    this._clearTokens();
  }
  
  // Token Management
  
  getAccessToken() {
    return localStorage.getItem('access_token');
  }
  
  isAuthenticated() {
    return !!this.getAccessToken() && !this._isTokenExpired();
  }
  
  getUser() {
    const idToken = localStorage.getItem('id_token');
    if (!idToken) return null;
    
    try {
      const payload = JSON.parse(atob(idToken.split('.')[1]));
      return {
        userId: payload.sub,
        email: payload.email,
        name: payload.name,
        roles: payload['https://birddogit.com/roles'] || [],
        permissions: payload.permissions || []
      };
    } catch (error) {
      console.error('Error parsing ID token:', error);
      return null;
    }
  }
  
  async refreshTokens() {
    const refreshToken = localStorage.getItem('refresh_token');
    if (!refreshToken) {
      return null;
    }
    
    try {
      const response = await fetch(`${this.config.apiUrl}/auth/refresh`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          refresh_token: refreshToken
        })
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        
        if (errorData.error === 'expired_token') {
          this._clearTokens();
          return null;
        }
        
        throw new Error(`Token refresh failed: ${errorData.error_description}`);
      }
      
      const tokens = await response.json();
      this._storeTokens(tokens);
      
      return tokens.access_token;
    } catch (error) {
      console.error('Error refreshing token:', error);
      return null;
    }
  }
  
  // Authorization Methods
  
  async checkPermission(resource, resourceId, action) {
    try {
      const response = await this.apiRequest(`${this.config.apiUrl}/auth/check-permission`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          resource,
          resourceId,
          action
        })
      });
      
      if (!response.ok) {
        return false;
      }
      
      const data = await response.json();
      return data.allowed;
    } catch (error) {
      console.error('Permission check error:', error);
      return false;
    }
  }
  
  // API Request Helper
  
  async apiRequest(url, options = {}) {
    // Check if token is expired and refresh if needed
    if (this._isTokenExpired()) {
      await this.refreshTokens();
    }
    
    // Get the access token
    const accessToken = this.getAccessToken();
    if (!accessToken) {
      throw new Error('No access token available');
    }
    
    // Set up the request with the access token
    const requestOptions = {
      ...options,
      headers: {
        ...options.headers,
        'Authorization': `Bearer ${accessToken}`
      }
    };
    
    // Make the API request
    let response = await fetch(url, requestOptions);
    
    // If the token is expired (401), try refreshing once
    if (response.status === 401) {
      const newToken = await this.refreshTokens();
      
      if (newToken) {
        // Update the authorization header with the new token
        requestOptions.headers.Authorization = `Bearer ${newToken}`;
        
        // Retry the request with the new token
        response = await fetch(url, requestOptions);
      } else {
        // If refresh failed and we're not already on the login page, redirect
        if (!window.location.pathname.includes('/login')) {
          this.login();
        }
      }
    }
    
    return response;
  }
  
  // Internal Helpers
  
  _storeTokens(tokens) {
    localStorage.setItem('access_token', tokens.access_token);
    if (tokens.refresh_token) {
      localStorage.setItem('refresh_token', tokens.refresh_token);
    }
    if (tokens.id_token) {
      localStorage.setItem('id_token', tokens.id_token);
    }
    localStorage.setItem('token_expiry', Date.now() + (tokens.expires_in * 1000));
  }
  
  _clearTokens() {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('id_token');
    localStorage.removeItem('token_expiry');
  }
  
  _isTokenExpired() {
    const expiry = localStorage.getItem('token_expiry');
    // Return true if token is expired or will expire in the next 5 minutes
    return !expiry || parseInt(expiry) <= (Date.now() + 5 * 60 * 1000);
  }
  
  _generateRandomString(length) {
    const charset = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';
    const values = new Uint32Array(length);
    window.crypto.getRandomValues(values);
    for (let i = 0; i < length; i++) {
      result += charset[values[i] % charset.length];
    }
    return result;
  }
}

// Example usage:
// const authService = new BirdDogAuthService({
//   clientId: 'YOUR_CLIENT_ID',
//   redirectUri: 'https://your-app.com/callback'
// });
```

### React example integration

```jsx
// React Auth Context Example
import React, { createContext, useContext, useState, useEffect } from 'react';
import { BirdDogAuthService } from './auth-service';

// Create the auth context
const AuthContext = createContext();

// Auth provider component
export const AuthProvider = ({ children }) => {
  const [authService] = useState(() => new BirdDogAuthService({
    clientId: process.env.REACT_APP_AUTH0_CLIENT_ID,
    redirectUri: window.location.origin + '/callback'
  }));
  
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  
  useEffect(() => {
    const initAuth = async () => {
      if (authService.isAuthenticated()) {
        setUser(authService.getUser());
      }
      setLoading(false);
    };
    
    initAuth();
  }, [authService]);
  
  const login = () => {
    authService.login();
  };
  
  const logout = async () => {
    await authService.logout();
    setUser(null);
    window.location.href = '/';
  };
  
  const handleCallback = async () => {
    setLoading(true);
    await authService.handleCallback();
    setUser(authService.getUser());
    setLoading(false);
  };
  
  const checkPermission = async (resource, resourceId, action) => {
    return await authService.checkPermission(resource, resourceId, action);
  };
  
  const apiRequest = async (url, options) => {
    return await authService.apiRequest(url, options);
  };
  
  return (
    <AuthContext.Provider
      value={{
        isAuthenticated: authService.isAuthenticated(),
        user,
        loading,
        login,
        logout,
        handleCallback,
        checkPermission,
        apiRequest
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

// Custom hook to use the auth context
export const useAuth = () => useContext(AuthContext);

// Example usage in components:
// const LoginButton = () => {
//   const { isAuthenticated, login } = useAuth();
//   return !isAuthenticated && <button onClick={login}>Log In</button>;
// };
```

### Vue.js example integration

```javascript
// Vue.js Auth Plugin Example
import { BirdDogAuthService } from './auth-service';

export default {
  install(app, options) {
    const authService = new BirdDogAuthService({
      clientId: options.clientId,
      redirectUri: options.redirectUri || window.location.origin + '/callback'
    });
    
    const auth = {
      service: authService,
      user: null,
      loading: true,
      error: null,
      
      isAuthenticated() {
        return authService.isAuthenticated();
      },
      
      getUser() {
        return this.user || authService.getUser();
      },
      
      async login() {
        authService.login();
      },
      
      async logout() {
        await authService.logout();
        this.user = null;
        window.location.href = '/';
      },
      
      async handleCallback() {
        this.loading = true;
        this.error = null;
        
        try {
          await authService.handleCallback();
          this.user = authService.getUser();
        } catch (error) {
          this.error = error;
          console.error('Auth callback error:', error);
        } finally {
          this.loading = false;
        }
      },
      
      async checkPermission(resource, resourceId, action) {
        return await authService.checkPermission(resource, resourceId, action);
      },
      
      async apiRequest(url, options) {
        return await authService.apiRequest(url, options);
      }
    };
    
    // Initialize auth
    const initAuth = () => {
      auth.loading = true;
      if (authService.isAuthenticated()) {
        auth.user = authService.getUser();
      }
      auth.loading = false;
    };
    
    initAuth();
    
    // Add to app global properties
    app.config.globalProperties.$auth = auth;
    app.provide('auth', auth);
  }
};

// Usage in main.js:
// import AuthPlugin from './auth-plugin';
// app.use(AuthPlugin, {
//   clientId: 'YOUR_CLIENT_ID',
//   redirectUri: 'https://your-app.com/callback'
// });
```

## Security Best Practices

### Best Practices for Server-Side Applications

1. **Token Storage**
   - Store tokens in server-side sessions, never in browser storage
   - Use secure, HTTP-only cookies for session management
   - Set appropriate expiration times for session cookies
   - Enable the "secure" flag in production environments

2. **CSRF Protection**
   - Implement CSRF tokens for all state-changing operations
   - Validate origin/referrer headers for API requests
   - Use SameSite=Strict cookie attribute

3. **Token Management**
   - Automatically refresh tokens before they expire
   - Implement token validation with proper audience and issuer checks
   - Store refresh tokens with higher security than access tokens
   - Create an audit trail of token issuance and usage

4. **Secure API Gateway Integration**
   - Validate tokens at the gateway level
   - Implement rate limiting per user/API
   - Use mutual TLS for service-to-service communication

5. **Error Handling and Monitoring**
   - Implement proper logging for authentication events
   - Monitor for suspicious authentication patterns
   - Create alerts for multiple failed login attempts
   - Standardize error responses without revealing sensitive information

6. **Comprehensive Logout**
   - Implement server-side session termination
   - Revoke tokens at Auth0
   - Clear all cookies and session data
   - Redirect to Auth0 logout endpoint to terminate SSO session

7. **Role-Based Access Control**
   - Always enforce permissions server-side
   - Never trust client-side role assertions
   - Implement fine-grained access control

8. **Security Headers**
   - Set Content-Security-Policy to prevent XSS
   - Use X-Frame-Options to prevent clickjacking
   - Implement X-Content-Type-Options and Referrer-Policy

### Best Practices for Client-Side Applications

1. **Client-Side Security** (for SPAs or testing)
   - Never store tokens in localStorage or sessionStorage in production
   - Use the Auth0 SPA SDK with in-memory token storage
   - Implement proper state validation to prevent CSRF
   - Refresh tokens proactively before they expire

2. **API Request Security**
   - Always use HTTPS for API calls
   - Include proper authorization headers
   - Implement response validation
   - Handle 401 responses with automatic token refresh

3. **User Experience**
   - Provide clear login/logout feedback
   - Implement silent authentication when appropriate
   - Handle session timeouts gracefully
   - Provide self-service options for account recovery

By following these guidelines, your client application will securely integrate with the BirdDog Auth Service, providing a seamless and secure authentication experience for your users.