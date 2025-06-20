# System Architecture Document: Teddy Platform

## Document Information

- **Version**: 2.0
- **Date**: January 2025
- **Status**: Updated for Vercel Full-Stack
- **Author**: BirdDog Architecture Team
- **Reviewers**: Engineering, Security, Operations

## Table of Contents

1. [Executive Summary](#executive-summary)
2. [Architecture Principles](#architecture-principles)
3. [Repository Architecture](#repository-architecture)
4. [System Overview](#system-overview)
5. [Vercel Full-Stack Architecture](#vercel-full-stack-architecture)
6. [Service Architecture](#service-architecture)
7. [Data Architecture](#data-architecture)
8. [Security Architecture](#security-architecture)
9. [Integration Architecture](#integration-architecture)
10. [Deployment Architecture](#deployment-architecture)
11. [Monitoring & Observability](#monitoring-observability)
12. [Performance & Scalability](#performance-scalability)
13. [Disaster Recovery](#disaster-recovery)
14. [Development & Testing](#development-testing)
15. [Micro-Frontend Strategy](#micro-frontend-strategy)
16. [Implementation Roadmap](#implementation-roadmap)
17. [Cost Optimization](#cost-optimization)

## 1. Executive Summary

The Teddy Platform architecture is designed as a Vercel-first, full-stack serverless system with Property Discovery as the primary first-touch experience. The architecture prioritizes rapid development, zero infrastructure management, and global edge performance while maintaining enterprise-grade reliability, security, and scalability for agricultural landowners.

### Key Architectural Decisions

- **Platform**: Vercel (frontend, API routes, Edge Functions, global CDN)
- **Full-Stack Framework**: Next.js 15+ with TypeScript
- **Database**: Serverless PostgreSQL (Neon or Supabase)
- **File Storage**: Vercel Blob Storage
- **Deployment**: Git-based with automatic preview environments
- **Security**: Auth0 integration with Vercel Edge Functions
- **Repository Strategy**: Nx monorepo with micro-frontend extraction capability
- **Shared Packages**: Common libraries for types, utilities, and components
- **Development Approach**: Monolith-first with progressive micro-frontend extraction
- **Map Integration**: MapBox primary with Google Maps fallback for rural addresses
- **Data Sources**: Snowflake for Regrid data, USDA APIs for agricultural intelligence

### Architecture Goals

1. **Property Discovery Excellence**: <1.5s map load, <300ms search response with edge optimization
2. **Mobile-First Performance**: PWA with offline capability and global edge delivery
3. **Scalability**: Auto-scaling to millions of requests with zero infrastructure management
4. **Agricultural Intelligence**: Real-time integration with USDA APIs and Snowflake
5. **Progressive Disclosure**: Tiered data access (anonymous → registered → verified owner)
6. **Cost Efficiency**: 77% cost reduction vs traditional cloud infrastructure
7. **Developer Velocity**: 4x faster deployment with git-based workflows

## 2. Architecture Principles

### 2.1 Domain-Driven Design

- Services aligned with business domains
- Clear bounded contexts
- Ubiquitous language within domains
- Aggregates as consistency boundaries

### 2.2 Event-Driven Architecture

- Asynchronous communication preferred
- Event sourcing for audit trails
- CQRS for read/write optimization
- Eventually consistent where appropriate

### 2.3 API-First Development

- OpenAPI 3.0 specifications
- Contract-first development
- Versioned APIs
- Self-documenting endpoints

### 2.4 Security by Design

- Zero-trust networking
- Encryption at rest and in transit
- Least privilege access
- Regular security scanning

### 2.5 Cloud-Native Patterns

- 12-factor app methodology
- Immutable infrastructure
- Configuration as code
- Continuous deployment

## 3. Repository Architecture

### 3.1 Monorepo Strategy

The Teddy Platform adopts a monorepo approach using Nx workspace to manage all applications and shared libraries in a single repository. This strategy enables unified development, consistent tooling, and efficient code sharing across the entire platform.

#### 3.1.1 Monorepo Benefits

**Developer Velocity**

- Single repository to clone and understand
- Unified CI/CD pipeline with affected project detection
- Consistent development environment and tooling
- Simplified dependency management across services

**Code Sharing & Consistency**

- Shared TypeScript interfaces and types
- Common authentication and caching patterns
- Unified testing and linting configurations
- Consistent component and service templates

**Coordinated Development**

- Cross-service changes in single pull request
- Atomic deployments across multiple services
- Easier refactoring and API evolution
- Simplified event schema management

#### 3.1.2 Repository Structure

```
teddy-platform/
├── apps/                           # Applications
│   ├── web/                        # Next.js frontend (existing)
│   ├── account-service/            # User management service
│   ├── property-service/           # Property CRUD service
│   ├── lease-service/              # Lease management service
│   ├── section180-service/         # Tax program service
│   ├── auth0-adapter/              # Authentication gateway
│   ├── document-service/           # File management service
│   ├── notification-service/       # Communication service
│   ├── search-service/             # Search functionality
│   ├── analytics-service/          # Event processing
│   ├── workflow-service/           # Process orchestration
│   └── bff-service/               # Backend for Frontend
│
├── packages/                       # Shared libraries
│   ├── shared-types/              # Common TypeScript interfaces
│   ├── shared-redis/              # Redis client package
│   ├── shared-auth/               # Authentication utilities
│   ├── shared-events/             # Event schemas and Kafka
│   ├── shared-database/           # Database utilities
│   └── shared-testing/            # Test utilities
│
├── infrastructure/                 # Infrastructure as Code
│   ├── terraform/                 # AWS infrastructure
│   ├── kubernetes/                # K8s manifests
│   └── docker/                    # Shared Docker configs
│
├── tools/                         # Build and deployment tools
├── docs/                          # Documentation
├── nx.json                        # Nx workspace configuration
├── package.json                   # Root dependencies
└── tsconfig.base.json            # Shared TypeScript config
```

### 3.2 Shared Packages Architecture

#### 3.2.1 shared-types Package

Provides single source of truth for all TypeScript interfaces across the platform.

```typescript
// Entity definitions
export interface User {
  id: string;
  email: string;
  profile: UserProfile;
  roles: UserRole[];
  createdAt: Date;
  updatedAt: Date;
}

// Event schemas
export interface UserCreatedEvent extends BaseEvent {
  eventType: 'user.created';
  data: {
    user: User;
    source: string;
  };
}

// API contracts
export interface CreateUserRequest {
  email: string;
  profile: Omit<UserProfile, 'avatar'>;
}
```

#### 3.2.2 shared-redis Package

Consistent Redis patterns and connection management across all services.

```typescript
export class SharedRedisClient {
  private cluster: Redis.Cluster;

  // Auth token caching
  async cacheAuthToken(token: string, claims: any, ttl = 300): Promise<void> {
    const key = `auth:token:${this.hashToken(token)}`;
    await this.cluster.setex(key, ttl, JSON.stringify(claims));
  }

  // Service-specific caching with namespacing
  async cacheServiceData<T>(
    service: string,
    key: string,
    data: T,
    ttl = 3600,
  ): Promise<void> {
    const namespacedKey = `${service}:${key}`;
    await this.cluster.setex(namespacedKey, ttl, JSON.stringify(data));
  }
}
```

#### 3.2.3 shared-events Package

Event-driven architecture with Kafka integration and decorators.

```typescript
// Event producer
export class EventProducer {
  async publishEvent<T extends BaseEvent>(
    topic: string,
    event: T,
  ): Promise<void> {
    await this.producer.send({
      topic,
      messages: [
        {
          key: event.aggregateId,
          value: JSON.stringify(event),
          headers: {
            eventType: event.eventType,
            correlationId: event.correlationId,
          },
        },
      ],
    });
  }
}

// Event handler decorator
export function EventHandler(eventType: string) {
  return function (target: any, propertyKey: string) {
    EventRegistry.register(eventType, target.constructor, propertyKey);
  };
}
```

### 3.3 Service Template Structure

Each service follows a consistent domain-driven design structure:

```typescript
// Standard service structure
apps/[service-name]/
├── src/
│   ├── api/                       # HTTP layer
│   │   ├── controllers/           # Request handlers
│   │   ├── middlewares/           # Auth, validation
│   │   └── routes/                # Route definitions
│   ├── domain/                    # Business logic
│   │   ├── entities/              # Domain models
│   │   ├── repositories/          # Data access interfaces
│   │   └── services/              # Business services
│   ├── infrastructure/            # External concerns
│   │   ├── database/              # PostgreSQL setup
│   │   ├── messaging/             # Kafka integration
│   │   └── external/              # Third-party APIs
│   └── index.ts                   # Service entry point
├── project.json                   # Nx project configuration
├── Dockerfile                     # Container configuration
└── k8s/                          # Kubernetes manifests
```

### 3.4 Development Workflow

#### 3.4.1 Nx Commands

```bash
# Build affected projects only
nx affected:build

# Test affected projects only
nx affected:test

# Generate new service
nx g @nx/node:app new-service

# Generate shared library
nx g @nx/js:lib shared-utils

# Run specific service
nx serve account-service

# Build all projects
nx run-many --target=build --all
```

#### 3.4.2 CI/CD Integration

The monorepo enables intelligent CI/CD with affected project detection:

```yaml
# Only build and deploy changed services
- name: Get affected projects
  run: echo "affected=$(npx nx print-affected --type=app --select=projects)" >> $GITHUB_OUTPUT

- name: Build affected services
  run: npx nx affected --target=build --parallel=3

- name: Deploy affected services
  run: |
    for app in ${{ steps.affected.outputs.affected }}; do
      kubectl apply -f apps/$app/k8s/
    done
```

### 3.5 Database Strategy

#### 3.5.1 Service-Specific Databases

Each service owns its database while sharing infrastructure:

```yaml
# Shared PostgreSQL cluster with service-specific databases
databases:
  - name: account_service
    owner: account_svc_user
    schemas: [public, audit]

  - name: property_service
    owner: property_svc_user
    schemas: [public, gis, audit]
    extensions: [postgis]

  - name: lease_service
    owner: lease_svc_user
    schemas: [public, documents, audit]
```

#### 3.5.2 Cross-Service Data Access

Services communicate via events, not direct database access:

```typescript
// Property service publishes events
class PropertyService {
  async createProperty(data: CreatePropertyDto): Promise<Property> {
    const property = await this.repository.create(data);

    // Publish event for other services
    await this.eventBus.publish('property.events', {
      eventType: 'property.created',
      data: property,
    });

    return property;
  }
}

// Search service consumes events
class SearchService {
  @EventHandler('property.created')
  async handlePropertyCreated(event: PropertyCreatedEvent): Promise<void> {
    await this.indexProperty(event.data);
  }
}
```

## 4. System Overview

### 3.1 High-Level Architecture (Property Discovery Focused)

```mermaid
graph TB
    subgraph "Client Layer"
        WebApp[Property Discovery Web App<br/>Next.js with MapBox]
        MobileWeb[Mobile Web<br/>Offline Capable PWA]
        PartnerAPI[Partner APIs]
    end

    subgraph "Edge Layer"
        CloudFront[AWS CloudFront<br/>CDN & Map Tiles Cache]
    end

    subgraph "API Layer"
        AWSAPIGW[AWS API Gateway<br/>Rate Limiting, WAF, DDoS Protection]
        ALB[Application Load Balancer]
    end

    subgraph "EKS Cluster"
        subgraph "Gateway Services"
            Auth0Adapter[Auth0 Adapter Service<br/>Token Validation & Progressive Disclosure]
        end

        subgraph "Property Discovery Services (Priority)"
            PropertySvc[Property Discovery<br/>Service]
            SearchSvc[Property Search<br/>Service]
            GeocodingSvc[Geocoding<br/>Service]
            ClaimingSvc[Property Claiming<br/>Service]
        end

        subgraph "Core Services"
            AccountSvc[Account<br/>Service]
            LeaseSvc[Lease<br/>Service]
            Section180Svc[Section 180<br/>Service]
        end

        subgraph "Supporting Services"
            AnalyticsSvc[Analytics<br/>Service]
            DocSvc[Document<br/>Service]
            NotifSvc[Notification<br/>Service]
            WorkflowSvc[Workflow<br/>Service]
            BFFSvc[BFF<br/>Service]
        end

        subgraph "Shared Packages"
            RedisClient[Shared Redis<br/>Package]
        end
    end

    subgraph "Data Layer"
        RDS[(Amazon RDS<br/>PostgreSQL)]
        ElastiCache[(ElastiCache<br/>Redis)]
        OpenSearch[(OpenSearch)]
        S3[(S3 / Glacier)]
        MSK[Amazon MSK<br/>Kafka]
        Snowflake[(Snowflake<br/>Regrid Data)]
    end

    subgraph "External Services"
        MapBox[MapBox<br/>Geocoding & Tiles]
        GoogleMaps[Google Maps<br/>Fallback Geocoding]
        USDA[USDA APIs<br/>Agricultural Data]
    end

    WebApp --> CloudFront
    MobileWeb --> CloudFront
    PartnerAPI --> AWSAPIGW

    CloudFront --> AWSAPIGW
    AWSAPIGW --> ALB
    ALB --> Auth0Adapter

    Auth0Adapter --> PropertySvc
    Auth0Adapter --> SearchSvc
    Auth0Adapter --> GeocodingSvc
    Auth0Adapter --> ClaimingSvc
    Auth0Adapter --> AccountSvc

    PropertySvc --> RDS
    PropertySvc --> Snowflake
    SearchSvc --> OpenSearch
    GeocodingSvc --> MapBox
    GeocodingSvc --> GoogleMaps
    PropertySvc --> USDA

    PropertySvc --> RedisClient
    SearchSvc --> RedisClient
    Auth0Adapter --> RedisClient

    RedisClient --> ElastiCache

    DocSvc --> S3

    PropertySvc --> MSK
    SearchSvc --> MSK
    ClaimingSvc --> MSK

    MSK --> Snowflake
    AnalyticsSvc --> Snowflake
```

### 3.2 Request Flow Example

To clarify how requests flow through the architecture:

```mermaid
sequenceDiagram
    participant Client
    participant CloudFront
    participant AWSAPI as AWS API Gateway
    participant ALB
    participant Auth0Adapter
    participant PropertySvc as Property Service
    participant RDS
    participant Kafka

    Client->>CloudFront: GET /api/v1/properties
    CloudFront->>AWSAPI: Forward request

    Note over AWSAPI: Rate limiting check<br/>WAF rules check<br/>Basic validation

    AWSAPI->>ALB: Route to cluster
    ALB->>Auth0Adapter: Forward request

    Note over Auth0Adapter: Validate JWT token<br/>Check permissions<br/>Enrich context

    Auth0Adapter->>PropertySvc: Authorized request
    PropertySvc->>RDS: Query properties
    RDS-->>PropertySvc: Property data

    PropertySvc->>Kafka: Emit property.viewed event

    PropertySvc-->>Auth0Adapter: Response
    Auth0Adapter-->>ALB: Response
    ALB-->>AWSAPI: Response
    AWSAPI-->>CloudFront: Response
    CloudFront-->>Client: Response
```

### 3.3 Service Inventory (Property Discovery Focused)

| Service                    | Purpose                                 | Technology      | Database           | Priority |
| -------------------------- | --------------------------------------- | --------------- | ------------------ | -------- |
| Auth0 Adapter              | Auth validation, progressive disclosure | Node.js/Express | Redis only         | P0       |
| Property Discovery Service | Property search, profiles, intelligence | Node.js/Express | RDS + Snowflake    | P0       |
| Property Search Service    | Rural address geocoding, filtering      | Node.js/Express | OpenSearch + Redis | P0       |
| Geocoding Service          | MapBox + Google Maps integration        | Node.js/Express | Redis only         | P0       |
| Property Claiming Service  | Ownership verification workflow         | Node.js/Express | RDS PostgreSQL     | P0       |
| Account Service            | User management, profiles               | Node.js/Express | RDS PostgreSQL     | P1       |
| Document Service           | File storage, verification docs         | Node.js/Express | S3 + RDS           | P1       |
| Notification Service       | Email, SMS, push notifications          | Node.js/Express | RDS PostgreSQL     | P1       |
| Analytics Service          | Property discovery metrics              | Node.js/Express | RDS + Snowflake    | P1       |
| Lease Service              | Lease lifecycle management              | Node.js/Express | RDS PostgreSQL     | P2       |
| Section 180 Service        | Tax program workflow                    | Node.js/Express | RDS PostgreSQL     | P2       |
| Workflow Service           | Business process orchestration          | Node.js/Express | RDS PostgreSQL     | P2       |
| BFF Service                | Backend for Frontend                    | Node.js/Express | Redis only         | P2       |

## 5. Vercel Full-Stack Architecture

### 5.1 Vercel Platform Overview

```mermaid
graph TB
    subgraph "Vercel Platform"
        subgraph "Edge Network (100+ Locations)"
            Edge1[Edge Location 1<br/>CDN, Edge Functions]
            Edge2[Edge Location 2<br/>CDN, Edge Functions]
            EdgeN[Edge Location N<br/>CDN, Edge Functions]
        end

        subgraph "Serverless Compute"
            NextJS[Next.js Application<br/>Frontend + API Routes]
            EdgeFunc[Edge Functions<br/>Geocoding, Auth, Search]
            ServerlessFunc[Serverless Functions<br/>Complex Business Logic]
        end

        subgraph "Data & Storage"
            VercelBlob[Vercel Blob<br/>File Storage]
            VercelKV[Vercel KV<br/>Redis Cache]
            Analytics[Vercel Analytics<br/>Built-in Monitoring]
        end
    end

    subgraph "External Services"
        Database[Serverless PostgreSQL<br/>Neon or Supabase]
        Snowflake[Snowflake<br/>Analytics & Regrid Data]
        Auth0[Auth0<br/>Authentication]
        MapBox[MapBox<br/>Maps & Geocoding]
    end

    Edge1 --> NextJS
    Edge2 --> NextJS
    EdgeN --> NextJS

    NextJS --> EdgeFunc
    NextJS --> ServerlessFunc
    NextJS --> VercelBlob
    NextJS --> VercelKV

    NextJS --> Database
    NextJS --> Snowflake
    NextJS --> Auth0
    NextJS --> MapBox

    EdgeFunc --> Database
    EdgeFunc --> VercelKV
```

### 4.2 Network Architecture

```mermaid
graph TB
    subgraph "VPC 10.0.0.0/16"
        subgraph "Public Subnets"
            PubSub1[Public Subnet 1<br/>10.0.1.0/24]
            PubSub2[Public Subnet 2<br/>10.0.2.0/24]
            PubSub3[Public Subnet 3<br/>10.0.3.0/24]

            NAT1[NAT Gateway]
            NAT2[NAT Gateway]
            ALB[Application<br/>Load Balancer]
            Bastion[Bastion Host]
        end

        subgraph "Private Subnets"
            PrivSub1[Private Subnet 1<br/>10.0.10.0/24]
            PrivSub2[Private Subnet 2<br/>10.0.11.0/24]
            PrivSub3[Private Subnet 3<br/>10.0.12.0/24]

            EKSNodes[EKS Worker Nodes]
            Lambda[Lambda Functions]
            ECS[ECS Tasks]
        end

        subgraph "Data Subnets"
            DataSub1[Data Subnet 1<br/>10.0.20.0/24]
            DataSub2[Data Subnet 2<br/>10.0.21.0/24]
            DataSub3[Data Subnet 3<br/>10.0.22.0/24]

            RDS[(RDS Instances)]
            ElastiCache[(ElastiCache)]
            MSK[MSK Brokers]
        end
    end

    Internet[Internet] --> IGW[Internet Gateway]
    IGW --> PubSub1
    IGW --> PubSub2
    IGW --> PubSub3

    PubSub1 --> NAT1
    PubSub2 --> NAT2

    NAT1 --> PrivSub1
    NAT2 --> PrivSub2

    PrivSub1 --> DataSub1
    PrivSub2 --> DataSub2
    PrivSub3 --> DataSub3
```

### 4.3 Security Groups

| Security Group | Inbound Rules      | Purpose              |
| -------------- | ------------------ | -------------------- |
| ALB-SG         | 443 from 0.0.0.0/0 | Public load balancer |
| EKS-SG         | All from VPC       | Kubernetes cluster   |
| RDS-SG         | 5432 from EKS-SG   | Database access      |
| Redis-SG       | 6379 from EKS-SG   | Cache access         |
| MSK-SG         | 9092 from EKS-SG   | Kafka access         |

### 4.4 AWS Service Selection

| Requirement             | AWS Service       | Rationale                           |
| ----------------------- | ----------------- | ----------------------------------- |
| Container Orchestration | EKS               | Managed Kubernetes, broad ecosystem |
| API Gateway             | API Gateway + WAF | Built-in rate limiting, security    |
| Service Mesh            | App Mesh          | AWS-native, lower complexity        |
| Load Balancing          | ALB               | Layer 7 routing, SSL termination    |
| Databases               | RDS PostgreSQL    | Managed, automated backups          |
| Caching                 | ElastiCache Redis | Managed, high availability          |
| Search                  | OpenSearch        | Managed Elasticsearch               |
| Object Storage          | S3                | Durability, lifecycle policies      |
| Secrets                 | Secrets Manager   | Rotation, encryption                |
| Monitoring              | CloudWatch        | Native integration                  |
| Tracing                 | X-Ray             | Distributed tracing                 |

## 5. Service Architecture

### 5.1 Service Design Patterns

#### Gateway Architecture Clarification

The architecture uses a two-tier gateway approach:

1. **AWS API Gateway** (Infrastructure Layer):

   - Rate limiting and throttling
   - DDoS protection via AWS Shield
   - WAF rules for security
   - SSL/TLS termination
   - Basic request validation
   - API key management

2. **Auth0 Adapter Service** (Business Logic Layer):
   - Auth0 token validation and translation
   - BirdDog-specific permission checks
   - User context enrichment
   - Service routing logic
   - Token caching via shared Redis package
   - Audit logging for authentication events

```mermaid
graph LR
    Client[Client] --> AWSAPI[AWS API Gateway<br/>Infrastructure Security]
    AWSAPI --> Auth0[Auth0 Adapter<br/>Business Logic]
    Auth0 --> Services[Backend Services]

    Auth0 --> Redis[Shared Redis Package]
    Redis --> ElastiCache[(ElastiCache)]
```

#### 5.1.1 Microservice Template

```typescript
// Standard service structure
src/
├── api/
│   ├── controllers/
│   ├── middlewares/
│   └── routes/
├── domain/
│   ├── entities/
│   ├── repositories/
│   └── services/
├── infrastructure/
│   ├── database/
│   ├── messaging/
│   └── external/
├── shared/
│   ├── errors/
│   ├── types/
│   └── utils/
└── index.ts
```

#### 5.1.2 Service Communication

- **Synchronous**: REST over HTTP/2
- **Asynchronous**: Events via Kafka
- **Service Discovery**: Kubernetes DNS
- **Circuit Breaker**: Implemented in service mesh
- **Retry Logic**: Exponential backoff

### 5.2 Core Services

#### 5.2.1 Account Service

```yaml
Service: Account Service
Responsibilities:
  - User registration and profile management
  - Role and permission management
  - Team member invitations
  - Account settings

API Endpoints: POST   /api/v1/accounts/register
  GET    /api/v1/accounts/profile
  PUT    /api/v1/accounts/profile
  POST   /api/v1/accounts/invite
  GET    /api/v1/accounts/team

Events Published:
  - account.created
  - account.updated
  - team.member.invited
  - team.member.joined

Dependencies:
  - Auth0 (authentication)
  - Notification Service
  - Event Bus
```

#### 5.2.2 Property Discovery Service

```yaml
Service: Property Discovery Service
Responsibilities:
  - Property search and discovery
  - Property profile pages with progressive disclosure
  - Agricultural intelligence integration (USDA APIs)
  - Property boundary visualization from Regrid/Snowflake
  - Property comparison and analytics
  - Integration with claiming workflow

API Endpoints:
  GET    /api/v1/properties/search          # Property search with filters
  GET    /api/v1/properties/{id}            # Property profile with disclosure tiers
  GET    /api/v1/properties/{id}/intelligence # Agricultural data (soil, crops, etc.)
  GET    /api/v1/properties/{id}/boundaries  # GeoJSON boundaries from Regrid
  GET    /api/v1/properties/compare          # Property comparison
  POST   /api/v1/properties/{id}/save        # Save property for user
  GET    /api/v1/properties/recommendations  # Personalized recommendations

Events Published:
  - property.viewed
  - property.saved
  - property.compared
  - property.intelligence.accessed
  - property.claim.initiated

Dependencies:
  - Snowflake (Regrid data)
  - USDA APIs (agricultural intelligence)
  - Geocoding Service
  - Property Claiming Service
  - Document Service
  - Search Service
  - Event Bus
```

#### 5.2.3 Property Search Service

```yaml
Service: Property Search Service
Responsibilities:
  - Rural address geocoding (MapBox + Google fallback)
  - Property indexing and search optimization
  - Advanced filtering (acreage, soil quality, location)
  - Search result ranking and relevance
  - Saved searches and alerts

API Endpoints:
  GET    /api/v1/search/properties           # Property search with filters
  POST   /api/v1/search/geocode              # Address to coordinates
  GET    /api/v1/search/suggestions          # Search autocomplete
  POST   /api/v1/search/saved                # Save search criteria
  GET    /api/v1/search/saved                # Get saved searches
  GET    /api/v1/search/nearby               # Properties near location

Events Published:
  - search.performed
  - search.saved
  - geocoding.requested
  - search.results.clicked

Dependencies:
  - OpenSearch (property index)
  - Geocoding Service
  - Property Discovery Service
  - Event Bus
```

#### 5.2.4 Geocoding Service

```yaml
Service: Geocoding Service
Responsibilities:
  - Hybrid geocoding (MapBox primary, Google fallback)
  - Rural address handling (RR, FM roads, coordinates)
  - Parcel ID and PLSS grid system support
  - Geocoding result caching and optimization
  - Location-based property discovery

API Endpoints:
  POST   /api/v1/geocoding/address           # Address to coordinates
  POST   /api/v1/geocoding/coordinates       # Coordinates to address
  POST   /api/v1/geocoding/parcel            # Parcel ID lookup
  POST   /api/v1/geocoding/plss              # Section/Township/Range
  GET    /api/v1/geocoding/suggestions       # Address autocomplete

Events Published:
  - geocoding.success
  - geocoding.fallback.used
  - geocoding.failed

Dependencies:
  - MapBox Geocoding API
  - Google Places API
  - Redis (caching)
  - Event Bus
```

#### 5.2.5 Property Claiming Service

```yaml
Service: Property Claiming Service
Responsibilities:
  - Multi-step property claiming workflow
  - Identity and ownership verification
  - Document upload and validation
  - Verification status tracking
  - Integration with property discovery

API Endpoints:
  POST   /api/v1/claims/initiate             # Start claiming process
  GET    /api/v1/claims/{id}                 # Get claim status
  PUT    /api/v1/claims/{id}/identity        # Submit identity verification
  PUT    /api/v1/claims/{id}/ownership       # Submit ownership documents
  PUT    /api/v1/claims/{id}/documents       # Upload verification documents
  POST   /api/v1/claims/{id}/submit          # Submit for review
  GET    /api/v1/claims/user/{userId}        # Get user's claims

Events Published:
  - claim.initiated
  - claim.identity.submitted
  - claim.ownership.submitted
  - claim.documents.uploaded
  - claim.submitted
  - claim.approved
  - claim.rejected

Dependencies:
  - Property Discovery Service
  - Document Service
  - Account Service
  - Notification Service
  - Event Bus
```

### 5.3 Supporting Services

#### 5.3.1 BFF (Backend for Frontend) Service

- Aggregates data from multiple services
- Optimizes for specific client needs
- Handles authentication token management
- Implements caching strategies
- Reduces client-side complexity

#### 5.3.2 Workflow Service

- Orchestrates multi-step processes
- Implements saga pattern for distributed transactions
- Handles compensation logic
- Provides process visibility

### 5.4 Service Integration Patterns

```typescript
// Event Publishing Pattern
class PropertyService {
  async createProperty(data: CreatePropertyDto): Promise<Property> {
    // 1. Validate input
    const validated = await this.validator.validate(data);

    // 2. Business logic
    const property = await this.repository.create(validated);

    // 3. Publish event
    await this.eventBus.publish({
      topic: 'property.events',
      key: property.id,
      value: {
        eventType: 'property.created',
        timestamp: new Date(),
        data: property,
      },
    });

    // 4. Return result
    return property;
  }
}

// Event Consumption Pattern
class AnalyticsService {
  @KafkaConsumer('property.events')
  async handlePropertyEvent(event: PropertyEvent): Promise<void> {
    switch (event.eventType) {
      case 'property.created':
        await this.metrics.incrementCounter('properties.created');
        await this.updateDashboard(event.data);
        break;
      // ... other cases
    }
  }
}
```

## 6. Data Architecture

### 6.1 Data Strategy

```mermaid
graph TB
    subgraph "Operational Layer"
        PG1[(Property Service<br/>PostgreSQL)]
        PG2[(Account Service<br/>PostgreSQL)]
        PG3[(Lease Service<br/>PostgreSQL)]
        PG4[(Section 180<br/>PostgreSQL)]
    end

    subgraph "Event Streaming"
        Kafka[Apache Kafka<br/>Amazon MSK]
    end

    subgraph "Processing Layer"
        RT[Real-time<br/>Analytics]
        Batch[Batch ETL<br/>Glue/EMR]
        Stream[Stream<br/>Processing]
    end

    subgraph "Analytics Layer - Snowflake"
        Bronze[Bronze Layer<br/>Raw Events]
        Silver[Silver Layer<br/>Cleaned Data]
        Gold[Gold Layer<br/>Analytics]
    end

    PG1 --> |CDC/Events| Kafka
    PG2 --> |CDC/Events| Kafka
    PG3 --> |CDC/Events| Kafka
    PG4 --> |CDC/Events| Kafka

    Kafka --> RT
    Kafka --> Batch
    Kafka --> Stream

    RT --> Bronze
    Batch --> Silver
    Stream --> Bronze

    Bronze --> Silver
    Silver --> Gold
```

### 6.2 Database Design

#### 6.2.1 Service Database Isolation

Each service owns its database schema:

- No cross-service database joins
- Data synchronization via events
- Read models for querying needs
- Database-per-service pattern

#### 6.2.2 Shared Redis Package Architecture

The shared Redis package provides a consistent interface for all services to interact with ElastiCache:

```typescript
// Shared Redis Package Structure
export class SharedRedisClient {
  private connectionPool: Redis.Cluster;

  constructor(config: RedisConfig) {
    this.connectionPool = new Redis.Cluster(
      [
        { host: process.env.ELASTICACHE_ENDPOINT_1, port: 6379 },
        { host: process.env.ELASTICACHE_ENDPOINT_2, port: 6379 },
        { host: process.env.ELASTICACHE_ENDPOINT_3, port: 6379 },
      ],
      {
        redisOptions: {
          password: process.env.REDIS_PASSWORD,
          tls: { servername: process.env.ELASTICACHE_ENDPOINT },
        },
      },
    );
  }

  // Common caching patterns
  async cacheWithTTL(key: string, value: any, ttl: number): Promise<void> {
    await this.connectionPool.setex(key, ttl, JSON.stringify(value));
  }

  // Auth-specific methods
  async cacheTokenValidation(token: string, claims: any): Promise<void> {
    const key = `auth:token:${this.hashToken(token)}`;
    await this.cacheWithTTL(key, claims, 300); // 5 min TTL
  }

  // Service-specific namespacing
  async setServiceCache(
    service: string,
    key: string,
    value: any,
  ): Promise<void> {
    const namespacedKey = `${service}:${key}`;
    await this.cacheWithTTL(namespacedKey, value, 3600);
  }
}

// Used across all services
import { SharedRedisClient } from '@birddog/shared-redis';
const redis = new SharedRedisClient(config);
```

This approach provides:

- Consistent connection pooling across services
- Standardized caching patterns
- Service-specific namespacing
- Built-in monitoring and metrics
- Simplified ElastiCache cluster management

#### 6.2.3 PostgreSQL Configuration

```sql
-- Standard configuration for service databases
CREATE DATABASE property_service
  WITH
  ENCODING = 'UTF8'
  LC_COLLATE = 'en_US.utf8'
  LC_CTYPE = 'en_US.utf8'
  CONNECTION LIMIT = 100;

-- Enable extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "postgis";  -- For property service
CREATE EXTENSION IF NOT EXISTS "pg_stat_statements";
```

### 6.3 Event Streaming Architecture

#### 6.3.1 Kafka Topic Design

```yaml
Topics:
  # Entity events
  - account.events
  - property.events
  - lease.events
  - section180.events

  # System events
  - audit.events
  - notification.events
  - analytics.events

  # Dead letter queues
  - dlq.account
  - dlq.property
  - dlq.lease

Configuration:
  - Partitions: 6 (per topic)
  - Replication: 3
  - Retention: 7 days (entity), 30 days (audit)
  - Compression: snappy
```

#### 6.3.2 Event Schema

```typescript
interface BaseEvent {
  eventId: string; // UUID
  eventType: string; // e.g., "property.created"
  eventVersion: string; // "1.0"
  timestamp: Date; // Event time
  tenantId: string; // Multi-tenancy support
  userId: string; // Who triggered
  correlationId: string; // Trace requests
  metadata: {
    source: string; // Service name
    ipAddress?: string; // Client IP
    userAgent?: string; // Client info
  };
  data: object; // Event-specific payload
}
```

### 6.4 Analytics Architecture

#### 6.4.1 Medallion Architecture

**Bronze Layer (Raw)**

- Raw events from Kafka
- No transformation
- Partitioned by date/hour
- Compressed Parquet format

**Silver Layer (Cleaned)**

- Validated and cleaned data
- Standardized schemas
- Deduplication applied
- Business logic applied

**Gold Layer (Analytics)**

- Aggregated metrics
- Business KPIs
- ML feature stores
- Report-ready datasets

#### 6.4.2 Data Pipeline

```python
# Example Bronze Layer ingestion (AWS Glue)
def process_events(kafka_stream):
    return (kafka_stream
        .select(
            col("key").alias("event_key"),
            col("value.eventId").alias("event_id"),
            col("value.eventType").alias("event_type"),
            col("value.timestamp").alias("event_timestamp"),
            col("value.data").alias("event_data"),
            current_timestamp().alias("ingestion_timestamp")
        )
        .writeStream
        .partitionBy("event_type", year("event_timestamp"),
                     month("event_timestamp"), day("event_timestamp"))
        .format("parquet")
        .option("path", "s3://birddog-analytics/bronze/events")
        .option("checkpointLocation", "s3://birddog-analytics/checkpoints")
        .start()
    )
```

## 7. Security Architecture

### 7.1 Security Layers

```mermaid
graph TB
    subgraph "Security Architecture"
        subgraph "Edge Security"
            CF[CloudFront]
            WAF[AWS WAF]
            Shield[DDoS Shield]
        end

        subgraph "Application Security"
            APIGW[API Gateway]
            Auth0[Auth0 Integration]
            RateLimit[Rate Limiting]
        end

        subgraph "Network Security"
            VPC[VPC]
            SG[Security Groups]
            NACL[NACLs]
            PL[PrivateLink]
        end

        subgraph "Data Security"
            EncRest[Encryption at Rest]
            EncTransit[Encryption in Transit]
            KMS[AWS KMS]
        end
    end

    Internet[Internet Traffic] --> CF
    CF --> WAF
    WAF --> Shield
    Shield --> APIGW
    APIGW --> Auth0
    Auth0 --> RateLimit
    RateLimit --> VPC
    VPC --> SG
    SG --> NACL
    NACL --> PL

    PL --> EncTransit
    EncTransit --> EncRest
    EncRest --> KMS
```

### 7.2 Authentication & Authorization

#### 7.2.1 Auth Flow

```mermaid
sequenceDiagram
    participant User
    participant AWSAPIGW as AWS API Gateway
    participant Auth0Adapter as Auth0 Adapter Service
    participant Auth0 as Auth0
    participant Service as Backend Service
    participant Redis as Redis Cache

    User->>AWSAPIGW: API Request + JWT Token
    AWSAPIGW->>AWSAPIGW: Rate Limiting Check
    AWSAPIGW->>AWSAPIGW: WAF Rules Check
    AWSAPIGW->>Auth0Adapter: Forward Request

    Auth0Adapter->>Redis: Check Token Cache
    alt Token Cached and Valid
        Redis-->>Auth0Adapter: Cached Token Info
    else Token Not Cached
        Auth0Adapter->>Auth0: Validate Token
        Auth0-->>Auth0Adapter: Token Valid + Claims
        Auth0Adapter->>Redis: Cache Token Info (TTL: 5min)
    end

    Auth0Adapter->>Auth0Adapter: Extract Claims
    Auth0Adapter->>Auth0Adapter: Permission Check
    Auth0Adapter->>Service: Forward with User Context
    Service-->>Auth0Adapter: Response
    Auth0Adapter-->>AWSAPIGW: Response
    AWSAPIGW-->>User: Response
```

#### 7.2.2 Service-to-Service Auth

- mTLS between services
- Service accounts with IAM roles
- Short-lived tokens
- Audit logging

### 7.3 Encryption Strategy

| Data State | Method    | Key Management   |
| ---------- | --------- | ---------------- |
| At Rest    | AES-256   | AWS KMS          |
| In Transit | TLS 1.3   | ACM Certificates |
| Secrets    | Encrypted | Secrets Manager  |
| Backups    | Encrypted | S3 SSE-KMS       |

### 7.4 Compliance & Audit

```typescript
// Audit Event Structure
interface AuditEvent {
  timestamp: Date;
  userId: string;
  action: string;
  resource: string;
  result: 'success' | 'failure';
  metadata: {
    ip: string;
    userAgent: string;
    requestId: string;
    changes?: object;
  };
}

// Automatic audit logging
@AuditLog()
async updateProperty(id: string, data: UpdatePropertyDto): Promise<Property> {
  // Business logic
  // Audit event automatically generated
}
```

## 8. Integration Architecture

### 8.1 External Service Integration

```mermaid
graph TB
    subgraph "Teddy Platform"
        IL[Integration Layer]

        subgraph "Adapters"
            Auth0Adp[Auth0<br/>Adapter]
            ResendAdp[Resend<br/>Email]
            MapsAdp[Google<br/>Maps API]
            SnowflakeAdp[Snowflake<br/>Connector]
        end

        subgraph "Core Services"
            Services[Backend Services]
        end
    end

    subgraph "External Services"
        Auth0Ext[Auth0]
        ResendExt[Resend]
        GoogleMaps[Google Maps]
        SnowflakeExt[Snowflake]
    end

    Services --> IL
    IL --> Auth0Adp
    IL --> ResendAdp
    IL --> MapsAdp
    IL --> SnowflakeAdp

    Auth0Adp --> Auth0Ext
    ResendAdp --> ResendExt
    MapsAdp --> GoogleMaps
    SnowflakeAdp --> SnowflakeExt
```

### 8.2 Integration Patterns

#### 8.2.1 Circuit Breaker Pattern

```typescript
class ExternalServiceClient {
  private circuitBreaker = new CircuitBreaker({
    failureThreshold: 5,
    timeout: 3000,
    resetTimeout: 30000,
  });

  async callExternalService(data: any): Promise<Response> {
    return this.circuitBreaker.fire(async () => {
      const response = await fetch(this.endpoint, {
        method: 'POST',
        body: JSON.stringify(data),
        timeout: 2000,
      });

      if (!response.ok) {
        throw new Error(`External service error: ${response.status}`);
      }

      return response.json();
    });
  }
}
```

#### 8.2.2 Retry Strategy

- Exponential backoff
- Maximum 3 retries
- Dead letter queue for failures
- Alerting on repeated failures

### 8.3 API Gateway Configuration

```yaml
# API Gateway OpenAPI Spec
openapi: 3.0.0
info:
  title: Teddy Platform API
  version: 1.0.0

x-amazon-apigateway-request-validators:
  all:
    validateRequestBody: true
    validateRequestParameters: true

x-amazon-apigateway-gateway-responses:
  DEFAULT_4XX:
    responseTemplates:
      application/json: |
        {
          "error": "$context.error.message",
          "requestId": "$context.requestId"
        }

paths:
  /api/v1/properties:
    post:
      x-amazon-apigateway-integration:
        type: http_proxy
        uri: http://internal-alb.teddy.local/api/v1/properties
        requestParameters:
          integration.request.header.X-Request-ID: context.requestId
```

## 9. Deployment Architecture

### 9.1 Container Strategy

```dockerfile
# Base image for all services
FROM node:20-alpine AS base
RUN apk add --no-cache dumb-init
WORKDIR /app

# Dependencies
FROM base AS deps
COPY package*.json ./
RUN npm ci --only=production

# Build
FROM base AS build
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# Runtime
FROM base AS runtime
COPY --from=deps /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
EXPOSE 3000
USER node
ENTRYPOINT ["dumb-init", "--"]
CMD ["node", "dist/index.js"]
```

### 9.2 Kubernetes Deployment

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: property-service
  namespace: teddy-platform
spec:
  replicas: 3
  selector:
    matchLabels:
      app: property-service
  template:
    metadata:
      labels:
        app: property-service
    spec:
      serviceAccountName: property-service
      containers:
        - name: property-service
          image: 123456789.dkr.ecr.us-east-1.amazonaws.com/property-service:v1.0.0
          ports:
            - containerPort: 3000
          env:
            - name: NODE_ENV
              value: 'production'
            - name: DB_SECRET_NAME
              value: 'rds/property-service/credentials'
          resources:
            requests:
              memory: '256Mi'
              cpu: '250m'
            limits:
              memory: '512Mi'
              cpu: '500m'
          livenessProbe:
            httpGet:
              path: /health
              port: 3000
            initialDelaySeconds: 30
            periodSeconds: 10
          readinessProbe:
            httpGet:
              path: /ready
              port: 3000
            initialDelaySeconds: 5
            periodSeconds: 5
```

### 9.3 CI/CD Pipeline

```yaml
# AWS CodePipeline Configuration
stages:
  - name: Source
    actions:
      - name: SourceAction
        provider: GitHub
        configuration:
          repo: teddy-platform
          branch: main

  - name: Build
    actions:
      - name: BuildAction
        provider: CodeBuild
        configuration:
          ProjectName: teddy-build

  - name: Test
    actions:
      - name: UnitTests
        provider: CodeBuild
      - name: IntegrationTests
        provider: CodeBuild

  - name: Deploy-Dev
    actions:
      - name: DeployToDev
        provider: EKS
        configuration:
          ClusterName: teddy-dev

  - name: Deploy-Staging
    actions:
      - name: DeployToStaging
        provider: EKS
        configuration:
          ClusterName: teddy-staging

  - name: Deploy-Production
    actions:
      - name: ManualApproval
        provider: Manual
      - name: DeployToProduction
        provider: EKS
        configuration:
          ClusterName: teddy-production
```

## 10. Monitoring & Observability

### 10.1 Observability Stack

```mermaid
graph TB
    subgraph "Applications"
        App[Instrumented Code]
    end

    subgraph "Data Collection"
        Metrics[Metrics<br/>CloudWatch]
        Logs[Logs<br/>CloudWatch]
        Traces[Traces<br/>X-Ray]
        Events[Events<br/>Kafka]
    end

    subgraph "Visualization"
        Grafana[Grafana<br/>Unified Dashboards]
    end

    App --> Metrics
    App --> Logs
    App --> Traces
    App --> Events

    Metrics --> Grafana
    Logs --> Grafana
    Traces --> Grafana
    Events --> Grafana
```

### 10.2 Key Metrics

```typescript
// Service metrics
export const metrics = {
  // Business metrics
  propertiesCreated: new Counter({
    name: 'teddy_properties_created_total',
    help: 'Total number of properties created',
  }),

  // Technical metrics
  httpRequestDuration: new Histogram({
    name: 'http_request_duration_seconds',
    help: 'HTTP request latency',
    labelNames: ['method', 'route', 'status_code'],
  }),

  // Resource metrics
  databaseConnections: new Gauge({
    name: 'database_connections_active',
    help: 'Number of active database connections',
  }),
};
```

### 10.3 Alerting Strategy

| Alert                    | Condition                   | Action             |
| ------------------------ | --------------------------- | ------------------ |
| High Error Rate          | 5xx errors > 1% for 5 min   | Page on-call       |
| Slow Response            | p95 latency > 1s for 10 min | Email team         |
| Low Disk Space           | < 20% free space            | Auto-scale storage |
| High CPU                 | > 80% for 15 min            | Auto-scale pods    |
| Database Connection Pool | > 90% utilized              | Alert DBA          |

### 10.4 Distributed Tracing

```typescript
// X-Ray integration
import * as AWSXRay from 'aws-xray-sdk-core';
import * as express from 'express';

const app = express();
app.use(AWSXRay.express.openSegment('PropertyService'));

// Trace external calls
const tracedAxios = AWSXRay.captureHTTPsGlobal(require('axios'));

// Trace database calls
const tracedPG = AWSXRay.capturePostgres(require('pg'));

// Custom segments
app.get('/api/v1/properties/:id', async (req, res) => {
  const segment = AWSXRay.getSegment();
  const subsegment = segment.addNewSubsegment('PropertyLookup');

  try {
    subsegment.addAnnotation('propertyId', req.params.id);
    const property = await propertyService.findById(req.params.id);
    subsegment.close();
    res.json(property);
  } catch (error) {
    subsegment.addError(error);
    subsegment.close();
    throw error;
  }
});
```

## 11. Performance & Scalability

### 11.1 Performance Requirements

| Metric            | Target      | Measurement              |
| ----------------- | ----------- | ------------------------ |
| API Response Time | < 200ms p95 | CloudWatch metrics       |
| Page Load Time    | < 2s        | Real User Monitoring     |
| Throughput        | 1000 req/s  | Load testing             |
| Concurrent Users  | 10,000      | Application metrics      |
| Database Queries  | < 50ms p95  | RDS Performance Insights |

### 11.2 Scaling Strategy

```yaml
# Horizontal Pod Autoscaler
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: property-service-hpa
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: property-service
  minReplicas: 3
  maxReplicas: 20
  metrics:
    - type: Resource
      resource:
        name: cpu
        target:
          type: Utilization
          averageUtilization: 70
    - type: Resource
      resource:
        name: memory
        target:
          type: Utilization
          averageUtilization: 80
    - type: Pods
      pods:
        metric:
          name: http_requests_per_second
        target:
          type: AverageValue
          averageValue: '100'
```

### 11.3 Caching Strategy

```typescript
// Multi-layer caching
class CacheService {
  private localCache = new NodeCache({ stdTTL: 60 });
  private redisClient: Redis;

  async get<T>(key: string): Promise<T | null> {
    // L1: Local cache
    const local = this.localCache.get<T>(key);
    if (local) return local;

    // L2: Redis
    const cached = await this.redisClient.get(key);
    if (cached) {
      const parsed = JSON.parse(cached) as T;
      this.localCache.set(key, parsed);
      return parsed;
    }

    return null;
  }

  async set<T>(key: string, value: T, ttl?: number): Promise<void> {
    const serialized = JSON.stringify(value);

    // Set in both caches
    this.localCache.set(key, value, ttl);
    await this.redisClient.setex(key, ttl || 3600, serialized);
  }
}
```

### 11.4 Database Optimization

```sql
-- Partitioning strategy for large tables
CREATE TABLE lease_events (
    id UUID DEFAULT uuid_generate_v4(),
    lease_id UUID NOT NULL,
    event_type VARCHAR(50) NOT NULL,
    event_data JSONB NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    PRIMARY KEY (id, created_at)
) PARTITION BY RANGE (created_at);

-- Create monthly partitions
CREATE TABLE lease_events_2025_01 PARTITION OF lease_events
    FOR VALUES FROM ('2025-01-01') TO ('2025-02-01');

-- Indexes for common queries
CREATE INDEX idx_lease_events_lease_id ON lease_events (lease_id);
CREATE INDEX idx_lease_events_type_date ON lease_events (event_type, created_at);
```

## 12. Disaster Recovery

### 12.1 DR Strategy

| Component      | RPO   | RTO    | Strategy                            |
| -------------- | ----- | ------ | ----------------------------------- |
| Database       | 5 min | 15 min | Multi-AZ RDS with automated backups |
| Application    | 0 min | 5 min  | Multi-AZ EKS deployment             |
| Object Storage | 0 min | 0 min  | S3 cross-region replication         |
| Cache          | N/A   | 5 min  | Rebuild from database               |
| Message Queue  | 0 min | 5 min  | Multi-AZ MSK deployment             |

### 12.2 Backup Strategy

```yaml
# Automated backup configuration
backups:
  rds:
    automated_backups: true
    backup_window: '03:00-04:00'
    retention_period: 30
    copy_to_region: 'us-west-2'

  s3:
    lifecycle_rules:
      - transition_to_ia: 30
      - transition_to_glacier: 90
      - expiration: 2555 # 7 years

  application_state:
    frequency: 'daily'
    retention: 7
    method: 'kubernetes_snapshots'
```

### 12.3 Incident Response

```mermaid
graph TD
    A[Incident Detected] --> B{Severity?}
    B -->|Critical| C[Page On-Call]
    B -->|High| D[Alert Team]
    B -->|Medium| E[Create Ticket]

    C --> F[Incident Commander]
    F --> G[Assemble Team]
    G --> H[Diagnose Issue]
    H --> I[Implement Fix]
    I --> J[Verify Resolution]
    J --> K[Post-Mortem]

    D --> L[Team Review]
    L --> H

    E --> M[Queue for Sprint]
```

## 13. Development & Testing

### 13.1 Development Environment

```yaml
# Docker Compose for local development
version: '3.8'
services:
  postgres:
    image: postgres:15-alpine
    environment:
      POSTGRES_PASSWORD: local_dev
    ports:
      - '5432:5432'
    volumes:
      - postgres_data:/var/lib/postgresql/data

  redis:
    image: redis:7-alpine
    ports:
      - '6379:6379'

  kafka:
    image: confluentinc/cp-kafka:latest
    depends_on:
      - zookeeper
    ports:
      - '9092:9092'
    environment:
      KAFKA_ZOOKEEPER_CONNECT: zookeeper:2181
      KAFKA_ADVERTISED_LISTENERS: PLAINTEXT://localhost:9092

  localstack:
    image: localstack/localstack
    ports:
      - '4566:4566'
    environment:
      SERVICES: s3,sqs,secretsmanager

volumes:
  postgres_data:
```

### 13.2 Testing Strategy

```typescript
// Test pyramid implementation
describe('PropertyService', () => {
  // Unit tests (70%)
  describe('unit tests', () => {
    it('should validate property data', async () => {
      const validator = new PropertyValidator();
      const result = await validator.validate(mockPropertyData);
      expect(result.isValid).toBe(true);
    });
  });

  // Integration tests (20%)
  describe('integration tests', () => {
    it('should create property in database', async () => {
      const property = await propertyService.create(validPropertyData);
      expect(property.id).toBeDefined();

      const saved = await propertyRepository.findById(property.id);
      expect(saved).toMatchObject(validPropertyData);
    });
  });

  // E2E tests (10%)
  describe('e2e tests', () => {
    it('should complete property creation flow', async () => {
      const response = await request(app)
        .post('/api/v1/properties')
        .set('Authorization', `Bearer ${token}`)
        .send(propertyData);

      expect(response.status).toBe(201);
      expect(response.body.id).toBeDefined();
    });
  });
});
```

### 13.3 Performance Testing

```javascript
// k6 load test script
import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  stages: [
    { duration: '5m', target: 100 }, // Ramp up
    { duration: '10m', target: 1000 }, // Stay at 1000 users
    { duration: '5m', target: 0 }, // Ramp down
  ],
  thresholds: {
    http_req_duration: ['p(95)<500'], // 95% of requests under 500ms
    http_req_failed: ['rate<0.01'], // Error rate under 1%
  },
};

export default function () {
  const response = http.get(
    'https://api.teddy.birddogit.com/api/v1/properties',
  );

  check(response, {
    'status is 200': (r) => r.status === 200,
    'response time < 500ms': (r) => r.timings.duration < 500,
  });

  sleep(1);
}
```

## 14. Migration Strategy

### 14.1 Migration Phases

```mermaid
gantt
    title Teddy Platform Migration Timeline
    dateFormat  YYYY-MM-DD
    section Phase 1
    Data Migration Planning    :2025-02-01, 14d
    User Migration Strategy    :2025-02-15, 7d
    section Phase 2
    Property Data Migration    :2025-03-01, 21d
    User Account Migration     :2025-03-15, 14d
    section Phase 3
    Feature Parity Testing     :2025-04-01, 14d
    Beta User Migration        :2025-04-15, 14d
    section Phase 4
    General Availability       :2025-05-01, 7d
    Legacy Shutdown           :2025-06-01, 7d
```

### 14.2 Data Migration

```python
# ETL script for legacy data migration
class LegacyDataMigrator:
    def __init__(self, legacy_db, new_db):
        self.legacy_db = legacy_db
        self.new_db = new_db
        self.error_log = []

    def migrate_properties(self):
        """Migrate property data with transformation"""
        legacy_properties = self.legacy_db.query("SELECT * FROM properties")

        for prop in legacy_properties:
            try:
                # Transform legacy schema to new schema
                new_property = {
                    'id': str(uuid.uuid4()),
                    'legacy_id': prop['property_id'],
                    'name': prop['property_name'],
                    'location': {
                        'address': self.parse_address(prop['address']),
                        'coordinates': [prop['latitude'], prop['longitude']]
                    },
                    'acreage': {
                        'total': prop['total_acres'],
                        'tillable': prop['tillable_acres'] or 0,
                        'pasture': prop['pasture_acres'] or 0
                    },
                    'created_at': prop['created_date'],
                    'migrated_at': datetime.now()
                }

                self.new_db.insert('properties', new_property)

            except Exception as e:
                self.error_log.append({
                    'property_id': prop['property_id'],
                    'error': str(e)
                })
```

### 14.3 Rollback Strategy

1. **Blue-Green Deployment**: Maintain both systems running
2. **Feature Flags**: Gradual feature rollout
3. **Database Sync**: Bidirectional sync during transition
4. **Quick Rollback**: DNS switch for immediate reversion

## 15. Micro-Frontend Strategy

### 15.1 Vercel-Native Micro-Frontend Architecture

The Teddy Platform adopts a progressive micro-frontend strategy built on Vercel's infrastructure, enabling independent development and deployment while maintaining unified user experience.

```mermaid
graph TB
    subgraph "Vercel Micro-Frontend Architecture"
        subgraph "Shell Application (Main Domain)"
            Shell[Shell App<br/>teddy-platform.vercel.app]
            Router[Client-Side Router]
            SharedLib[Shared Component Library]
        end

        subgraph "Micro-Frontends (Subdomains)"
            PropertyMFE[Property Discovery<br/>properties.teddy-platform.vercel.app]
            LeaseMFE[Lease Management<br/>leases.teddy-platform.vercel.app]
            Section180MFE[Section 180<br/>section180.teddy-platform.vercel.app]
        end

        subgraph "Shared Services"
            Auth[Auth Service<br/>Vercel Edge Functions]
            Analytics[Analytics<br/>Vercel Analytics]
            CDN[Global CDN<br/>Vercel Edge Network]
        end
    end

    Shell --> PropertyMFE
    Shell --> LeaseMFE
    Shell --> Section180MFE

    PropertyMFE --> Auth
    LeaseMFE --> Auth
    Section180MFE --> Auth

    PropertyMFE --> Analytics
    LeaseMFE --> Analytics
    Section180MFE --> Analytics

    CDN --> Shell
    CDN --> PropertyMFE
    CDN --> LeaseMFE
    CDN --> Section180MFE
```

### 15.2 Phased Micro-Frontend Adoption

#### Phase 1: Monolith Foundation (Months 1-3)

- **Single Next.js Application**: Deploy unified app to Vercel
- **Modular Architecture**: Organize code by domain boundaries
- **Shared Component Library**: Extract reusable UI components
- **Feature Flags**: Implement gradual rollout capabilities

#### Phase 2: First Extraction - Section 180 (Months 4-5)

- **Extract Section 180**: Create separate Vercel project
- **Subdomain Deployment**: section180.teddy-platform.vercel.app
- **Independent Development**: Separate team ownership
- **Shared Authentication**: Unified Auth0 integration

#### Phase 3: Property Management Extraction (Months 6-7)

- **Extract Property Management**: Separate Vercel project
- **Subdomain Deployment**: properties.teddy-platform.vercel.app
- **Cross-MFE Communication**: Event-driven integration
- **Performance Optimization**: Independent scaling

#### Phase 4: Lease Management Extraction (Months 8-9)

- **Extract Lease Management**: Final domain separation
- **Subdomain Deployment**: leases.teddy-platform.vercel.app
- **Complete Independence**: Full team autonomy
- **Unified Shell**: Orchestration layer

### 15.3 Vercel-Specific Implementation Patterns

#### 15.3.1 Next.js API Routes as Backend

```typescript
// Property Discovery MFE - API Routes
// apps/property-discovery/src/app/api/properties/route.ts
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get('q');

  // Edge Function for fast geocoding
  const geocoded = await geocodeAddress(query);

  // Serverless function for complex search
  const properties = await searchProperties(geocoded);

  return Response.json(properties);
}

// Lease Management MFE - API Routes
// apps/lease-management/src/app/api/leases/route.ts
export async function POST(request: Request) {
  const leaseData = await request.json();

  // Create lease with property intelligence
  const lease = await createLease(leaseData);

  // Emit event to other MFEs
  await publishEvent('lease.created', lease);

  return Response.json(lease);
}
```

#### 15.3.2 Shared Component Library on Vercel

```typescript
// Shared component library deployed to npm
// packages/shared-ui/src/components/PropertyCard.tsx
export const PropertyCard: React.FC<PropertyCardProps> = ({ property }) => {
  return (
    <Card sx={{
      transition: 'transform 0.2s',
      '&:hover': { transform: 'translateY(-4px)' }
    }}>
      <CardMedia
        component="img"
        image={property.imageUrl}
        alt={property.name}
      />
      <CardContent>
        <Typography variant="h6">{property.name}</Typography>
        <Typography variant="body2">{property.location}</Typography>
      </CardContent>
    </Card>
  );
};

// Used across all MFEs
import { PropertyCard } from '@teddy/shared-ui';
```

#### 15.3.3 Cross-MFE Communication

```typescript
// Event-driven communication between MFEs
class MFEEventBus {
  private events = new EventTarget();

  // Publish events to other MFEs
  publish(eventType: string, data: any) {
    const event = new CustomEvent(eventType, { detail: data });
    this.events.dispatchEvent(event);

    // Also publish to Vercel Analytics for tracking
    analytics.track(eventType, data);
  }

  // Subscribe to events from other MFEs
  subscribe(eventType: string, handler: (data: any) => void) {
    this.events.addEventListener(eventType, (event: CustomEvent) => {
      handler(event.detail);
    });
  }
}

// Usage in Property Discovery MFE
const eventBus = new MFEEventBus();

// When property is claimed
eventBus.publish('property.claimed', {
  propertyId: property.id,
  userId: user.id,
  timestamp: new Date(),
});

// Usage in Lease Management MFE
eventBus.subscribe('property.claimed', (data) => {
  // Show lease creation opportunity
  showLeaseCreationModal(data.propertyId);
});
```

### 15.4 Vercel Deployment Strategy

#### 15.4.1 Independent Deployments

```yaml
# Property Discovery MFE - vercel.json
{
  'version': 2,
  'name': 'teddy-property-discovery',
  'alias': ['properties.teddy-platform.vercel.app'],
  'builds': [{ 'src': 'package.json', 'use': '@vercel/next' }],
  'routes':
    [
      { 'src': '/api/(.*)', 'dest': '/api/$1' },
      { 'src': '/(.*)', 'dest': '/$1' },
    ],
  'env':
    {
      'DATABASE_URL': '@database-url',
      'AUTH0_DOMAIN': '@auth0-domain',
      'MAPBOX_TOKEN': '@mapbox-token',
    },
}
```

#### 15.4.2 Shared Environment Variables

```typescript
// Shared environment configuration
const sharedConfig = {
  auth0: {
    domain: process.env.AUTH0_DOMAIN,
    clientId: process.env.AUTH0_CLIENT_ID,
    audience: process.env.AUTH0_AUDIENCE,
  },
  database: {
    url: process.env.DATABASE_URL,
  },
  external: {
    mapboxToken: process.env.MAPBOX_TOKEN,
    snowflakeUrl: process.env.SNOWFLAKE_URL,
  },
};

// Used across all MFEs
export default sharedConfig;
```

### 15.5 Performance Optimization

#### 15.5.1 Bundle Optimization

```typescript
// Next.js configuration for MFE optimization
// next.config.js
const nextConfig = {
  // Optimize for micro-frontend architecture
  experimental: {
    optimizePackageImports: ['@teddy/shared-ui', '@mui/material'],
  },

  // Code splitting by MFE boundaries
  webpack: (config) => {
    config.optimization.splitChunks = {
      chunks: 'all',
      cacheGroups: {
        shared: {
          name: 'shared',
          chunks: 'all',
          test: /[\\/]node_modules[\\/](@teddy|@mui)/,
          priority: 10,
        },
      },
    };
    return config;
  },

  // Vercel-specific optimizations
  images: {
    domains: ['vercel-blob.storage'],
    formats: ['image/webp', 'image/avif'],
  },
};
```

#### 15.5.2 Edge Caching Strategy

```typescript
// Edge caching for MFE resources
export const config = {
  runtime: 'edge',
};

export default async function handler(req: Request) {
  const response = await fetch(externalAPI);
  const data = await response.json();

  // Cache at edge for 1 hour
  return new Response(JSON.stringify(data), {
    headers: {
      'Cache-Control': 's-maxage=3600, stale-while-revalidate',
      'Content-Type': 'application/json',
    },
  });
}
```

### 15.6 Development Workflow

#### 15.6.1 Local Development

```bash
# Start all MFEs locally
npm run dev:all

# Start specific MFE
npm run dev:property-discovery
npm run dev:lease-management
npm run dev:section180

# Shared component development
npm run dev:shared-ui
```

#### 15.6.2 Preview Environments

```typescript
// Automatic preview deployments for each MFE
// .github/workflows/preview-deployments.yml
name: Preview Deployments
on:
  pull_request:
    paths:
      - 'apps/property-discovery/**'
      - 'apps/lease-management/**'
      - 'apps/section180/**'

jobs:
  deploy-previews:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - name: Deploy Property Discovery Preview
        if: contains(github.event.pull_request.changed_files, 'apps/property-discovery')
        run: |
          cd apps/property-discovery
          vercel --token ${{ secrets.VERCEL_TOKEN }}

      - name: Deploy Lease Management Preview
        if: contains(github.event.pull_request.changed_files, 'apps/lease-management')
        run: |
          cd apps/lease-management
          vercel --token ${{ secrets.VERCEL_TOKEN }}
```

### 15.7 Decision Triggers

#### When to Extract a Micro-Frontend

- **Team Size**: Domain team grows beyond 4-6 developers
- **Deployment Frequency**: Need for independent release cycles
- **Technology Divergence**: Different tech stack requirements
- **Business Criticality**: Independent scaling requirements
- **Domain Maturity**: Clear, stable domain boundaries

#### When to Maintain Monolith

- **Small Team**: Under 6 total frontend developers
- **Rapid Iteration**: Frequent cross-domain changes
- **Shared UI**: Heavy component reuse across domains
- **Simple Deployment**: Unified release preferred

### 15.8 Success Metrics

#### Technical KPIs

- **Deployment Frequency**: 5x increase per MFE
- **Build Time**: 60% reduction per MFE
- **Bundle Size**: 40% reduction per MFE
- **Cache Hit Rate**: 90%+ for shared resources

#### Business KPIs

- **Developer Velocity**: 40% increase after extraction
- **Feature Delivery**: 50% faster time-to-market
- **Team Autonomy**: Independent release cycles
- **User Experience**: No performance degradation

#### Cost Metrics

- **Infrastructure**: $140/month total (all MFEs)
- **Development**: 30% reduction in coordination overhead
- **Maintenance**: 50% reduction in deployment complexity

## 16. Implementation Roadmap

### 15.1 Development Timeline Overview (Property Discovery Focused)

The Teddy Platform backend development prioritizes Property Discovery as the first-touch experience, aligning with the Property Discovery PRD requirements and Texas pilot launch strategy.

```mermaid
gantt
    title Teddy Platform Backend Development Timeline (Property Discovery Focus)
    dateFormat  YYYY-MM-DD
    section Phase 1: Foundation
    Monorepo Setup             :2025-01-15, 7d
    Shared Packages            :2025-01-22, 7d
    Account Service            :2025-01-29, 14d
    Auth0 Adapter Service      :2025-01-29, 14d
    section Phase 2: Property Discovery (PRIORITY)
    Property Discovery Service :2025-02-12, 14d
    Geocoding Service          :2025-02-12, 14d
    Property Search Service    :2025-02-26, 14d
    Property Claiming Service  :2025-03-12, 14d
    section Phase 3: Supporting Services
    Document Service           :2025-03-26, 14d
    Analytics Service          :2025-04-09, 14d
    Notification Service       :2025-04-09, 14d
    BFF Service                :2025-04-23, 14d
    section Phase 4: Lease Management
    Lease Service              :2025-05-07, 14d
    Section 180 Service        :2025-05-21, 14d
    Workflow Service           :2025-06-04, 14d
```

### 15.2 Phase 1: Foundation Services (Weeks 1-4)

#### Week 1: Monorepo Setup

**Objectives**: Establish development infrastructure and shared architecture

**Deliverables**:

- Nx workspace configuration with monorepo structure
- Migration of existing Next.js frontend to `apps/web/`
- CI/CD pipeline setup with affected project detection
- Docker Compose local development environment with MapBox/Google Maps
- Infrastructure as Code foundation (Terraform modules)

**Key Activities**:

```bash
# Initialize Nx workspace
npx create-nx-workspace@latest teddy-platform --preset=ts

# Migrate existing frontend
nx g @nx/next:app web --directory=apps/web

# Setup shared infrastructure
mkdir -p packages/{shared-types,shared-redis,shared-auth,shared-events,shared-maps}
mkdir -p infrastructure/{terraform,kubernetes,docker}

# Add Property Discovery specific dependencies
npm install mapbox-gl @types/mapbox-gl react-map-gl
npm install @googlemaps/js-api-loader
npm install @tanstack/react-query idb
```

#### Week 2: Shared Packages Development (Property Discovery Focus)

**Objectives**: Create foundational shared libraries with property discovery emphasis

**Deliverables**:

- `shared-types`: Property, search, and geocoding interfaces
- `shared-redis`: Redis client with property caching patterns
- `shared-auth`: Auth0 integration with progressive disclosure
- `shared-events`: Property discovery event schemas
- `shared-maps`: MapBox and Google Maps integration utilities

**Key Components**:

```typescript
// shared-types package structure (Property Discovery focused)
packages/shared-types/src/
├── entities/
│   ├── property.ts        # Property, parcel, boundaries
│   ├── user.ts           # User with property relationships
│   ├── search.ts         # Search criteria and results
│   └── claim.ts          # Property claiming workflow
├── events/
│   ├── property-events.ts # Property discovery events
│   ├── search-events.ts   # Search and geocoding events
│   └── claim-events.ts    # Claiming workflow events
├── api/
│   ├── property-api.ts    # Property discovery API contracts
│   ├── search-api.ts      # Search API contracts
│   └── geocoding-api.ts   # Geocoding API contracts
└── common/
    ├── enums.ts          # Property types, claim status
    └── geo-utils.ts      # Geographic utilities

// shared-maps package structure
packages/shared-maps/src/
├── mapbox-client.ts      # MapBox integration
├── google-client.ts      # Google Maps integration
├── geocoding.ts          # Hybrid geocoding service
└── property-layers.ts    # Property boundary rendering
```

#### Week 3-4: Core Authentication Services (Progressive Disclosure)

**Objectives**: Implement user management with property discovery focus

**Account Service Deliverables**:

- User registration and profile management
- Property relationship tracking (saved, claimed, viewed)
- Progressive disclosure permission system
- PostgreSQL database schema and migrations
- Event publishing for user lifecycle

**Auth0 Adapter Service Deliverables**:

- JWT token validation and caching
- Progressive disclosure enforcement (anonymous → registered → verified)
- Property access control and data filtering
- Integration with shared Redis package
- Audit logging for property access events

**Database Schema (Property Discovery Focus)**:

```sql
-- Account Service Database
CREATE DATABASE account_service;

-- Core tables
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) UNIQUE NOT NULL,
    profile JSONB NOT NULL,
    roles TEXT[] NOT NULL DEFAULT '{}',
    property_access_level VARCHAR(20) DEFAULT 'anonymous', -- anonymous, registered, verified
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE user_property_relationships (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id),
    property_id UUID NOT NULL,
    relationship_type VARCHAR(20) NOT NULL, -- saved, claimed, verified_owner
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE property_access_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id),
    property_id UUID NOT NULL,
    access_type VARCHAR(50) NOT NULL, -- view, intelligence, comparison
    data_tier VARCHAR(20) NOT NULL, -- anonymous, registered, verified
    created_at TIMESTAMP DEFAULT NOW()
);
```

### 15.3 Phase 2: Property Discovery Services (Weeks 5-8) - PRIORITY

#### Week 5-6: Property Discovery & Geocoding Services

**Objectives**: Enable core property discovery functionality

**Property Discovery Service Deliverables**:

- Property search with Texas pilot counties focus
- Property profile pages with progressive disclosure tiers
- Snowflake integration for Regrid property data
- USDA API integration for agricultural intelligence
- Property boundary visualization and mapping
- Property comparison and analytics features
- Integration with claiming workflow

**Geocoding Service Deliverables**:

- Hybrid geocoding (MapBox primary, Google fallback)
- Rural address handling (RR, FM roads, coordinates, parcel ID)
- PLSS grid system support (Section/Township/Range)
- Geocoding result caching and optimization
- Location-based property discovery

**API Endpoints**:

```typescript
// Property Discovery Service APIs
GET    /api/v1/properties/search          # Property search with filters
GET    /api/v1/properties/{id}            # Property profile with disclosure tiers
GET    /api/v1/properties/{id}/intelligence # Agricultural data (soil, crops, etc.)
GET    /api/v1/properties/{id}/boundaries  # GeoJSON boundaries from Regrid
GET    /api/v1/properties/compare          # Property comparison
POST   /api/v1/properties/{id}/save        # Save property for user
GET    /api/v1/properties/recommendations  # Personalized recommendations

// Geocoding Service APIs
POST   /api/v1/geocoding/address           # Address to coordinates
POST   /api/v1/geocoding/coordinates       # Coordinates to address
POST   /api/v1/geocoding/parcel            # Parcel ID lookup
POST   /api/v1/geocoding/plss              # Section/Township/Range
GET    /api/v1/geocoding/suggestions       # Address autocomplete
```

**Data Integration**:

````typescript
// Snowflake integration for Regrid data
class PropertyDiscoveryService {
  async getPropertyBoundaries(propertyId: string): Promise<GeoJSON> {
    const query = `
      SELECT boundary_geojson, acre

### 15.4 Phase 3: Advanced Services (Weeks 9-12)

#### Week 9-10: Search & Analytics Services
**Objectives**: Enable advanced search and data insights

**Search Service Deliverables**:
- OpenSearch cluster integration
- Property and lease indexing pipeline
- Advanced search with filters and facets
- Geospatial search capabilities
- Search analytics and optimization

**Analytics Service Deliverables**:
- Real-time event processing from Kafka
- Snowflake integration for data warehousing
- Dashboard data aggregation
- Business metrics calculation
- Report generation for landowners

#### Week 11-12: Workflow & BFF Services
**Objectives**: Complete platform with orchestration and optimization

**Workflow Service Deliverables**:
- Multi-step process orchestration
- Saga pattern implementation for distributed transactions
- Process visibility and monitoring
- Compensation logic for failed workflows
- Integration with all business services

**BFF Service Deliverables**:
- Frontend-optimized API aggregation
- Data transformation for UI needs
- Caching strategies for performance
- Request batching and optimization
- Mobile-specific endpoints

### 15.5 Development Coordination Strategy

#### Parallel Development Approach
```mermaid
graph TB
    subgraph "Frontend Team"
        FE1[Phase 2: Navigation/Layout]
        FE2[Phase 3: Forms/Data Display]
        FE3[Phase 4: Integration Testing]
    end

    subgraph "Backend Team"
        BE1[Phase 1: Foundation Services]
        BE2[Phase 2: Core Services]
        BE3[Phase 3: Advanced Services]
    end

    subgraph "Integration Points"
        INT1[Auth Integration]
        INT2[Property Management]
        INT3[Lease Workflow]
    end

    FE1 --> BE1
    BE1 --> INT1
    FE2 --> BE2
    BE2 --> INT2
    FE3 --> BE3
    BE3 --> INT3
````

#### Team Coordination

- **Daily Standups**: Cross-team updates on integration points
- **Weekly Architecture Reviews**: Ensure API contracts align with frontend needs
- **Sprint Planning**: Coordinate feature delivery across teams
- **Integration Testing**: Continuous testing of frontend-backend integration

### 15.6 Risk Mitigation & Contingency Planning

#### Technical Risks

| Risk                    | Probability | Impact | Mitigation                                            |
| ----------------------- | ----------- | ------ | ----------------------------------------------------- |
| Monorepo Complexity     | Medium      | High   | Start with simple structure, add complexity gradually |
| Service Dependencies    | High        | Medium | Design for graceful degradation, circuit breakers     |
| Data Migration Issues   | Medium      | High   | Extensive testing, rollback procedures                |
| Performance Bottlenecks | Medium      | Medium | Load testing from day one, monitoring                 |

#### Timeline Risks

- **Dependency Delays**: Shared packages must be completed before services
- **Integration Complexity**: Allow buffer time for cross-service integration
- **Testing Overhead**: Plan for comprehensive testing at each phase
- **Team Coordination**: Regular sync meetings to prevent blocking issues

### 15.7 Success Metrics & Milestones

#### Phase 1 Success Criteria

- [ ] Monorepo setup with CI/CD pipeline
- [ ] All shared packages functional and tested
- [ ] Account Service with user management
- [ ] Auth0 Adapter with token validation
- [ ] Local development environment working

#### Phase 2 Success Criteria

- [ ] Property Service with full CRUD operations
- [ ] Document Service with S3 integration
- [ ] Lease Service with basic workflow
- [ ] Section 180 Service with enrollment
- [ ] Event-driven communication working

#### Phase 3 Success Criteria

- [ ] Search Service with OpenSearch integration
- [ ] Analytics Service with Snowflake pipeline
- [ ] Workflow Service with saga patterns
- [ ] BFF Service with frontend optimization
- [ ] Complete platform integration testing

### 15.8 Post-Implementation Activities

#### Production Readiness

- Security audit and penetration testing
- Performance testing and optimization
- Disaster recovery testing
- Documentation completion
- Team training and knowledge transfer

#### Continuous Improvement

- Monitoring and alerting setup
- Performance optimization based on real usage
- Feature enhancement based on user feedback
- Technical debt reduction
- Scalability improvements

## 16. Cost Optimization

### 15.1 Cost Monitoring

```typescript
// Cost allocation tags
const resourceTags = {
  Environment: 'production',
  Service: 'property-service',
  CostCenter: 'platform',
  Owner: 'platform-team',
  AutoShutdown: 'false',
};
```

### 15.2 Optimization Strategies

| Resource      | Strategy                        | Estimated Savings |
| ------------- | ------------------------------- | ----------------- |
| EC2/EKS       | Spot instances for non-critical | 70%               |
| RDS           | Reserved instances              | 40%               |
| S3            | Lifecycle policies              | 30%               |
| Data Transfer | VPC endpoints                   | 20%               |
| Lambda        | ARM Graviton2                   | 20%               |

### 15.3 Auto-scaling Policies

```yaml
# Cost-aware scaling
scaling_policies:
  business_hours:
    schedule: '0 8 * * MON-FRI'
    min_capacity: 5
    max_capacity: 20

  off_hours:
    schedule: '0 18 * * MON-FRI'
    min_capacity: 2
    max_capacity: 5

  weekend:
    schedule: '0 0 * * SAT,SUN'
    min_capacity: 1
    max_capacity: 3
```

## Appendices

### A. Technology Decisions Record

| Decision                    | Options Considered                       | Choice                   | Rationale                                                     |
| --------------------------- | ---------------------------------------- | ------------------------ | ------------------------------------------------------------- |
| **Repository Strategy**     | Monorepo, Multi-repo, Hybrid             | **Monorepo with Nx**     | Unified development, shared code, coordinated deployments     |
| **Monorepo Tool**           | Nx, Lerna, Rush, Yarn Workspaces         | **Nx**                   | TypeScript/Node.js focus, affected detection, dev tools       |
| **Shared Package Strategy** | NPM packages, Git submodules, Copy-paste | **Nx Libraries**         | Type safety, refactoring support, unified versioning          |
| Container Orchestration     | EKS, ECS, Fargate                        | EKS                      | Kubernetes ecosystem, portability                             |
| Message Queue               | SQS, Kinesis, Kafka                      | Kafka (MSK)              | Event sourcing, no vendor lock-in                             |
| API Gateway                 | ALB, API Gateway, Kong                   | API Gateway              | AWS integration, built-in features                            |
| Search                      | OpenSearch, Elasticsearch                | OpenSearch               | AWS managed, cost-effective                                   |
| **Database Strategy**       | Shared DB, Service DBs, Hybrid           | **Service-specific DBs** | Data isolation, independent scaling, microservices principles |
| **Service Communication**   | REST only, gRPC, Event-driven            | **REST + Events**        | Start simple, evolve to event-driven for scalability          |
| **Development Environment** | Docker Compose, Kubernetes, Hybrid       | **Docker Compose**       | Local development simplicity, mirrors production              |

### B. Security Checklist

- [ ] All data encrypted at rest
- [ ] TLS 1.3 for all connections
- [ ] Secrets in AWS Secrets Manager
- [ ] IAM roles for service accounts
- [ ] Network isolation via VPC
- [ ] Regular security scans
- [ ] Penetration testing quarterly
- [ ] OWASP Top 10 compliance
- [ ] SOC 2 audit readiness

### C. Operational Runbook

1. **Service Health Checks**

   - CloudWatch dashboards
   - Service endpoints: `/health`, `/ready`
   - Database connection pools
   - External service status

2. **Common Issues**

   - High latency: Check cache hit rates
   - Database connections: Review pool settings
   - Memory leaks: Analyze heap dumps
   - Failed deployments: Check image tags

3. **Emergency Contacts**
   - On-call rotation: PagerDuty
   - Escalation: Platform team lead
   - AWS support: Enterprise plan
