# System Architecture Document: Teddy Platform

## Document Information
- **Version**: 1.0
- **Date**: January 2025
- **Status**: Draft
- **Author**: BirdDog Architecture Team
- **Reviewers**: Engineering, Security, Operations

## Table of Contents
1. [Executive Summary](#executive-summary)
2. [Architecture Principles](#architecture-principles)
3. [System Overview](#system-overview)
4. [AWS Infrastructure Architecture](#aws-infrastructure-architecture)
5. [Service Architecture](#service-architecture)
6. [Data Architecture](#data-architecture)
7. [Security Architecture](#security-architecture)
8. [Integration Architecture](#integration-architecture)
9. [Deployment Architecture](#deployment-architecture)
10. [Monitoring & Observability](#monitoring-observability)
11. [Performance & Scalability](#performance-scalability)
12. [Disaster Recovery](#disaster-recovery)
13. [Development & Testing](#development-testing)
14. [Migration Strategy](#migration-strategy)
15. [Cost Optimization](#cost-optimization)

## 1. Executive Summary

The Teddy Platform architecture is designed as a cloud-native, microservices-based system built on AWS infrastructure. The architecture prioritizes rapid development through managed services while maintaining enterprise-grade reliability, security, and scalability.

### Key Architectural Decisions
- **Cloud Provider**: AWS (US East Region initially)
- **Container Orchestration**: Amazon EKS
- **Event Streaming**: Apache Kafka (Amazon MSK)
- **Service Communication**: REST APIs with AWS App Mesh
- **Data Strategy**: Service-specific databases with event-driven analytics
- **Security**: Zero-trust with AWS IAM and Auth0 integration

### Architecture Goals
1. **Developer Velocity**: Managed services and serverless where appropriate
2. **Scalability**: Horizontal scaling with auto-scaling policies
3. **Reliability**: 99.99% uptime with multi-AZ deployment
4. **Security**: Defense-in-depth with encryption everywhere
5. **Cost Efficiency**: Right-sized resources with auto-scaling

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

## 3. System Overview

### 3.1 High-Level Architecture

```mermaid
graph TB
    subgraph "Client Layer"
        WebApp[Web Application<br/>Next.js]
        MobileWeb[Mobile Web]
        PartnerAPI[Partner APIs]
    end

    subgraph "Edge Layer"
        CloudFront[AWS CloudFront<br/>CDN & Static Assets]
    end

    subgraph "API Layer"
        AWSAPIGW[AWS API Gateway<br/>Rate Limiting, WAF, DDoS Protection]
        ALB[Application Load Balancer]
    end

    subgraph "EKS Cluster"
        subgraph "Gateway Services"
            Auth0Adapter[Auth0 Adapter Service<br/>Token Validation & Permission Checks]
        end
        
        subgraph "Core Services"
            AccountSvc[Account<br/>Service]
            PropertySvc[Property<br/>Service]
            LeaseSvc[Lease<br/>Service]
            Section180Svc[Section 180<br/>Service]
        end
        
        subgraph "Supporting Services"
            SearchSvc[Search<br/>Service]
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
        Snowflake[(Snowflake<br/>Analytics)]
    end

    WebApp --> CloudFront
    MobileWeb --> CloudFront
    PartnerAPI --> AWSAPIGW
    
    CloudFront --> AWSAPIGW
    AWSAPIGW --> ALB
    ALB --> Auth0Adapter
    
    Auth0Adapter --> AccountSvc
    Auth0Adapter --> PropertySvc
    Auth0Adapter --> LeaseSvc
    Auth0Adapter --> Section180Svc
    
    AccountSvc --> RDS
    PropertySvc --> RDS
    LeaseSvc --> RDS
    Section180Svc --> RDS
    
    AccountSvc --> RedisClient
    PropertySvc --> RedisClient
    Auth0Adapter --> RedisClient
    
    RedisClient --> ElastiCache
    
    SearchSvc --> OpenSearch
    DocSvc --> S3
    
    AccountSvc --> MSK
    PropertySvc --> MSK
    LeaseSvc --> MSK
    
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

### 3.3 Service Inventory

| Service | Purpose | Technology | Database |
|---------|---------|------------|----------|
| Auth0 Adapter | Auth validation, permissions | Node.js/Express | Redis only |
| Account Service | User management, profiles | Node.js/Express | RDS PostgreSQL |
| Property Service | Property CRUD, management | Node.js/Express | RDS PostgreSQL |
| Lease Service | Lease lifecycle management | Node.js/Express | RDS PostgreSQL |
| Section 180 Service | Tax program workflow | Node.js/Express | RDS PostgreSQL |
| Document Service | File storage and management | Node.js/Express | S3 + RDS |
| Notification Service | Email, SMS, push notifications | Node.js/Express | RDS PostgreSQL |
| Search Service | Full-text search capabilities | Node.js/Express | OpenSearch |
| Analytics Service | Event processing, reporting | Node.js/Express | RDS + Snowflake |
| Workflow Service | Business process orchestration | Node.js/Express | RDS PostgreSQL |
| BFF Service | Backend for Frontend | Node.js/Express | Redis only |

## 4. AWS Infrastructure Architecture

### 4.1 AWS Account Structure

```mermaid
graph TB
    subgraph "AWS Organization"
        subgraph "Production Account"
            ProdNet[Network<br/>VPC, Subnets, Security Groups]
            ProdCompute[Compute<br/>EKS, Lambda]
            ProdStorage[Storage<br/>S3, EBS]
            ProdDB[Database<br/>RDS, ElastiCache]
            ProdAnalytics[Analytics<br/>MSK, Kinesis Firehose]
            ProdSec[Security<br/>IAM, KMS, Secrets Manager]
        end
        
        subgraph "Development Account"
            DevEnv[Isolated Environment<br/>Mirrors Production]
        end
        
        subgraph "Shared Services Account"
            CICD[CI/CD Pipeline<br/>CodePipeline, CodeBuild]
            ECR[Artifact Repository<br/>ECR]
            Monitor[Monitoring<br/>CloudWatch, X-Ray]
            Backup[Backup & DR]
        end
    end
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

| Security Group | Inbound Rules | Purpose |
|----------------|---------------|---------|
| ALB-SG | 443 from 0.0.0.0/0 | Public load balancer |
| EKS-SG | All from VPC | Kubernetes cluster |
| RDS-SG | 5432 from EKS-SG | Database access |
| Redis-SG | 6379 from EKS-SG | Cache access |
| MSK-SG | 9092 from EKS-SG | Kafka access |

### 4.4 AWS Service Selection

| Requirement | AWS Service | Rationale |
|-------------|-------------|-----------|
| Container Orchestration | EKS | Managed Kubernetes, broad ecosystem |
| API Gateway | API Gateway + WAF | Built-in rate limiting, security |
| Service Mesh | App Mesh | AWS-native, lower complexity |
| Load Balancing | ALB | Layer 7 routing, SSL termination |
| Databases | RDS PostgreSQL | Managed, automated backups |
| Caching | ElastiCache Redis | Managed, high availability |
| Search | OpenSearch | Managed Elasticsearch |
| Object Storage | S3 | Durability, lifecycle policies |
| Secrets | Secrets Manager | Rotation, encryption |
| Monitoring | CloudWatch | Native integration |
| Tracing | X-Ray | Distributed tracing |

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
  
API Endpoints:
  POST   /api/v1/accounts/register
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

#### 5.2.2 Property Service
```yaml
Service: Property Service
Responsibilities:
  - Property CRUD operations
  - Parcel management
  - Document association
  - Location services
  
API Endpoints:
  POST   /api/v1/properties
  GET    /api/v1/properties
  GET    /api/v1/properties/{id}
  PUT    /api/v1/properties/{id}
  DELETE /api/v1/properties/{id}
  POST   /api/v1/properties/{id}/parcels
  
Events Published:
  - property.created
  - property.updated
  - property.deleted
  - parcel.added
  
Dependencies:
  - Document Service
  - Search Service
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
        data: property
      }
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
    this.connectionPool = new Redis.Cluster([
      { host: process.env.ELASTICACHE_ENDPOINT_1, port: 6379 },
      { host: process.env.ELASTICACHE_ENDPOINT_2, port: 6379 },
      { host: process.env.ELASTICACHE_ENDPOINT_3, port: 6379 }
    ], {
      redisOptions: {
        password: process.env.REDIS_PASSWORD,
        tls: { servername: process.env.ELASTICACHE_ENDPOINT }
      }
    });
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
  async setServiceCache(service: string, key: string, value: any): Promise<void> {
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
  eventId: string;          // UUID
  eventType: string;        // e.g., "property.created"
  eventVersion: string;     // "1.0"
  timestamp: Date;          // Event time
  tenantId: string;         // Multi-tenancy support
  userId: string;           // Who triggered
  correlationId: string;    // Trace requests
  metadata: {
    source: string;         // Service name
    ipAddress?: string;     // Client IP
    userAgent?: string;     // Client info
  };
  data: object;            // Event-specific payload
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

| Data State | Method | Key Management |
|------------|--------|----------------|
| At Rest | AES-256 | AWS KMS |
| In Transit | TLS 1.3 | ACM Certificates |
| Secrets | Encrypted | Secrets Manager |
| Backups | Encrypted | S3 SSE-KMS |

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
    resetTimeout: 30000
  });

  async callExternalService(data: any): Promise<Response> {
    return this.circuitBreaker.fire(async () => {
      const response = await fetch(this.endpoint, {
        method: 'POST',
        body: JSON.stringify(data),
        timeout: 2000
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
          value: "production"
        - name: DB_SECRET_NAME
          value: "rds/property-service/credentials"
        resources:
          requests:
            memory: "256Mi"
            cpu: "250m"
          limits:
            memory: "512Mi"
            cpu: "500m"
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
    help: 'Total number of properties created'
  }),
  
  // Technical metrics
  httpRequestDuration: new Histogram({
    name: 'http_request_duration_seconds',
    help: 'HTTP request latency',
    labelNames: ['method', 'route', 'status_code']
  }),
  
  // Resource metrics
  databaseConnections: new Gauge({
    name: 'database_connections_active',
    help: 'Number of active database connections'
  })
};
```

### 10.3 Alerting Strategy

| Alert | Condition | Action |
|-------|-----------|--------|
| High Error Rate | 5xx errors > 1% for 5 min | Page on-call |
| Slow Response | p95 latency > 1s for 10 min | Email team |
| Low Disk Space | < 20% free space | Auto-scale storage |
| High CPU | > 80% for 15 min | Auto-scale pods |
| Database Connection Pool | > 90% utilized | Alert DBA |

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

| Metric | Target | Measurement |
|--------|--------|-------------|
| API Response Time | < 200ms p95 | CloudWatch metrics |
| Page Load Time | < 2s | Real User Monitoring |
| Throughput | 1000 req/s | Load testing |
| Concurrent Users | 10,000 | Application metrics |
| Database Queries | < 50ms p95 | RDS Performance Insights |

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
        averageValue: "100"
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

| Component | RPO | RTO | Strategy |
|-----------|-----|-----|----------|
| Database | 5 min | 15 min | Multi-AZ RDS with automated backups |
| Application | 0 min | 5 min | Multi-AZ EKS deployment |
| Object Storage | 0 min | 0 min | S3 cross-region replication |
| Cache | N/A | 5 min | Rebuild from database |
| Message Queue | 0 min | 5 min | Multi-AZ MSK deployment |

### 12.2 Backup Strategy

```yaml
# Automated backup configuration
backups:
  rds:
    automated_backups: true
    backup_window: "03:00-04:00"
    retention_period: 30
    copy_to_region: "us-west-2"
    
  s3:
    lifecycle_rules:
      - transition_to_ia: 30
      - transition_to_glacier: 90
      - expiration: 2555  # 7 years
    
  application_state:
    frequency: "daily"
    retention: 7
    method: "kubernetes_snapshots"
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
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"

  kafka:
    image: confluentinc/cp-kafka:latest
    depends_on:
      - zookeeper
    ports:
      - "9092:9092"
    environment:
      KAFKA_ZOOKEEPER_CONNECT: zookeeper:2181
      KAFKA_ADVERTISED_LISTENERS: PLAINTEXT://localhost:9092

  localstack:
    image: localstack/localstack
    ports:
      - "4566:4566"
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
    { duration: '5m', target: 100 },   // Ramp up
    { duration: '10m', target: 1000 }, // Stay at 1000 users
    { duration: '5m', target: 0 },     // Ramp down
  ],
  thresholds: {
    http_req_duration: ['p(95)<500'], // 95% of requests under 500ms
    http_req_failed: ['rate<0.01'],   // Error rate under 1%
  },
};

export default function () {
  const response = http.get('https://api.teddy.birddogit.com/api/v1/properties');
  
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

## 15. Cost Optimization

### 15.1 Cost Monitoring

```typescript
// Cost allocation tags
const resourceTags = {
  Environment: 'production',
  Service: 'property-service',
  CostCenter: 'platform',
  Owner: 'platform-team',
  AutoShutdown: 'false'
};
```

### 15.2 Optimization Strategies

| Resource | Strategy | Estimated Savings |
|----------|----------|-------------------|
| EC2/EKS | Spot instances for non-critical | 70% |
| RDS | Reserved instances | 40% |
| S3 | Lifecycle policies | 30% |
| Data Transfer | VPC endpoints | 20% |
| Lambda | ARM Graviton2 | 20% |

### 15.3 Auto-scaling Policies

```yaml
# Cost-aware scaling
scaling_policies:
  business_hours:
    schedule: "0 8 * * MON-FRI"
    min_capacity: 5
    max_capacity: 20
    
  off_hours:
    schedule: "0 18 * * MON-FRI"
    min_capacity: 2
    max_capacity: 5
    
  weekend:
    schedule: "0 0 * * SAT,SUN"
    min_capacity: 1
    max_capacity: 3
```

## Appendices

### A. Technology Decisions Record

| Decision | Options Considered | Choice | Rationale |
|----------|-------------------|--------|-----------|
| Container Orchestration | EKS, ECS, Fargate | EKS | Kubernetes ecosystem, portability |
| Message Queue | SQS, Kinesis, Kafka | Kafka (MSK) | Event sourcing, no vendor lock-in |
| API Gateway | ALB, API Gateway, Kong | API Gateway | AWS integration, built-in features |
| Search | OpenSearch, Elasticsearch | OpenSearch | AWS managed, cost-effective |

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