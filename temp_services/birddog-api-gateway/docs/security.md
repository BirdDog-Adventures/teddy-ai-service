# Security Design

This document outlines the security design for the BirdDog API Gateway, including authentication, authorization, rate limiting, and other security controls.

## Overview

The API Gateway acts as the primary security boundary for all client interactions with BirdDog's microservices. It enforces consistent security policies, manages authentication and authorization, and provides protection against common attack vectors.

## Authentication

### JWT-Based Authentication

The API Gateway uses JSON Web Tokens (JWT) for authentication:

1. **Token Validation**: The gateway validates the signature, expiry, and issuer of JWTs using Auth0's JWKS (JSON Web Key Set).
2. **Caching Strategy**: JWT validation results are cached in Redis to improve performance.
3. **Token Forwarding**: After validation, the user context is passed to backend services.

```typescript
// Authentication flow
Client ---> API Gateway ---> Auth0 JWKS ---> Backend Services
                  |                |
                  +--> Redis Cache +
```

### JWT Validation Process

1. Extract the token from the Authorization header
2. Check the token format and extract the key ID (kid)
3. Retrieve the corresponding public key from JWKS or from cache
4. Validate the token signature
5. Verify token claims (expiry, issuer, audience)
6. Cache the validation result in Redis with appropriate TTL
7. On successful validation, attach the user information to the request

### Auth0 Integration

The API Gateway integrates with Auth0 for identity management:

- **JWKS Endpoint**: `/well-known/jwks.json` for retrieving public keys
- **Token Issuance**: Auth0 issues tokens with custom claims for authorization
- **Key Rotation**: Support for automatic key rotation with cache invalidation
- **Token Expiry**: Configuration for appropriate token lifetime

## Authorization

### Role-Based Access Control (RBAC)

The API Gateway implements basic RBAC through JWT scopes:

1. **Scope Validation**: Verify the user has required scopes for each endpoint
2. **Route Configuration**: Define required scopes in route configuration
3. **Fine-Grained Control**: Support for multiple scope requirements per endpoint

### Example Route Configuration with Authorization

```typescript
{
  path: '/api/v1/events/*',
  service: 'event-ingestion-api.birddog-events.svc.cluster.local',
  port: 80,
  authentication: {
    required: true,
    scopes: ['events:write']
  }
}
```

## Rate Limiting

### Token Bucket Algorithm

The API Gateway implements rate limiting using a token bucket algorithm:

1. **Per-Client Limiting**: Rate limits applied per user ID or IP address
2. **Configurable Rates**: Customizable request rates per endpoint
3. **Burst Handling**: Support for short burst traffic with configurable burst size
4. **Redis Implementation**: Distributed rate limiting using Redis

### Rate Limit Response

When rate limits are exceeded, the client receives:

```
HTTP/1.1 429 Too Many Requests
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 0
X-RateLimit-Reset: 30
Content-Type: application/json

{
  "success": false,
  "code": "RATE_LIMIT_EXCEEDED",
  "message": "Too many requests, please try again later",
  "status": 429,
  "timestamp": "2025-03-29T12:34:56.789Z"
}
```

## Circuit Breaker

The gateway implements a circuit breaker pattern to protect against cascading failures:

1. **Failure Detection**: Track failures for backend services
2. **Circuit States**: Implement closed, open, and half-open states
3. **Automatic Recovery**: Transition from open to half-open based on timeout
4. **Threshold Configuration**: Configurable failure threshold per service

## Transport Security

### TLS Configuration

All communications use TLS with secure configurations:

1. **TLS Version**: Minimum TLS 1.2, preferring TLS 1.3
2. **Ciphers**: Strong cipher suite preferences
3. **Certificate Management**: Automated certificate management with LetsEncrypt
4. **HSTS**: HTTP Strict Transport Security headers

## Security Headers

The API Gateway sets the following security headers for all responses:

```
Strict-Transport-Security: max-age=31536000; includeSubDomains
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
Content-Security-Policy: default-src 'none'
X-XSS-Protection: 1; mode=block
Cache-Control: no-store
Pragma: no-cache
```

## CORS Policy

The API Gateway implements a strict CORS policy:

1. **Origin Validation**: Whitelist of allowed origins
2. **Preflight Requests**: Support for OPTIONS preflight requests
3. **Credentials**: Configurable credentials support
4. **Headers**: Strict control of allowed headers

## Request Validation

### Input Validation

The API Gateway performs basic request validation:

1. **Size Limits**: Enforce reasonable limits on request sizes
2. **Content Types**: Validate Content-Type headers
3. **Method Validation**: Ensure HTTP method is supported for the route

## Secrets Management

### Secure Handling of Credentials

1. **Environment Variables**: Sensitive configuration loaded from environment
2. **Secret Storage**: Integration with Google Secret Manager
3. **Key Rotation**: Support for credential rotation without downtime
4. **Minimal Scope**: Principle of least privilege for all credentials

## Logging and Auditing

### Security Event Logging

The API Gateway logs security-relevant events:

1. **Authentication Events**: Successful and failed authentication attempts
2. **Authorization Failures**: Access denied events with context
3. **Rate Limit Triggers**: Rate limit threshold exceeded events
4. **Non-Repudiation**: Maintain logs of all security decisions

### PII Handling

1. **Data Minimization**: Log only necessary information
2. **Redaction**: Automatically redact PII from logs
3. **Retention Policy**: Time-based log retention and purging

## Security Monitoring

### Anomaly Detection

1. **Request Patterns**: Monitor for unusual request patterns
2. **Authentication Failures**: Alert on authentication failure spikes
3. **Rate Limit Breaches**: Track and alert on consistent rate limit breaches

## Vulnerabilities and Patching

### Vulnerability Management

1. **Dependency Scanning**: Regular scanning of dependencies for vulnerabilities
2. **Container Scanning**: Security scanning of container images
3. **Patch Management**: Process for rapid security patching
4. **Security Updates**: Prioritization of security-related updates

## Threat Modeling

### Identified Threats and Mitigations

| Threat | Risk Level | Mitigation |
|--------|------------|------------|
| Authentication bypass | High | JWT validation, no local authentication |
| Authorization bypass | High | Scope validation, route configuration |
| Denial of service | Medium | Rate limiting, circuit breaker |
| Man-in-the-middle | Medium | TLS, security headers |
| Injection attacks | Medium | Input validation, no direct DB access |
| Data exposure | Medium | Minimal logging, PII redaction |
| Dependency vulnerabilities | Medium | Regular scanning and updates |

## Security Testing

### Security Testing Approach

1. **Static Analysis**: SAST tools integrated into CI/CD
2. **Dynamic Testing**: Regular DAST against deployed instances
3. **Dependency Scanning**: Automated vulnerability scanning
4. **Penetration Testing**: Annual pen testing of the gateway
5. **Security Review**: Security review of architecture changes