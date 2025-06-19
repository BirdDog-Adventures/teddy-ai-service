# Auth0 Adapter Service API Reference

This document provides a reference for all endpoints exposed by the Auth0 Adapter Service.

## Base URL

The base URL for all API endpoints is:

```
https://api-{environment}.birddogit.com/auth
```

Where `{environment}` is one of: `dev`, `staging`, or empty for production.

## Authentication

All protected endpoints require a valid Auth0 JWT token in the Authorization header:

```
Authorization: Bearer {token}
```

## Endpoints

### Health Check

#### `GET /health`

Checks the health status of the service and its dependencies.

**Authentication Required**: No

**Response**:

```json
{
  "status": "healthy",
  "version": "0.1.0",
  "environment": "development",
  "timestamp": "2025-03-25T14:30:00.000Z",
  "components": {
    "jwks": "healthy",
    "redis": "healthy"
  }
}
```

Status codes:
- `200 OK`: Service is healthy
- `503 Service Unavailable`: Service is degraded

### Verify Token

#### `GET /auth/verify`

Verifies a JWT token and returns user information.

**Authentication Required**: Yes

**Response**:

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
    "expires_at": "2025-03-25T15:30:00.000Z",
    "issued_at": "2025-03-25T14:30:00.000Z"
  }
}
```

Status codes:
- `200 OK`: Token is valid
- `401 Unauthorized`: Token is invalid or expired

### Revoke Token

#### `POST /auth/revoke`

Revokes a JWT token (useful for logout).

**Authentication Required**: No

**Request Body**:

```json
{
  "token": "the-jwt-token-to-revoke",
  "token_hint": "access_token" 
}
```

**Response**:

```json
{
  "success": true
}
```

Status codes:
- `200 OK`: Token successfully revoked
- `400 Bad Request`: Invalid token or missing parameters
- `500 Internal Server Error`: Error revoking token

### Refresh Token

#### `POST /auth/refresh`

Refreshes an access token using a refresh token.

**Authentication Required**: No

**Request Body**:

```json
{
  "refresh_token": "the-refresh-token"
}
```

**Response**:

```json
{
  "success": true,
  "access_token": "new-access-token",
  "refresh_token": "new-or-same-refresh-token",
  "token_type": "Bearer",
  "expires_in": 86400
}
```

Status codes:
- `200 OK`: Token successfully refreshed
- `400 Bad Request`: Invalid refresh token or other client error
- `500 Internal Server Error`: Server error during token refresh

### Exchange Authorization Code

#### `POST /auth/token`

Exchanges an authorization code for access and refresh tokens.

**Authentication Required**: No

**Request Body**:

```json
{
  "code": "the-authorization-code",
  "redirect_uri": "https://your-app.com/callback"
}
```

**Response**:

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

Status codes:
- `200 OK`: Code successfully exchanged for tokens
- `400 Bad Request`: Invalid authorization code or other client error
- `500 Internal Server Error`: Server error during token exchange

### Check Permission

#### `POST /auth/check-permission`

Checks if the authenticated user has permission to perform an action on a resource.

**Authentication Required**: Yes

**Request Body**:

```json
{
  "resource": "property",
  "resourceId": "prop_123456",
  "action": "read"
}
```

**Response**:

```json
{
  "allowed": true,
  "user": {
    "user_id": "bd_123456",
    "roles": ["hunter"]
  }
}
```

Status codes:
- `200 OK`: Permission allowed
- `403 Forbidden`: Permission denied
- `400 Bad Request`: Missing or invalid parameters
- `401 Unauthorized`: Invalid or expired token

### Debug Token (Non-production only)

#### `GET /auth/debug-token`

Returns detailed information about the current token for debugging purposes.

**Authentication Required**: Yes

**Availability**: Only in non-production environments

**Response**:

```json
{
  "token_info": {
    "subject": "auth0|123456",
    "audience": "https://api-dev.birddogit.com",
    "issuer": "https://birddog-dev.us.auth0.com/",
    "jwt_id": "abc123def456",
    "issued_at": "2025-03-25T14:30:00.000Z",
    "expires_at": "2025-03-25T15:30:00.000Z",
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

Status codes:
- `200 OK`: Token is valid
- `401 Unauthorized`: Invalid or expired token
- `403 Forbidden`: Endpoint not available in production

## Error Responses

All endpoints return standardized error responses:

```json
{
  "error": "error_code",
  "error_description": "Human-readable error description"
}
```

Common error codes:
- `invalid_token`: The token is invalid
- `expired_token`: The token has expired
- `missing_token`: No token was provided
- `invalid_token_format`: Token format is incorrect
- `missing_parameters`: Required parameters are missing
- `insufficient_permissions`: The user doesn't have the required permissions
- `server_error`: An internal server error occurred