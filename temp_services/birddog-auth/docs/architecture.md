# Technical Architecture Document

## 1. System Overview

This document provides a detailed technical architecture for implementing BirdDog's authentication microservice using Auth0 as the identity provider. It builds upon the approved PRD and focuses on technical specifications, interfaces, and implementation details needed for development.

> **Note:** This document was last updated on March 29, 2025 to align with the current implementation and reflect all completed features for the production deployment.

### 1.1 Architecture Principles

- **Security First**: Zero-trust model with continuous verification
- **Separation of Concerns**: Clear boundaries between components
- **Speed to Market**: Phased implementation leveraging Auth0's capabilities
- **Future-Proofing**: Designing for scale while optimizing for current needs
- **Developer Experience**: Simplified integration patterns for BirdDog services

### 1.2 System Context

The authentication microservice sits between client applications and BirdDog's core services, providing:

- User authentication and identity management
- Token issuance and validation
- Role-based access control
- Security monitoring and audit logging

## 2. Component Architecture

### 2.1 High-Level Component Diagram

The system consists of the following primary components:

1. **Client Applications**
    - Next.js Web Application
    - Future Mobile Applications
    - Partner Systems
    - Admin Portal
2. **API Gateway**
    - Request routing and validation
    - Rate limiting and security enforcement
    - Authentication middleware
3. **Auth0 Tenant**
    - Core identity and authentication
    - User management
    - Login workflows
    - MFA and passwordless options
4. **Auth0 Rules & Hooks**
    - Custom token enrichment
    - Login flow customization
    - Access policy enforcement
5. **Auth0 Adapter Service**
    - Token translation and verification
    - Integration with existing services
    - Authorization helper functions
6. **Custom Authorization Service** (Future - Phase 3)
    - Advanced permission management
    - Business-specific access control logic
    - Multi-tenant support
7. **BirdDog Core Services**
    - Existing Java/Spring Boot services
    - Business logic and data management

### 2.2 Detailed Component Specifications

### 2.2.1 Auth0 Tenant Configuration

| Component | Specification |
| --- | --- |
| **Tenant Type** | Auth0 Growth Plan |
| **Region** | US or EU Region (based on primary user base) |
| **Connections** | Database (Username/Password), Google, Apple (Phase 2) |
| **User Store** | Auth0 Database (with user migration from Keycloak) |
| **MFA Providers** | Authenticator apps, SMS (only for high-value accounts) |
| **Passwordless** | Email magic links, SMS codes (Phase 2) |
| **Universal Login** | Customized UI with BirdDog branding |
| **User Metadata** | Custom fields for BirdDog-specific attributes |
| **Logout URLs** | Configured for all client applications |
| **Token Lifetime** | Access: 1 hour, Refresh: 14 days (configurable) |
| **API Identifiers** | Primary API: `https://auth.birddogit.com` |

### 2.2.2 API Gateway

| Component | Specification |
| --- | --- |
| **Technology** | Cloud-native API Gateway (GCP API Gateway or similar) |
| **Authentication** | JWT validation middleware |
| **Rate Limiting** | Per-endpoint and per-user rate limits |
| **Request Validation** | Schema validation for API requests |
| **Logging** | Request/response logging with PII filtering |
| **Circuit Breaking** | Automatic circuit breaking for failing services |
| **Caching** | Token validation results caching (1-5 minutes) |
| **Environments** | Dev, Staging, Production configurations |

### 2.2.3 Auth0 Adapter Service

| Component | Specification |
| --- | --- |
| **Technology** | Node.js microservice |
| **API Framework** | Express.js |
| **Primary Functions** | Token verification, Translation, Role mapping |
| **Deployment** | Containerized (Docker/Kubernetes) |
| **Scaling** | Horizontal scaling with load balancer |
| **Caching** | `@birddog-adventures/shared-redis` package for token and permission caching with advanced features |
| **Logging** | Structured logging to GCP |
| **Metrics** | Prometheus/Grafana integration |
| **Testing** | Jest for unit tests, Supertest for API tests |

### 2.2.4 Custom Authorization Service (Future - Phase 3)

| Component | Specification |
| --- | --- |
| **Technology** | Node.js or Java microservice |
| **Data Store** | PostgreSQL for permission data |
| **Caching** | Redis for permission evaluation caching |
| **API Style** | RESTful for management, gRPC for high-performance checking |
| **Performance** | <20ms p95 for permission checks |
| **Deployment** | Containerized (Kubernetes) |
| **Core Features** | RBAC, ABAC, Permission inheritance, Multi-tenancy |

## 3. Authentication and Authorization Flows

### 3.1 Authentication Flow

```mermaid
sequenceDiagram
    participant User
    participant WebApp as Web App (Next.js)
    participant Auth0 as Auth0 Universal Login
    participant API as API Gateway
    participant Adapter as Auth0 Adapter
    participant Core as BirdDog Core Services

    User->>WebApp: Attempts to access protected page
    WebApp->>WebApp: Checks for valid token
    WebApp->>Auth0: Redirects to Auth0 login (OIDC)
    Auth0->>Auth0: Authenticates user
    Auth0->>Auth0: Issues access & refresh tokens
    Auth0->>WebApp: Redirects with tokens
    WebApp->>WebApp: Stores tokens securely
    WebApp->>API: API request with access token
    API->>API: Validates token signature
    API->>Adapter: Forwards request with token
    Adapter->>Adapter: Verifies token, extracts claims
    Adapter->>Core: Forwards request with user context
    Core->>Core: Processes request
    Core->>Adapter: Response
    Adapter->>API: Response
    API->>WebApp: Response
    WebApp->>User: Displays protected content

```

### 3.2 Token Refresh Flow

```mermaid
sequenceDiagram
    participant WebApp as Web App (Next.js)
    participant Auth0 as Auth0 Authentication API
    participant API as API Gateway

    WebApp->>WebApp: Detects expired access token
    WebApp->>Auth0: Requests new token (refresh_token grant)
    Auth0->>Auth0: Validates refresh token
    Auth0->>Auth0: Issues new access token
    Auth0->>WebApp: Returns new access token
    WebApp->>WebApp: Updates stored token
    WebApp->>API: Continues with API requests

```

### 3.3 Authorization Flow

**Phase 1-2 (Using Auth0 roles)**:

```mermaid
sequenceDiagram
    participant WebApp as Web App
    participant API as API Gateway
    participant Auth0 as Auth0 Rules
    participant Adapter as Auth0 Adapter
    participant Core as BirdDog Core Service

    WebApp->>API: Request with JWT
    API->>Adapter: Forward request
    Adapter->>Adapter: Extract roles from JWT
    Adapter->>Adapter: Check basic role permissions
    Adapter->>Core: Request with role context
    Core->>Core: Apply role-based access
    Core->>Adapter: Response
    Adapter->>API: Response
    API->>WebApp: Response

```

**Phase 3 (With Custom Authorization Service)**:

```mermaid
sequenceDiagram
    participant WebApp as Web App
    participant API as API Gateway
    participant Adapter as Auth0 Adapter
    participant AuthzSvc as Custom Authorization Service
    participant Core as BirdDog Core Service

    WebApp->>API: Request with JWT
    API->>Adapter: Forward request
    Adapter->>Adapter: Extract user ID and context
    Adapter->>AuthzSvc: Check permissions (user, resource, action)
    AuthzSvc->>AuthzSvc: Evaluate permission policy
    AuthzSvc->>Adapter: Permission decision
    Adapter->>Core: Request with permission context
    Core->>Core: Execute business logic
    Core->>API: Response
    API->>WebApp: Response

```

## 4. Data Models

### 4.1 User Profile Schema

```json
{
  "user_id": "auth0|123456789",
  "email": "user@example.com",
  "email_verified": true,
  "name": "John Doe",
  "nickname": "johndoe",
  "picture": "https://example.com/avatar.png",
  "updated_at": "2025-03-19T12:00:00.000Z",
  "user_metadata": {
    "preference_theme": "light",
    "preference_notifications": true
  },
  "app_metadata": {
    "roles": ["hunter"],
    "permissions": ["book:read", "book:create"],
    "birddog_user_id": "bd_123456",
    "registration_date": "2024-01-15",
    "plan_type": "standard"
  }
}

```

### 4.2 JWT Token Structure

```json
{
  "iss": "https://birddog.us.auth0.com/",
  "sub": "auth0|123456789",
  "aud": ["https://auth.birddogit.com", "https://birddog.us.auth0.com/userinfo"],
  "exp": 1616933031,
  "iat": 1616929431,
  "azp": "CLIENT_ID",
  "scope": "openid profile email",
  "permissions": ["book:read", "book:create"],
  "https://birddogit.com/roles": ["hunter"],
  "https://birddogit.com/user_id": "bd_123456",
  "https://birddogit.com/tenant_id": "t_789012"
}

```

### 4.3 Role and Permission Model (Phase 1-2)

```json
{
  "roles": [
    {
      "id": "role_hunter",
      "name": "Hunter",
      "description": "Standard hunter account",
      "permissions": [
        "profile:read",
        "profile:edit",
        "hunts:read",
        "hunts:book",
        "reviews:create",
        "payment:manage"
      ]
    },
    {
      "id": "role_landowner",
      "name": "Landowner",
      "description": "Land provider account",
      "permissions": [
        "profile:read",
        "profile:edit",
        "property:manage",
        "bookings:manage",
        "payment:manage",
        "analytics:view"
      ]
    },
    {
      "id": "role_admin",
      "name": "Administrator",
      "description": "BirdDog administrative user",
      "permissions": [
        "admin:access",
        "users:manage",
        "properties:manage",
        "bookings:manage",
        "system:configure"
      ]
    }
  ]
}

```

### 4.4 Enhanced Permission Model (Phase 3)

```json
{
  "resources": [
    {
      "type": "property",
      "actions": ["create", "read", "update", "delete", "list", "book"],
      "attributes": ["id", "owner_id", "status", "visibility"]
    },
    {
      "type": "booking",
      "actions": ["create", "read", "update", "cancel", "approve", "list"],
      "attributes": ["id", "property_id", "hunter_id", "status", "date"]
    }
  ],
  "policies": [
    {
      "id": "landowner_policy",
      "subjects": ["role:landowner"],
      "resources": ["property", "booking"],
      "actions": ["read", "update", "list", "approve"],
      "conditions": {
        "property": "resource.owner_id == subject.id",
        "booking": "resource.property.owner_id == subject.id"
      }
    },
    {
      "id": "hunter_policy",
      "subjects": ["role:hunter"],
      "resources": ["property", "booking"],
      "actions": ["read", "book", "cancel", "list"],
      "conditions": {
        "property": "resource.visibility == 'public'",
        "booking": "resource.hunter_id == subject.id"
      }
    }
  ]
}

```

## 5. API Specifications

### 5.1 Auth0 Adapter API

The Auth0 Adapter Service exposes the following endpoints:

### 5.1.1 Public Health Check Endpoint

**Request**:

```
GET /auth/health
```

**Response (200 OK)**:

```json
{
  "status": "healthy",
  "timestamp": "2025-03-29T18:30:25.123Z",
  "components": {
    "jwks": "healthy"
  }
}
```

### 5.1.2 Verify Token Endpoint

**Request**:

```
GET /auth/verify
Authorization: Bearer {jwt_token}
```

**Response (200 OK)**:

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
    "expires_at": "2025-03-29T20:30:25.123Z",
    "issued_at": "2025-03-29T19:30:25.123Z"
  }
}
```

**Response (401 Unauthorized)**:

```json
{
  "valid": false,
  "error": "invalid_token",
  "error_description": "The token is expired"
}
```

### 5.1.3 Token Revocation Endpoint

**Request**:

```
POST /auth/revoke
Content-Type: application/json

{
  "token": "eyJhbGciOiJ...",
  "token_hint": "access_token"
}
```

**Response (200 OK)**:

```json
{
  "success": true
}
```

**Response (400 Bad Request)**:

```json
{
  "success": false,
  "error": "missing_token",
  "error_description": "Token is required"
}
```

### 5.1.4 Check Permission Endpoint

**Request**:

```
POST /auth/check-permission
Authorization: Bearer {jwt_token}
Content-Type: application/json

{
  "resource": "property",
  "resourceId": "prop_123456",
  "action": "read"
}
```

**Response (200 OK)**:

```json
{
  "allowed": true,
  "user": {
    "user_id": "bd_123456",
    "roles": ["hunter"]
  }
}
```

**Response (403 Forbidden)**:

```json
{
  "allowed": false,
  "reason": "insufficient_permissions"
}
```

### 5.1.5 Token Debug Endpoint (Non-Production)

**Request**:

```
GET /auth/debug-token
Authorization: Bearer {jwt_token}
```

**Response (200 OK)**:

```json
{
  "token_info": {
    "subject": "auth0|123456789",
    "audience": ["https://auth.birddogit.com"],
    "issuer": "https://birddog.us.auth0.com/",
    "jwt_id": "abcdef123456",
    "issued_at": "2025-03-29T18:30:25.123Z",
    "expires_at": "2025-03-29T19:30:25.123Z",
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

### 5.1.6 Permission Cache Invalidation Endpoints

**Request (User)**:

```
POST /auth/invalidate-permissions/user/:userId
Authorization: Bearer {jwt_token}
```

**Request (Resource)**:

```
POST /auth/invalidate-permissions/resource/:resourceType/:resourceId?
Authorization: Bearer {jwt_token}
```

**Request (All)**:

```
POST /auth/invalidate-permissions/all
Authorization: Bearer {jwt_token}
Content-Type: application/json

{
  "confirmation": "I_UNDERSTAND_THIS_WILL_INVALIDATE_ALL_PERMISSIONS"
}
```

**Response (200 OK)**:

```json
{
  "success": true,
  "message": "Permissions invalidated for user bd_123456"
}
```

### 5.1.7 Token Refresh Endpoint

**Request**:

```
POST /auth/refresh
Content-Type: application/json

{
  "refresh_token": "eyJhbGciOiJ..."
}
```

**Response (200 OK)**:

```json
{
  "success": true,
  "access_token": "eyJhbGciOiJ...",
  "refresh_token": "eyJhbGciOiJ...",
  "expires_in": 3600
}
```

### 5.1.8 Authorization Code Exchange Endpoint

**Request**:

```
POST /auth/token
Content-Type: application/json

{
  "code": "authorization_code_from_auth0",
  "redirect_uri": "https://app.birddogit.com/callback"
}
```

**Response (200 OK)**:

```json
{
  "success": true,
  "access_token": "eyJhbGciOiJ...",
  "refresh_token": "eyJhbGciOiJ...",
  "id_token": "eyJhbGciOiJ...",
  "expires_in": 3600
}
```

### 5.2 Future Authorization Service API (Phase 3)

### 5.2.1 Permission Check Endpoint

**Request**:

```
POST /authz/check
Content-Type: application/json
Authorization: Bearer {service_token}

{
  "subject": {
    "id": "bd_123456",
    "roles": ["hunter"],
    "attributes": {
      "tenant_id": "t_789012"
    }
  },
  "resource": {
    "type": "property",
    "id": "prop_123456",
    "attributes": {
      "owner_id": "bd_789012",
      "visibility": "public"
    }
  },
  "action": "read"
}

```

**Response**:

```json
{
  "allowed": true,
  "policy_id": "hunter_policy",
  "debug_info": {
    "evaluated_policies": ["hunter_policy"],
    "matched_conditions": ["resource.visibility == 'public'"]
  }
}

```

### 5.2.2 Batch Permission Check

**Request**:

```
POST /authz/check-batch
Content-Type: application/json
Authorization: Bearer {service_token}

{
  "subject": {
    "id": "bd_123456",
    "roles": ["hunter"]
  },
  "checks": [
    {
      "resource": {
        "type": "property",
        "id": "prop_123456"
      },
      "action": "read"
    },
    {
      "resource": {
        "type": "property",
        "id": "prop_789012"
      },
      "action": "book"
    }
  ]
}

```

**Response**:

```json
{
  "results": [
    {
      "resource_id": "prop_123456",
      "action": "read",
      "allowed": true
    },
    {
      "resource_id": "prop_789012",
      "action": "book",
      "allowed": false,
      "reason": "insufficient_permissions"
    }
  ]
}

```

## 6. Error Handling Architecture

The Auth0 Adapter Service implements a comprehensive error handling system with standardized error responses:

### 6.1 Error Class Hierarchy

```
ApiError (Base Error Class)
  |
  ├── ValidationError     (400 Bad Request)
  ├── AuthenticationError (401 Unauthorized)
  ├── PermissionError     (403 Forbidden)
  ├── NotFoundError       (404 Not Found)
  ├── Auth0Error          (Varied status codes)
  └── ConfigurationError  (500 Internal Server Error)
```

### 6.2 Error Handling Features

| Feature | Implementation |
| --- | --- |
| Error Serialization | All errors implement a consistent `toJSON()` method |
| Status Code Mapping | Each error type has a predefined HTTP status code |
| Error Codes | Machine-readable error codes with human-readable descriptions |
| Global Error Handler | Central middleware for catching and processing errors |
| Error Logging | Automatic logging of all errors with context |
| Request Tracing | Error context includes request details for troubleshooting |
| Client-friendly Messages | Safe error messages that don't expose sensitive details |

### 6.3 Error Response Format

All API endpoints return errors in a consistent format:

```json
{
  "error": "error_code",
  "error_description": "Human-readable error description",
  "status": 400,
  "request_id": "unique-request-identifier"
}
```

## 7. Integration Specifications

### 7.1 Next.js Web App Integration

### 7.1.1 Required Libraries

- `@auth0/auth0-react` for React application integration
- `@auth0/nextjs-auth0` for Next.js specific integration

### 7.1.2 Configuration

```jsx
// auth0-config.js
export const auth0Config = {
  domain: 'birddog.us.auth0.com',
  clientId: 'YOUR_CLIENT_ID',
  audience: 'https://auth.birddogit.com',
  scope: 'openid profile email',
  redirectUri: 'https://app.birddogit.com/callback',
  logoutRedirectUri: 'https://app.birddogit.com/'
};

```

### 7.1.3 Usage Pattern

```jsx
// _app.js
import { Auth0Provider } from '@auth0/auth0-react';
import { auth0Config } from '../config/auth0-config';

function MyApp({ Component, pageProps }) {
  return (
    <Auth0Provider
      domain={auth0Config.domain}
      clientId={auth0Config.clientId}
      redirectUri={auth0Config.redirectUri}
      audience={auth0Config.audience}
      scope={auth0Config.scope}
    >
      <Component {...pageProps} />
    </Auth0Provider>
  );
}

// Protected component
import { useAuth0 } from '@auth0/auth0-react';
import { useEffect, useState } from 'react';

function ProtectedComponent() {
  const { isAuthenticated, loginWithRedirect, getAccessTokenSilently } = useAuth0();
  const [data, setData] = useState(null);

  useEffect(() => {
    if (!isAuthenticated) {
      loginWithRedirect();
      return;
    }

    async function fetchData() {
      try {
        const token = await getAccessTokenSilently();
        const response = await fetch('https://auth.birddogit.com/protected-endpoint', {
          headers: {
            Authorization: `Bearer ${token}`
          }
        });
        setData(await response.json());
      } catch (error) {
        console.error('Failed to fetch data:', error);
      }
    }

    fetchData();
  }, [isAuthenticated, getAccessTokenSilently, loginWithRedirect]);

  if (!isAuthenticated) {
    return <div>Loading...</div>;
  }

  return (
    <div>
      {data ? (
        <pre>{JSON.stringify(data, null, 2)}</pre>
      ) : (
        <div>Loading data...</div>
      )}
    </div>
  );
}

```

### 7.2 Java Backend Integration

### 7.2.1 Required Dependencies

```xml
<!-- pom.xml -->
<dependencies>
  <!-- Spring Security OAuth2 Resource Server -->
  <dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-oauth2-resource-server</artifactId>
  </dependency>

  <!-- JWT Support -->
  <dependency>
    <groupId>org.springframework.security</groupId>
    <artifactId>spring-security-oauth2-jose</artifactId>
  </dependency>
</dependencies>

```

### 7.2.2 Configuration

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
      .antMatchers("/api/admin/**").hasAuthority("SCOPE_admin:access")
      .and()
      .oauth2ResourceServer()
      .jwt()
      .decoder(jwtDecoder())
      .jwtAuthenticationConverter(jwtAuthenticationConverter());
  }

  JwtDecoder jwtDecoder() {
    OAuth2TokenValidator<Jwt> audienceValidator = new AudienceValidator(audience);
    OAuth2TokenValidator<Jwt> withIssuer = JwtValidators.createDefaultWithIssuer(issuer);
    OAuth2TokenValidator<Jwt> withAudience = new DelegatingOAuth2TokenValidator<>(withIssuer, audienceValidator);

    NimbusJwtDecoder jwtDecoder = (NimbusJwtDecoder) JwtDecoders.fromOidcIssuerLocation(issuer);
    jwtDecoder.setJwtValidator(withAudience);

    return jwtDecoder;
  }

  JwtAuthenticationConverter jwtAuthenticationConverter() {
    JwtGrantedAuthoritiesConverter converter = new JwtGrantedAuthoritiesConverter();
    converter.setAuthoritiesClaimName("permissions");
    converter.setAuthorityPrefix("SCOPE_");

    JwtAuthenticationConverter jwtConverter = new JwtAuthenticationConverter();
    jwtConverter.setJwtGrantedAuthoritiesConverter(converter);

    return jwtConverter;
  }
}

// application.properties
spring.security.oauth2.resourceserver.jwt.issuer-uri=https://birddog.us.auth0.com/
auth0.audience=https://api.birddogit.com

```

### 7.2.3 Controller Example

```java
@RestController
@RequestMapping("/api")
public class APIController {

  @GetMapping("/public/resource")
  public ResponseEntity<Map<String, Object>> publicEndpoint() {
    Map<String, Object> response = new HashMap<>();
    response.put("message", "This is a public endpoint");
    return ResponseEntity.ok(response);
  }

  @GetMapping("/private/resource")
  public ResponseEntity<Map<String, Object>> privateEndpoint(Authentication authentication) {
    Map<String, Object> response = new HashMap<>();
    response.put("message", "This is a private endpoint");
    response.put("principal", authentication.getName());
    response.put("authorities", authentication.getAuthorities().stream()
      .map(GrantedAuthority::getAuthority)
      .collect(Collectors.toList()));
    return ResponseEntity.ok(response);
  }

  @GetMapping("/admin/resource")
  public ResponseEntity<Map<String, Object>> adminEndpoint() {
    Map<String, Object> response = new HashMap<>();
    response.put("message", "This is an admin endpoint");
    return ResponseEntity.ok(response);
  }
}

```

### 7.3 Auth0 Rules Configuration

### 7.3.1 Add Roles to Tokens Rule

```jsx
// Add roles to tokens
function addRolesToTokens(user, context, callback) {
  const namespace = 'https://birddogit.com';
  const assignedRoles = (context.authorization || {}).roles || [];

  // Add roles to ID token and access token
  const idTokenClaims = context.idToken || {};
  const accessTokenClaims = context.accessToken || {};

  idTokenClaims[`${namespace}/roles`] = assignedRoles;
  accessTokenClaims[`${namespace}/roles`] = assignedRoles;

  // Add bird dog user ID if available
  if (user.app_metadata && user.app_metadata.birddog_user_id) {
    idTokenClaims[`${namespace}/user_id`] = user.app_metadata.birddog_user_id;
    accessTokenClaims[`${namespace}/user_id`] = user.app_metadata.birddog_user_id;
  }

  // Add permissions if available
  if (user.app_metadata && user.app_metadata.permissions) {
    context.accessToken.permissions = user.app_metadata.permissions;
  }

  callback(null, user, context);
}

```

### 7.3.2 Enforce MFA for Landowners Rule

```jsx
// Enforce MFA for landowner accounts
function enforceMFA(user, context, callback) {
  const roles = (context.authorization || {}).roles || [];

  // Skip if already using multifactor
  if (context.multifactor && context.multifactor.provider) {
    return callback(null, user, context);
  }

  // Enforce MFA for landowners or admins
  if (roles.includes('landowner') || roles.includes('admin')) {
    context.multifactor = {
      provider: 'any',
      allowRememberBrowser: true
    };
  }

  callback(null, user, context);
}

```

## 9. Deployment Architecture

### 9.1 Infrastructure Components

```mermaid
graph TD
    Client[Client Applications] --> CDN[Content Delivery Network]
    CDN --> ApiGW[API Gateway]
    ApiGW --> Adapter[Auth0 Adapter Service]
    ApiGW --> Auth0[Auth0 Services]
    Adapter --> Redis[Redis Cache]
    Adapter --> Core[BirdDog Core Services]
    Core --> DB[Postgres Database]
    Adapter --> SecretsManager[AWS Secrets Manager]

    subgraph "Auth0 Infrastructure"
        Auth0
    end

    subgraph "GCP Infrastructure"
        CDN
        ApiGW
        Adapter
        Redis
        Core
        DB
    end

    subgraph "AWS Infrastructure"
        SecretsManager
    end

```

### 9.2 Kubernetes Deployment (Auth0 Adapter)

```yaml
# auth0-adapter-deployment.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: auth0-adapter
  namespace: birddog-authentication
spec:
  replicas: 3
  selector:
    matchLabels:
      app: auth0-adapter
  template:
    metadata:
      labels:
        app: auth0-adapter
    spec:
      containers:
      - name: auth0-adapter
        image: gcr.io/birddog/auth0-adapter:1.0.0
        ports:
        - containerPort: 8080
        env:
        - name: AUTH0_DOMAIN
          valueFrom:
            secretKeyRef:
              name: auth0-secrets
              key: domain
        - name: AUTH0_AUDIENCE
          valueFrom:
            secretKeyRef:
              name: auth0-secrets
              key: audience
        - name: REDIS_HOST
          value: "auth0-redis"
        resources:
          requests:
            memory: "128Mi"
            cpu: "100m"
          limits:
            memory: "256Mi"
            cpu: "200m"
        readinessProbe:
          httpGet:
            path: /health
            port: 8080
          initialDelaySeconds: 5
          periodSeconds: 10
        livenessProbe:
          httpGet:
            path: /health
            port: 8080
          initialDelaySeconds: 15
          periodSeconds: 20
---
apiVersion: v1
kind: Service
metadata:
  name: auth0-adapter
  namespace: birddog-authentication
spec:
  selector:
    app: auth0-adapter
  ports:
  - port: 80
    targetPort: 8080
  type: ClusterIP

```

### 9.3 Redis Cache Configuration

```yaml
# redis-deployment.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: auth0-redis
  namespace: birddog-authentication
spec:
  replicas: 1
  selector:
    matchLabels:
      app: auth0-redis
  template:
    metadata:
      labels:
        app: auth0-redis
    spec:
      containers:
      - name: redis
        image: redis:6.2-alpine
        ports:
        - containerPort: 6379
        resources:
          requests:
            memory: "128Mi"
            cpu: "100m"
          limits:
            memory: "256Mi"
            cpu: "200m"
        volumeMounts:
        - name: redis-data
          mountPath: /data
      volumes:
      - name: redis-data
        emptyDir: {}
---
apiVersion: v1
kind: Service
metadata:
  name: auth0-redis
  namespace: birddog-authentication
spec:
  selector:
    app: auth0-redis
  ports:
  - port: 6379
    targetPort: 6379
  type: ClusterIP

```

### 9.4 Environment Configuration

| Environment | Auth0 Tenant | API URL | Purpose |
| --- | --- | --- | --- |
| Development | birddog-dev | https://api-dev.birddogit.com | Feature development, integration testing |
| Staging | birddog-staging | https://api-staging.birddogit.com | Pre-production validation, UAT |
| Production | birddog | https://api.birddogit.com | Live production environment |

## 8. Security Specifications

### 8.1 Token Security

| Aspect | Specification |
| --- | --- |
| JWT Signing Algorithm | RS256 (asymmetric) |
| Access Token Lifetime | 1 hour |
| Refresh Token Lifetime | 14 days with rotation |
| Token Storage (Web) | HttpOnly cookies with SameSite=Strict |
| CORS Configuration | Restrict to specific origins |
| JWK Rotation | Automatic via Auth0 with local caching |
| Signing Key Caching | JWKS keys cached in Redis for 24 hours |
| Token Validation Caching | Validated tokens cached until near expiration |
| Token Revocation | In-memory revocation tracking with persistence option |
| Validation Robustness | Retry logic for JWKS fetching with exponential backoff |
| Clock Tolerance | 30 seconds allowed for clock skew |
| Claim Requirements | Enforced minimum required claims (sub, iat, exp, aud, iss) |
| Token Lifetime Validation | Warning for tokens with unusual lifetime |

### 8.2 API Security

| Aspect | Specification |
| --- | --- |
| TLS Version | TLS 1.2+ only |
| Rate Limiting | IP-based: 120 req/min, Token-based: 300 req/min |
| Input Validation | All endpoints validated with JSON Schema |
| Content Security Policy | Implemented for all web applications |
| Security Headers | X-XSS-Protection, X-Content-Type-Options, etc. |
| API Key Storage | GCP Secret Manager, injected as environment variables |
| Secrets Management | Managed through AWS Secrets Manager with local fallback for development |

### 8.4 Secrets Management

The Auth0 Adapter uses AWS Secrets Manager for secure credential management:

| Aspect | Specification |
| --- | --- |
| Secret Types | Redis credentials, Auth0 client secrets, API tokens |
| Region Configuration | Dynamic based on environment settings |
| Authentication | IAM role-based access for production, AWS key pair for development |
| Caching | In-memory caching with configurable TTL to minimize API calls |
| Fallback Mechanism | Local JSON file for development environments |
| Secret Rotation | Automatic secret version tracking |
| Permission Model | Least privilege access model with separate IAM policies per environment |
| Logging | Masked secret references in logs with request tracing |

### 8.5 Permission Caching Architecture

The permission caching system leverages the shared Redis package to optimize performance while ensuring that permission changes are reflected in a timely manner:

| Aspect | Specification |
| --- | --- |
| Cache Implementation | Uses ICacheManager from @birddog-adventures/shared-redis |
| Cache Key Structure | `perm:<user_id>:<resource>:<resourceId>:<action>` |
| TTL Strategy | Resource-specific TTLs (1h for properties, 5m for bookings, etc.) |
| Tracking System | In-memory maps for user-cache and role-user relationships with backup in Redis |
| Invalidation Strategy | Advanced invalidation by user, resource, role, or patterns |
| Cache Tags | Support for tag-based invalidation for related permissions |
| Cache Metrics | Comprehensive metrics with detailed labels for monitoring |
| Admin APIs | Complete set of invalidation endpoints with proper authorization |
| Security | Admin-only access to invalidation endpoints with audit logging |
| Resilience | Fallback mechanisms for cache failures with direct evaluation |
| Distributed Support | Full support for multi-instance deployments through shared Redis |

### 8.6 Shared Redis Service

The service uses the `@birddog-adventures/shared-redis` package for Redis operations, providing enhanced reliability and features:

| Aspect | Specification |
| --- | --- |
| Implementation | Centralized SharedRedisService with interfaces from shared package |
| Connection Pooling | Advanced pooling with smart connection management |
| Pool Size | Configurable through environment variables (default: 5 dev, 10 prod) |
| Cache Managers | Dedicated cache managers for permissions and tokens |
| Type Safety | Full TypeScript interface implementation |
| Connection Monitoring | Real-time metrics for pool size and utilization |
| Error Handling | Sophisticated error handling with fallbacks and retries |
| Security | TLS support with credential management via AWS Secrets Manager |
| Graceful Shutdown | Proper connection draining during service shutdown |
| Health Checks | Comprehensive health monitoring with detailed status reporting |
| Error Resilience | Automatic reconnection with exponential backoff and jitter |
| Mock Support | Complete mock implementations for testing environments |
| Operation Metrics | Advanced metrics for all Redis operations with detailed labeling |

### 8.7 Auth0 Security Settings

| Aspect | Specification |
| --- | --- |
| Brute Force Protection | Enabled (10 failed attempts = temporary block) |
| Suspicious Login Detection | Enabled with notifications |
| Password Policy | Minimum 8 chars, requiring lowercase, uppercase, number, special char |
| Email Verification | Required on signup |
| Auth0 Admin Access | Using least privilege principle with MFA |
| Breached Password Detection | Enabled |

## 9. Testing Strategy

### 9.1 Unit Testing

| Component | Testing Framework | Coverage Target |
| --- | --- | --- |
| Auth0 Adapter | Jest | 85%+ |
| Auth0 Rules | Auth0 Extend Testing | 90%+ |
| Frontend Auth Components | React Testing Library | 80%+ |

### 9.2 Integration Testing

| Aspect | Tools | Approach |
| --- | --- | --- |
| API Integration | Postman, Newman | Automated test suite with CI/CD integration |
| Auth Flow Testing | Cypress | End-to-end testing of login/logout flows |
| Token Validation | Custom test harness | Verify token validation logic across services |

### 9.3 Security Testing

| Aspect | Tools/Approach | Frequency |
| --- | --- | --- |
| Vulnerability Scanning | OWASP ZAP, SonarQube | Weekly automated scans |
| Penetration Testing | Manual testing by security team | Quarterly |
| Dependency Scanning | Snyk, Dependabot | Continuous |
| Authentication Bypass Testing | Manual testing | Pre-release |

### 9.4 Health Check System

The Auth0 Adapter implements a comprehensive health check system:

| Component | Health Check Implementation |
| --- | --- |
| Primary Health Endpoint | `/auth/health` returns component-level status |
| Health Status Format | JSON with overall status, timestamp, and component details |
| Status Classification | "healthy", "degraded", or "unhealthy" with component breakdown |
| JWKS Health | Validates connectivity to Auth0 JWKS endpoint |
| Redis Health | Verifies Redis connection pool status and connectivity |
| External Dependencies | Checks Auth0 Management API availability |
| Kubernetes Integration | Provides readiness and liveness probe endpoints |
| Health Metrics | Exposes health status as Prometheus metrics |
| Self-Healing | Automatic reconnection attempts for degraded components |

### 9.5 Monitoring and Metrics

The Auth0 Adapter includes comprehensive instrumentation for operational monitoring:

| Aspect | Implementation |
| --- | --- |
| Request Metrics | Count, latency, and error rate per endpoint |
| Token Validation | Success/failure counts by error type |
| Token Validation Latency | Histogram of validation duration in seconds |
| Redis Operations | Operation counts by type (get, set, delete) with status |
| Redis Latency | Histogram of Redis operation durations |
| Redis Connection Health | Pool size, active connections, error counts |
| API Errors | Count by error type and response code |
| Cache Hit Rate | Efficiency of token and permission caching |
| Permission Checks | Success/failure counts with resource and action labels |
| Permission Check Latency | Histogram of check durations with cache hit/miss labels |
| System Resources | Memory, CPU, and event loop utilization |
| Node.js Runtime | Garbage collection frequency and duration |
| Environment Labels | All metrics tagged with environment (dev, staging, prod) |
| Grafana Dashboard | Pre-configured dashboard for visualizing all metrics |
| Alert Rules | Predefined alert thresholds for critical metrics |

## 11. Development and Implementation Plan

### 11.1 Phase 1: Core Authentication (2-3 weeks)

| Week | Tasks |
| --- | --- |
| Week 1 | - Create and configure Auth0 tenant<br>- Set up basic connections (Database, Google)<br>- Develop initial Auth0 rules<br>- Create Auth0 Application configurations |
| Week 2 | - Implement Auth0 Adapter service<br>- Develop token validation middleware<br>- Integrate Next.js web app with Auth0<br>- Configure API Gateway |
| Week 3 | - User migration from Keycloak<br>- Test authentication flows<br>- Integrate with BirdDog Core Services<br>- Documentation and developer guidelines |

### 11.2 Phase 2: Enhanced Security & UX (2-3 weeks)

| Week | Tasks |
| --- | --- |
| Week 4 | - Implement MFA for landowner accounts<br>- Configure passwordless authentication<br>- Enhanced token enrichment rules<br>- Log streaming and monitoring setup |
| Week 5 | - Role-based access control refinement<br>- Custom login page implementation<br>- User profile management integration<br>- Testing and optimization |

### 11.3 Phase 3: Authorization Evolution (Future)

| Milestone | Tasks |
| --- | --- |
| Planning | - Evaluate Auth0 authorization limitations<br>- Design custom authorization service<br>- Define permission model and policies |
| Development | - Implement authorization service<br>- Create permission management APIs<br>- Develop caching strategy<br>- Build admin interface for permission management |
| Integration | - Connect Auth0 with authorization service<br>- Update API Gateway integration<br>- Migrate from basic roles to advanced permissions<br>- Performance testing and optimization |

## 12. Appendices

### 12.1 Auth0 Tenant Checklist

- [ ]  Create Auth0 account and tenant
- [ ]  Configure database connection
- [ ]  Set up social connections (Google)
- [ ]  Create API configuration
- [ ]  Configure applications (web, future mobile)
- [ ]  Set up rules for token enrichment
- [ ]  Configure Universal Login page
- [ ]  Set up email templates
- [ ]  Configure MFA options
- [ ]  Set up log streaming
- [ ]  Configure anomaly detection

### 12.2 Auth0 Adapter Service Development Checklist

- [ ]  Project structure setup
- [ ]  Auth0 SDK integration
- [ ]  Token validation logic
- [ ]  Permission checking middleware
- [ ]  Redis cache integration
- [ ]  Logging and monitoring
- [ ]  Error handling and rate limiting
- [ ]  Unit and integration tests
- [ ]  Docker containerization
- [ ]  Kubernetes deployment configuration

### 12.3 Key Auth0 Configuration References

- [Auth0 Rules Documentation](https://auth0.com/docs/customize/rules)
- [Auth0 React SDK Documentation](https://auth0.com/docs/libraries/auth0-react)
- [Auth0 JWT Implementation](https://auth0.com/docs/secure/tokens/json-web-tokens)
- [Auth0 API Authorization](https://auth0.com/docs/get-started/apis)
- [Spring Security OAuth2 Resource Server](https://docs.spring.io/spring-security/reference/servlet/oauth2/resource-server/index.html)