# Auth0 Adapter Service Architecture Diagram

This document provides a visual representation of the Auth0 Adapter Service architecture and how it fits into the BirdDog authentication system.

## Component Architecture

```mermaid
graph TD
    Client[Client Applications] --> ApiGW[API Gateway]
    ApiGW --> Auth0Adapter[Auth0 Adapter Service]
    Auth0Adapter --> Redis[Redis Cache]
    Auth0Adapter --> Auth0[Auth0 Services]
    Auth0Adapter --> CoreServices[BirdDog Core Services]
    
    subgraph "Auth0 Infrastructure"
        Auth0 --> Auth0DB[(Auth0 User Database)]
        Auth0 --> Auth0Rules[Auth0 Rules & Hooks]
    end
    
    subgraph "GCP Infrastructure"
        ApiGW
        Auth0Adapter
        Redis
        CoreServices
    end
```

## Authentication Flow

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

## Token Verification Process

```mermaid
flowchart TD
    A[Receive JWT Token] --> B{Cached?}
    B -->|Yes| C[Use Cached Result]
    B -->|No| D[Parse Token Header]
    D --> E{Valid Header?}
    E -->|No| F[Return 401 Unauthorized]
    E -->|Yes| G[Fetch Signing Key]
    G --> H{Key Available?}
    H -->|No| I[Retry With Backoff]
    I --> G
    H -->|Yes| J[Validate Token]
    J --> K{JWT Valid?}
    K -->|No| L[Return 401 Unauthorized]
    K -->|Yes| M[Additional Security Checks]
    M --> N{All Checks Pass?}
    N -->|No| O[Return 401 Unauthorized]
    N -->|Yes| P[Extract Claims]
    P --> Q[Calculate Cache TTL]
    Q --> R[Cache Result]
    R --> S[Return User Context]
    C --> T{Still Valid?}
    T -->|No| U[Remove From Cache]
    U --> D
    T -->|Yes| S
```

## Permission Check Process

```mermaid
flowchart TD
    A[Receive Permission Check Request] --> B{Cached?}
    B -->|Yes| C[Use Cached Result]
    B -->|No| D[Extract User Roles]
    D --> E[Map Roles to Permissions]
    E --> F{Has Permission?}
    F -->|No| G[Return 403 Forbidden]
    F -->|Yes| H[Cache Result]
    H --> I[Return Success]
    C --> J{Permitted?}
    J -->|Yes| I
    J -->|No| G
```

## Deployment Architecture

```mermaid
graph TD
    subgraph "Development Environment"
        DevApp[Dev Applications] --> DevGW[Dev API Gateway]
        DevGW --> DevAdapter[Dev Auth0 Adapter]
        DevAdapter --> DevRedis[Dev Redis]
        DevAdapter --> DevAuth0[Auth0 Dev Tenant]
    end
    
    subgraph "Staging Environment"
        StageApp[Staging Applications] --> StageGW[Staging API Gateway]
        StageGW --> StageAdapter[Staging Auth0 Adapter]
        StageAdapter --> StageRedis[Staging Redis]
        StageAdapter --> StageAuth0[Auth0 Staging Tenant]
    end
    
    subgraph "Production Environment"
        ProdApp[Prod Applications] --> ProdGW[Prod API Gateway]
        ProdGW --> ProdAdapter[Prod Auth0 Adapter]
        ProdAdapter --> ProdRedis[Prod Redis Cluster]
        ProdAdapter --> ProdAuth0[Auth0 Production Tenant]
    end
```

## Future Phase 3 Architecture

```mermaid
graph TD
    Client[Client Applications] --> ApiGW[API Gateway]
    ApiGW --> Auth0Adapter[Auth0 Adapter Service]
    Auth0Adapter --> Redis[Redis Cache]
    Auth0Adapter --> Auth0[Auth0 Services]
    Auth0Adapter --> AuthzService[Custom Authorization Service]
    AuthzService --> PostgreSQL[(Permission Database)]
    AuthzService --> RedisAuthz[Redis Cache]
    Auth0Adapter --> CoreServices[BirdDog Core Services]
    
    subgraph "Auth0 Infrastructure"
        Auth0
    end
    
    subgraph "GCP Infrastructure"
        ApiGW
        Auth0Adapter
        Redis
        AuthzService
        PostgreSQL
        RedisAuthz
        CoreServices
    end
```

## Node.js Application Structure

```mermaid
graph TD
    Server[Server Entry Point] --> Config[Configuration]
    Server --> Routes[API Routes]
    Server --> Middleware[Middleware]
    Server --> HealthChecks[Health Monitoring]
    
    Routes --> AuthController[Auth Controller]
    
    Middleware --> JWTValidation[JWT Validation]
    Middleware --> Caching[Caching]
    Middleware --> ErrorHandling[Error Handling]
    
    AuthController --> Auth0Service[Auth0 Service]
    AuthController --> TokenService[Token Validation Service]
    
    Config --> SecretsManager[Secrets Manager]
    
    TokenService --> JWKS[JWKS Client]
    TokenService --> RedisUtils[Redis Utilities]
    
    Auth0Service --> RedisUtils
    Auth0Service --> Logger[Logger]
    Auth0Service --> SecretsManager
    
    JWTValidation --> TokenService
    Caching --> RedisUtils
    RedisUtils --> SecretsManager
    HealthChecks --> JWKS
    HealthChecks --> RedisUtils
```

## Security Architecture

```mermaid
graph TD
    Client[Client Application] -->|HTTPS| ApiGW[API Gateway]
    ApiGW -->|JWT Auth| Adapter[Auth0 Adapter Service]
    
    Adapter -->|Secure Connection| Redis[(Redis Cache)]
    Adapter -->|HTTPS/OAuth| Auth0[Auth0 Services]
    
    Adapter --> EnvCredentials[Environment Credentials]
    Adapter --> K8sSecrets[Kubernetes Secrets]
    
    EnvCredentials --> SecretsManager[Secrets Manager]
    K8sSecrets --> SecretsManager
    
    SecretsManager -->|Auth| Redis
    SecretsManager -->|Auth| Auth0
    
    subgraph "Security Boundary"
        Adapter
        SecretsManager
        EnvCredentials
        K8sSecrets
    end
```

## Token Security Architecture

```mermaid
flowchart TD
    Client[Client Application] -->|JWT Token| Gateway[API Gateway]
    Gateway -->|Forward Request| Auth[Auth0 Adapter]
    
    Auth -->|1. Parse Token| TokenService[Token Validation Service]
    TokenService -->|2. Get Signing Key| JWKS[Auth0 JWKS Endpoint]
    JWKS -->|Return Public Key| TokenService
    TokenService -->|3. Verify Signature| TokenService
    TokenService -->|4. Validate Claims| TokenService
    TokenService -->|5. Check Revocations| TokenCache[Token Revocation Cache]
    
    TokenService -->|Cache Valid Token| Redis[(Redis Cache)]
    TokenService -->|6. Return Validated Token| Auth
    
    subgraph "High Availability"
      JWKS -.->|Caching| KeyCache[JWKS Key Cache]
      JWKS -.->|Health Monitoring| HealthCheck[Periodic Health Checks]
      JWKS -.->|Retry Logic| RetryMechanism[Retry with Backoff]
    end
    
    subgraph "Security Controls"
      TokenService -.->|Clock Skew Tolerance| ClockSkew[±30s Tolerance]
      TokenService -.->|Expiration Check| TokenExpiry[Token Lifetime Check]
      TokenService -.->|Required Claims| ClaimsValidator[Required Claims Check]
      TokenService -.->|Token Revocation| RevokeEndpoint[/auth/revoke Endpoint]
    end
```