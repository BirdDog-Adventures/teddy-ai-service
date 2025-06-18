# Product Requirements Document: Ag Lease Management
## Teddy Platform Component

## Document Information
- **Version**: 1.0
- **Date**: January 2025
- **Status**: Draft
- **Author**: BirdDog Product Team
- **Parent Document**: Teddy Platform PRD
- **Related Systems**: Farmer Marketplace Platform

## Table of Contents
1. [Executive Summary](#executive-summary)
2. [Component Overview](#component-overview)
3. [User Stories & Personas](#user-stories-personas)
4. [Functional Requirements](#functional-requirements)
5. [Marketplace Integration](#marketplace-integration)
6. [Legal & Compliance](#legal-compliance)
7. [Data Models](#data-models)
8. [User Experience](#user-experience)
9. [Business Rules](#business-rules)
10. [Integration Points](#integration-points)
11. [Performance Requirements](#performance-requirements)
12. [Security Requirements](#security-requirements)
13. [Success Metrics](#success-metrics)
14. [Implementation Considerations](#implementation-considerations)

## 1. Executive Summary

The Ag Lease Management component enables landowners to create, publish, and manage agricultural leases through the Teddy platform. This system connects with BirdDog's Farmer Marketplace, facilitating connections between landowners and farmers seeking tillable or grazeable land.

### Key Objectives
- Enable landowners to list agricultural land for lease in <10 minutes
- Automate lease agreement generation and execution
- Provide transparent communication between landowners and farmers
- Track lease performance and payments
- Support multiple lease types and terms

### Scope
This PRD covers:
- Lease creation and configuration
- Marketplace publishing and visibility controls
- Application and inquiry management
- Lease negotiation and execution
- Ongoing lease management and monitoring
- Payment tracking and reporting

## 2. Component Overview

### 2.1 Core Capabilities
1. **Lease Configuration**: Define terms, pricing, and land use parameters
2. **Marketplace Publishing**: List leases on BirdDog's Farmer Marketplace
3. **Application Management**: Review and process farmer applications
4. **Agreement Execution**: Digital lease agreement creation and signing
5. **Lease Monitoring**: Track performance, compliance, and payments
6. **Communication Hub**: Facilitate landowner-farmer interactions

### 2.2 Lease Types Supported
- **Cash Rent**: Fixed payment per acre
- **Crop Share**: Percentage of crop revenue
- **Flexible/Hybrid**: Base rent plus bonus based on yields
- **Custom Agreements**: Livestock grazing, specialty crops
- **Short-term**: Seasonal or single-crop leases
- **Long-term**: Multi-year agreements with renewal options

### 2.3 Value Proposition
- **For Landowners**: Maximize land revenue with minimal effort
- **For Farmers**: Access quality farmland with transparent terms
- **For BirdDog**: Transaction fees and data insights

## 3. User Stories & Personas

### 3.1 Landowner Stories

**Epic: Lease Creation**
- As a landowner, I want to quickly create a lease listing so farmers can discover my available land
- As a landowner, I want to specify exactly which portions of my property are available for lease
- As a landowner, I want to set clear terms and expectations upfront to attract qualified farmers

**Epic: Farmer Evaluation**
- As a landowner, I want to review farmer applications and credentials
- As a landowner, I want to see a farmer's history and reviews from other landowners
- As a landowner, I want to communicate with interested farmers before committing

**Epic: Lease Management**
- As a landowner, I want to track all my active leases in one place
- As a landowner, I want to monitor lease compliance and performance
- As a landowner, I want to receive payments on schedule

### 3.2 System Integration Stories
- As a system, I need to publish lease listings to the Farmer Marketplace
- As a system, I need to synchronize application status between platforms
- As a system, I need to generate legally compliant lease agreements

## 4. Functional Requirements

### 4.1 Lease Creation Workflow

#### 4.1.1 Property Selection
**Priority**: P0 (Critical)

**Functional Requirements**:
- Select from existing properties in account
- Cannot create lease without property
- Support multiple leases per property
- Validate property ownership status

**User Flow**:
1. Navigate to Leases section
2. Click "Create New Lease"
3. Select property from dropdown/cards
4. System validates property status
5. Proceed to lease configuration

#### 4.1.2 Land Designation
**Priority**: P0 (Critical)

**Functional Requirements**:
- Interactive map for parcel selection
- Manual acreage input option
- Specify land characteristics:
  - Tillable acres
  - Irrigated vs. dryland
  - Soil type/quality
  - Current condition
  - Water rights (if applicable)
  - Access points
- Upload supporting documents (soil tests, yield history)

**Acceptance Criteria**:
- Minimum 1 acre for lease creation
- Total leased cannot exceed property acreage
- Clear visual indication of selected areas
- Auto-calculation of total lease acreage

#### 4.1.3 Lease Terms Configuration
**Priority**: P0 (Critical)

**Functional Requirements**:
- **Lease Duration**:
  - Start and end dates
  - Renewal options (automatic, mutual agreement, none)
  - Notice period for non-renewal
  
- **Pricing Structure**:
  - Cash rent: $/acre/year
  - Crop share: % of gross revenue
  - Flexible: Base + bonus formula
  - Payment schedule (monthly, quarterly, annual, harvest)
  
- **Permitted Uses**:
  - Crop types allowed/restricted
  - Livestock grazing parameters
  - Conservation requirements
  - Chemical use restrictions
  
- **Additional Terms**:
  - Insurance requirements
  - Maintenance responsibilities
  - Access restrictions
  - Hunting/recreation rights

**Validation Rules**:
- Start date must be future date
- End date must be after start date
- Minimum lease term: 3 months
- Maximum lease term: 10 years
- Renewal notice: 30-180 days

#### 4.1.4 Listing Details
**Priority**: P1 (High)

**Functional Requirements**:
- **Title**: Auto-generated with manual override
- **Description**: Rich text editor with templates
- **Highlights**: Key selling points (bullets)
- **Photos**: Property images (up to 20)
- **Documents**: Upload yield history, soil tests
- **Virtual Tour**: Optional video upload

**AI-Assisted Features**:
- Title suggestions based on property data
- Description templates by lease type
- SEO optimization recommendations
- Photo quality assessment

### 4.2 Marketplace Publishing

#### 4.2.1 Visibility Controls
**Priority**: P0 (Critical)

**Functional Requirements**:
- **Publishing Status**:
  - Draft (not visible)
  - Private (invite-only)
  - Public (searchable)
  - Paused (temporarily hidden)
  - Expired (lease filled/ended)

- **Targeting Options**:
  - Geographic radius limits
  - Farmer type preferences
  - Experience requirements
  - Financial qualifications

**Acceptance Criteria**:
- Changes reflect immediately on marketplace
- Proper indexing for search
- URL for direct sharing

#### 4.2.2 Listing Optimization
**Priority**: P1 (High)

**Functional Requirements**:
- Completeness score (0-100%)
- Suggestions for improvement
- A/B testing support for titles/descriptions
- View and inquiry analytics
- Competitive pricing insights

### 4.3 Application Management

#### 4.3.1 Farmer Applications
**Priority**: P0 (Critical)

**Functional Requirements**:
- **Application Queue**:
  - Sort by received date, qualification score
  - Filter by status, farmer rating
  - Bulk actions (reject multiple)
  
- **Application Details**:
  - Farmer profile summary
  - Proposed use details
  - Financial qualifications
  - References
  - Past lease history
  
- **Communication Tools**:
  - In-app messaging
  - Request additional information
  - Schedule phone/video calls
  - Document sharing

**Workflow States**:
1. New (unread)
2. Under Review
3. Additional Info Requested
4. Interview Scheduled
5. Approved
6. Rejected
7. Withdrawn

#### 4.3.2 Decision Making
**Priority**: P0 (Critical)

**Functional Requirements**:
- Side-by-side application comparison
- Scoring rubric (customizable)
- Reference check workflow
- Background check integration (future)
- Decision documentation

**Acceptance Criteria**:
- Clear audit trail of decisions
- Automated notifications to farmers
- Option to provide rejection feedback
- Waitlist functionality

### 4.4 Lease Agreement Execution

#### 4.4.1 Agreement Generation
**Priority**: P0 (Critical)

**Functional Requirements**:
- **Template Selection**:
  - BirdDog standard templates by state
  - Custom template upload
  - Clause library for modifications
  
- **Agreement Customization**:
  - Pre-filled from lease configuration
  - Additional terms and conditions
  - Addendum support
  - Legal review workflow (optional)

**Validation**:
- Required fields completion
- Legal compliance check
- Both party information complete

#### 4.4.2 Digital Execution
**Priority**: P0 (Critical)

**Functional Requirements**:
- E-signature integration
- Identity verification
- Witness requirements (if applicable)
- Document versioning
- Execution timeline tracking

**Workflow**:
1. Generate final agreement
2. Landowner review and sign
3. Send to farmer
4. Farmer review and sign
5. Countersignature if needed
6. Fully executed copy to both parties

### 4.5 Active Lease Management

#### 4.5.1 Lease Dashboard
**Priority**: P1 (High)

**Functional Requirements**:
- **Overview Metrics**:
  - Active leases count
  - Total leased acreage
  - Revenue YTD
  - Upcoming payments
  - Expiring leases (90-day lookahead)
  
- **Lease Cards**:
  - Farmer name and contact
  - Property and acreage
  - Payment status
  - Days until expiration
  - Quick actions

#### 4.5.2 Payment Tracking
**Priority**: P0 (Critical)

**Functional Requirements**:
- Payment schedule display
- Payment status (pending, received, overdue)
- Automatic payment reminders
- Payment receipt upload
- Payment history log
- Revenue reporting by lease/property

**Future Enhancement**:
- Integrated payment processing
- Automatic bank transfers
- Escrow services

#### 4.5.3 Compliance Monitoring
**Priority**: P2 (Medium)

**Functional Requirements**:
- Lease term compliance checklist
- Photo documentation uploads
- Inspection scheduling
- Issue reporting and resolution
- Communication log
- Annual/seasonal reviews

### 4.6 Lease Renewal

#### 4.6.1 Renewal Management
**Priority**: P1 (High)

**Functional Requirements**:
- Renewal reminder notifications
- Current lease performance summary
- Market rate analysis
- Renewal offer generation
- Negotiation workspace
- Seamless transition to new term

**Workflow**:
1. 90-day renewal reminder
2. Review lease performance
3. Generate renewal offer
4. Negotiate terms
5. Execute renewal or termination

## 5. Marketplace Integration

### 5.1 Data Synchronization
- Real-time lease publishing
- Application status updates
- Farmer profile data access
- Review and rating sync
- Availability calendar sync

### 5.2 Farmer Marketplace Features
- Advanced search and filtering
- Saved searches and alerts
- Lease comparison tools
- Application tracking
- Farmer profile management

### 5.3 Discovery Optimization
- SEO-friendly URLs
- Rich snippets for search
- Social sharing capabilities
- Featured listing options
- Promotional tools

## 6. Legal & Compliance

### 6.1 Regulatory Requirements
- State-specific lease laws
- Agricultural district compliance
- Water rights documentation
- Environmental regulations
- Tax reporting requirements

### 6.2 Agreement Standards
- State-approved templates
- Plain language requirements
- Required disclosures
- Dispute resolution clauses
- Termination procedures

### 6.3 Documentation Requirements
- Proof of ownership
- Insurance verification
- Tax ID validation
- Corporate entity verification
- Power of attorney (if applicable)

## 7. Data Models

### 7.1 Lease Entity
```typescript
interface Lease {
  id: string;
  property_id: string;
  landowner_id: string;
  farmer_id?: string;
  
  // Land Details
  land_designation: {
    parcels: Parcel[];
    total_acres: number;
    tillable_acres: number;
    irrigated_acres: number;
    coordinates: GeoJSON;
  };
  
  // Lease Terms
  terms: {
    type: 'cash' | 'share' | 'flexible' | 'custom';
    duration: {
      start_date: Date;
      end_date: Date;
      renewable: boolean;
      renewal_terms?: string;
    };
    pricing: PricingStructure;
    permitted_uses: string[];
    restrictions: string[];
  };
  
  // Listing Details
  listing: {
    title: string;
    description: string;
    highlights: string[];
    photos: Photo[];
    documents: Document[];
    visibility: 'draft' | 'private' | 'public' | 'paused';
  };
  
  // Status
  status: 'draft' | 'published' | 'application_review' | 
          'negotiation' | 'pending_execution' | 'active' | 
          'expired' | 'terminated';
  
  // Metadata
  created_at: Date;
  updated_at: Date;
  published_at?: Date;
  executed_at?: Date;
}
```

### 7.2 Application Entity
```typescript
interface LeaseApplication {
  id: string;
  lease_id: string;
  farmer_id: string;
  
  // Application Details
  proposed_use: string;
  experience_summary: string;
  financial_qualification: boolean;
  references: Reference[];
  
  // Status
  status: 'new' | 'under_review' | 'info_requested' | 
          'approved' | 'rejected' | 'withdrawn';
  
  // Communication
  messages: Message[];
  documents: Document[];
  
  // Metadata
  submitted_at: Date;
  reviewed_at?: Date;
  decided_at?: Date;
  decision_notes?: string;
}
```

## 8. User Experience

### 8.1 Design Principles
- **Guided Experience**: Step-by-step wizards with progress indicators
- **Smart Defaults**: Pre-filled values based on property data
- **Mobile Responsive**: Full functionality on all devices
- **Contextual Help**: Inline tooltips and help articles
- **Error Prevention**: Validation before submission

### 8.2 Key User Flows

#### Lease Creation Flow
1. **Property Selection** → 2. **Land Designation** → 3. **Terms Setup** → 4. **Listing Details** → 5. **Review & Publish**

#### Application Review Flow
1. **Application List** → 2. **Farmer Profile Review** → 3. **Communication** → 4. **Decision** → 5. **Agreement Generation**

### 8.3 UI Components
- Interactive maps for land selection
- Drag-and-drop photo uploads
- Auto-saving form progress
- Real-time pricing calculators
- Comparison tables
- Timeline visualizations

## 9. Business Rules

### 9.1 Lease Creation Rules
- One active lease per land parcel
- Minimum 30-day gap between leases
- Cannot modify terms after execution
- Price changes require farmer consent

### 9.2 Application Rules
- Farmers can apply once per lease
- 48-hour response time SLA
- Rejected farmers can't reapply
- Approved farmers have 7 days to sign

### 9.3 Payment Rules
- First payment due at signing
- Late payment grace period: 10 days
- Automatic late payment notifications
- Three missed payments = breach

## 10. Integration Points

### 10.1 Internal Systems
- **Property Service**: Land and ownership data
- **User Service**: Farmer profiles and verification
- **Document Service**: Agreement storage
- **Notification Service**: Email/SMS alerts
- **Analytics Service**: Marketplace metrics

### 10.2 External Services
- **E-signature**: DocuSign/HelloSign
- **Background Checks**: Future integration
- **Payment Processing**: Future integration
- **Mapping**: Google Maps/Mapbox
- **Weather Data**: For crop monitoring

## 11. Performance Requirements

### 11.1 Response Times
| Operation | Target (P95) |
|-----------|--------------|
| Lease Creation | <5s |
| Search Results | <1s |
| Application Load | <2s |
| Document Generation | <10s |
| Map Rendering | <3s |

### 11.2 Scalability
- Support 10,000 active leases
- Handle 1,000 concurrent users
- Process 100 applications/minute
- Generate 50 agreements/hour

## 12. Security Requirements

### 12.1 Data Protection
- Encrypt sensitive lease terms
- PII data isolation
- Document access controls
- Audit trail for all actions

### 12.2 Access Control
- Role-based permissions
- Property-level access
- Farmer data privacy
- API rate limiting

## 13. Success Metrics

### 13.1 Activation Metrics
- Time to first lease: <15 minutes
- Lease completion rate: >70%
- Publishing rate: >80%

### 13.2 Marketplace Metrics
- Average applications per lease: >5
- Application response time: <48 hours
- Lease fill rate: >60%
- Renewal rate: >70%

### 13.3 Business Metrics
- GMV through platform
- Average lease value
- Transaction fees collected
- User satisfaction: >4.5/5

## 14. Implementation Considerations

### 14.1 MVP Features (Phase 1)
- Basic lease creation
- Simple cash rent leases
- Manual application review
- Standard agreements
- Email notifications

### 14.2 Enhanced Features (Phase 2)
- Advanced lease types
- AI-powered pricing
- Farmer scoring
- Custom agreements
- In-app messaging

### 14.3 Future Enhancements (Phase 3)
- Payment processing
- Insurance integration
- Crop monitoring
- Yield tracking
- Carbon credit integration

### 14.4 Technical Considerations
- Start with single-region deployment
- Use event sourcing for audit trail
- Implement caching for search
- Design for offline capability
- Plan for mobile app API

## Appendices

### A. State-Specific Requirements
- Lease law variations by state
- Required disclosures
- Notarization requirements
- Tax implications

### B. Lease Template Examples
- Cash rent agreement
- Crop share agreement
- Grazing lease
- Custom farming agreement

### C. Competitive Analysis
- FarmlandFinder
- Tillable
- AcreTrader
- Local classified alternatives