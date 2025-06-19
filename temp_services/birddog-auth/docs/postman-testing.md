# Testing BirdDog Auth Service with Postman

This guide provides comprehensive instructions for testing the BirdDog Auth Service using Postman across local, development, and staging environments.

## Environment Setup

### 1. Create Environments in Postman

Create separate environments for each testing context:

#### Local Environment
```
{
  "auth0_domain": "birddog-dev.us.auth0.com",
  "auth0_audience": "https://auth-dev.birddogit.com",
  "api_url": "http://localhost:8080",
  "client_id": "YOUR_AUTH0_CLIENT_ID",
  "client_secret": "YOUR_AUTH0_CLIENT_SECRET",
  "access_token": "",
  "refresh_token": "",
  "id_token": ""
}
```

#### Development Environment
```
{
  "auth0_domain": "birddog-dev.us.auth0.com",
  "auth0_audience": "https://auth-dev.birddogit.com", 
  "api_url": "https://auth-dev.birddogit.com",
  "client_id": "YOUR_AUTH0_CLIENT_ID",
  "client_secret": "YOUR_AUTH0_CLIENT_SECRET",
  "access_token": "",
  "refresh_token": "",
  "id_token": ""
}
```

#### Staging Environment
```
{
  "auth0_domain": "birddog-staging.us.auth0.com",
  "auth0_audience": "https://auth-stage.birddogit.com",
  "api_url": "https://auth-stage.birddogit.com",
  "client_id": "YOUR_AUTH0_CLIENT_ID",
  "client_secret": "YOUR_AUTH0_CLIENT_SECRET",
  "access_token": "",
  "refresh_token": "",
  "id_token": ""
}
```

### 2. Import the Postman Collection and Environments

We've provided pre-configured Postman files to get you started quickly:

1. Import the Postman Collection:
   - [BirdDog Auth Collection JSON file](../postman/birddog-auth-collection.json)

2. Import the appropriate environment file for your testing context:
   - [Local Environment](../postman/local-environment.json)
   - [Development Environment](../postman/dev-environment.json)
   - [Staging Environment](../postman/stage-environment.json)

3. Update the environment variables with your actual Auth0 client credentials

## Authentication Methods

### Method 1: Authorization Code Flow (Interactive)

This method simulates the full authentication flow a user would experience:

1. In Postman, create a new request in your collection
2. Go to the Authorization tab and select OAuth 2.0
3. Configure the following settings:
   - Token Name: BirdDog Auth Token
   - Grant Type: Authorization Code
   - Callback URL: https://oauth.pstmn.io/v1/callback
   - Auth URL: https://{{auth0_domain}}/authorize
   - Access Token URL: {{api_url}}/auth/token
   - Client ID: {{client_id}}
   - Client Secret: {{client_secret}}
   - Scope: openid profile email offline_access
   - State: auto-generate
   - Client Authentication: Send as Basic Auth header

4. Click "Get New Access Token" and follow the login flow
5. After successful authentication, click "Use Token"
6. Add a script in the "Tests" tab to automatically save tokens:

```javascript
const responseJson = pm.response.json();
if (responseJson.access_token) {
  pm.environment.set("access_token", responseJson.access_token);
  console.log("Access token saved to environment");
}
if (responseJson.refresh_token) {
  pm.environment.set("refresh_token", responseJson.refresh_token);
  console.log("Refresh token saved to environment");
}
if (responseJson.id_token) {
  pm.environment.set("id_token", responseJson.id_token);
  console.log("ID token saved to environment");
}
```

### Method 2: Getting Test Tokens from Auth0 Dashboard

If you need test tokens without interactive login:

1. Log in to the Auth0 Dashboard for your environment
2. Navigate to Applications > APIs > Your API (BirdDog API)
3. Select the "Test" tab
4. Under "OAuth 2.0 Playground", configure:
   - Application: Select your client application
   - Grant Type: Client Credentials
   - Audience: Your API audience (https://auth-dev.birddogit.com)
5. Click "Execute" to get tokens
6. Copy the returned tokens into your Postman environment variables

### Method 3: Direct API Access

For more direct API testing:

1. Create a POST request to `https://{{auth0_domain}}/oauth/token`
2. Set the Content-Type header to `application/json`
3. Add this JSON body:

```json
{
  "grant_type": "client_credentials",
  "client_id": "{{client_id}}",
  "client_secret": "{{client_secret}}",
  "audience": "{{auth0_audience}}"
}
```

4. Send the request and save the returned tokens to your environment

## API Endpoints to Test

### 1. Health Check

**Request**: GET `{{api_url}}/health`

**Purpose**: Verify the service is running properly and check component health

**Expected Response**:
```json
{
  "status": "healthy",
  "version": "0.1.0",
  "environment": "development",
  "timestamp": "2025-03-28T14:30:00.000Z",
  "components": {
    "jwks": "healthy",
    "redis": "healthy"
  }
}
```

### 2. Token Verification

**Request**: GET `{{api_url}}/auth/verify`

**Headers**:
- Authorization: Bearer {{access_token}}

**Purpose**: Verify a JWT token is valid and fetch user information

**Expected Response**:
```json
{
  "valid": true,
  "user": {
    "user_id": "bd_123456",
    "email": "user@example.com",
    "roles": ["hunter"],
    "permissions": ["book:read", "book:create"]
  },
  "token_info": {
    "expires_at": "2025-03-28T15:30:00.000Z",
    "issued_at": "2025-03-28T14:30:00.000Z"
  }
}
```

### 3. Debug Token (Non-production only)

**Request**: GET `{{api_url}}/auth/debug-token`

**Headers**:
- Authorization: Bearer {{access_token}}

**Purpose**: Get detailed token information for debugging

**Expected Response**:
```json
{
  "token_info": {
    "subject": "auth0|123456",
    "audience": "https://auth-dev.birddogit.com",
    "issuer": "https://birddog-dev.us.auth0.com/",
    "jwt_id": "abc123def456",
    "issued_at": "2025-03-28T14:30:00.000Z",
    "expires_at": "2025-03-28T15:30:00.000Z",
    "expires_in": "3600 seconds",
    "claims": {
      "https://birddogit.com/roles": ["hunter"],
      "https://birddogit.com/user_id": "bd_123456"
    }
  },
  "custom_claims": {
    "roles": ["hunter"],
    "permissions": ["book:read", "book:create"]
  }
}
```

### 4. Refresh Token

**Request**: POST `{{api_url}}/auth/refresh`

**Headers**:
- Content-Type: application/json

**Body**:
```json
{
  "refresh_token": "{{refresh_token}}"
}
```

**Purpose**: Get a new access token using a refresh token

**Expected Response**:
```json
{
  "success": true,
  "access_token": "new-access-token",
  "refresh_token": "new-or-same-refresh-token",
  "token_type": "Bearer",
  "expires_in": 86400
}
```

**Test Script**:
```javascript
const responseJson = pm.response.json();
if (responseJson.access_token) {
  pm.environment.set("access_token", responseJson.access_token);
}
if (responseJson.refresh_token) {
  pm.environment.set("refresh_token", responseJson.refresh_token);
}
```

### 5. Token Exchange (Auth Code)

**Request**: POST `{{api_url}}/auth/token`

**Headers**:
- Content-Type: application/json

**Body**:
```json
{
  "code": "authorization-code-from-auth0",
  "redirect_uri": "https://oauth.pstmn.io/v1/callback"
}
```

**Purpose**: Exchange an authorization code for tokens

**Expected Response**:
```json
{
  "success": true,
  "access_token": "new-access-token",
  "refresh_token": "refresh-token",
  "id_token": "id-token",
  "token_type": "Bearer",
  "expires_in": 86400
}
```

### 6. Revoke Token

**Request**: POST `{{api_url}}/auth/revoke`

**Headers**:
- Content-Type: application/json

**Body**:
```json
{
  "token": "{{access_token}}",
  "token_hint": "access_token"
}
```

**Purpose**: Revoke a token (for logout)

**Expected Response**:
```json
{
  "success": true
}
```

### 7. Check Permission

**Request**: POST `{{api_url}}/auth/check-permission`

**Headers**:
- Content-Type: application/json
- Authorization: Bearer {{access_token}}

**Body**:
```json
{
  "resource": "property",
  "resourceId": "prop_123456",
  "action": "read"
}
```

**Purpose**: Check if the user has permission to perform an action on a resource

**Expected Response**:
```json
{
  "allowed": true,
  "user": {
    "user_id": "bd_123456",
    "roles": ["hunter"]
  }
}
```

## Testing Flows

### Basic Authentication Flow

1. Execute the Health Check request to ensure the service is running
2. Obtain a token (using any of the 3 methods described above)
3. Verify the token using the Token Verification endpoint
4. Inspect the token details using the Debug Token endpoint
5. Refresh the token using the Refresh Token endpoint
6. Revoke the token using the Revoke Token endpoint

### Role-Based Testing

1. Obtain tokens for users with different roles:
   - Hunter user
   - Landowner user
   - Admin user
2. Test permission checks with different resource/action combinations
3. Verify the permissions align with the expected role capabilities

### Error Scenario Testing

Test the following scenarios:

1. **Expired Token**: Use a token that has expired
   - Expected: 401 Unauthorized response

2. **Invalid Token Format**: Use a malformed token
   - Expected: 401 Unauthorized with error code "invalid_token_format"

3. **Missing Token**: Omit the token in authentication requests
   - Expected: 401 Unauthorized with error code "missing_token"

4. **Insufficient Permissions**: Use a token with insufficient permissions
   - Expected: 403 Forbidden with error code "insufficient_permissions"

5. **Invalid Refresh Token**: Use an invalid or expired refresh token
   - Expected: 400 Bad Request with error code "invalid_token"

## Postman Collection Runner

Use Postman's Collection Runner to execute multiple requests in sequence for automated testing:

1. Select your BirdDog Auth collection
2. Click "Run" to open the Collection Runner
3. Select the environment (Local, Dev, or Staging)
4. Select the requests to run in order
5. Click "Run" to execute the test suite

## Troubleshooting

### Common Issues and Solutions

1. **CORS Errors** and **Callback URL Mismatch**:
   - Ensure the correct domains are included in the ALLOWED_ORIGINS environment variable
   - For local testing, add http://localhost:8080 to allowed origins
   - If you're using interactive login with Postman, ensure `https://oauth.pstmn.io` is added to:
     - Your Auth0 application's Allowed Web Origins (in Auth0 dashboard)
     - The CORS origins in your application config (in env.dev.ts/env.prod.ts)
   - Without this configuration, you'll see "Callback URL mismatch" errors during interactive login

2. **Invalid Client Error**:
   - Double-check your Auth0 client ID and client secret
   - Ensure the client is authorized for the specific API

3. **Connection Refused**:
   - For local testing, ensure Docker containers are running
   - Check that the ports are correctly mapped (8080:8080)

4. **Token Validation Failures**:
   - Check that your Auth0 tenant is correctly configured
   - Ensure the audience matches your API identifier
   - Verify the JWT namespace is set to https://birddogit.com/

5. **Redis Errors**:
   - For local testing, check if Redis is running and properly configured
   - Verify Redis credentials if using authentication

### Logs and Debugging

To troubleshoot further:

1. **View Docker Logs**:
   ```bash
   docker compose logs auth-adapter
   ```

2. **Check Auth0 Logs**:
   - Go to Auth0 Dashboard > Monitoring > Logs
   - Look for failed login attempts or token issues

3. **Enable Debug Mode**:
   - Set LOG_LEVEL=debug in your environment variables
   - Restart the service to see detailed logs

## Creating Test Users

For comprehensive testing, create the following test users in your Auth0 tenant:

1. **Hunter User**:
   - Email: hunter@example.com
   - Role: hunter
   - Permissions: profile:read, profile:edit, hunts:read, hunts:book

2. **Landowner User**:
   - Email: landowner@example.com
   - Role: landowner
   - Permissions: profile:read, profile:edit, property:manage, bookings:manage

3. **Admin User**:
   - Email: admin@example.com
   - Role: admin
   - Permissions: admin:access, users:manage, properties:manage

This allows you to test all roles and permission levels across your API endpoints.