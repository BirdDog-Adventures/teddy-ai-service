# Product Requirements Document: Property Discovery
## Teddy Platform Component

## Document Information
- **Version**: 1.0
- **Date**: January 2025
- **Status**: Draft
- **Author**: BirdDog Product Team
- **Parent Document**: Teddy Platform PRD
- **Related Systems**: MapBox, Google Maps API, Snowflake, Regrid

## Table of Contents
1. [Executive Summary](#executive-summary)
2. [Component Overview](#component-overview)
3. [User Stories & Personas](#user-stories-personas)
4. [Functional Requirements](#functional-requirements)
5. [Search & Discovery](#search-discovery)
6. [Property Intelligence](#property-intelligence)
7. [Data Models](#data-models)
8. [User Experience](#user-experience)
9. [Business Rules](#business-rules)
10. [Integration Points](#integration-points)
11. [Performance Requirements](#performance-requirements)
12. [Security Requirements](#security-requirements)
13. [Success Metrics](#success-metrics)
14. [Implementation Considerations](#implementation-considerations)

## 1. Executive Summary

The Property Discovery component serves as the primary first-touch experience for the Teddy platform, enabling landowners to discover, explore, and claim their agricultural properties. This feature combines sophisticated mapping technology with agricultural intelligence to create a Zillow-like experience specifically tailored for rural landowners.

### Key Objectives
- Provide intuitive property search for rural addresses with <5 second response time
- Display comprehensive property intelligence using Regrid and USDA data
- Convert anonymous browsers to registered users through progressive disclosure
- Enable property claiming with multi-step verification
- Support Texas pilot with 5 counties initially, scalable nationwide

### Scope
This PRD covers:
- Property search functionality (address, coordinates, parcel ID)
- Interactive map interface with property boundaries
- Property profile pages with agricultural intelligence
- User registration and property claiming workflows
- Progressive data disclosure based on user status
- Mobile-first responsive design

## 2. Component Overview

### 2.1 Core Capabilities
1. **Multi-Modal Search**: Address autocomplete, coordinate entry, parcel ID lookup
2. **Interactive Mapping**: Property visualization with boundaries and satellite imagery
3. **Property Intelligence**: Soil data, crop history, valuation estimates
4. **Progressive Disclosure**: Tiered information based on user status
5. **Property Claiming**: Multi-step verification workflow
6. **Mobile Optimization**: Touch-friendly interface for field use

### 2.2 User Journey Stages
- **Discovery**: Anonymous users finding properties
- **Exploration**: Viewing basic property information
- **Registration**: Creating account for enhanced data
- **Claiming**: Verifying property ownership
- **Management**: Full access to property tools

### 2.3 Value Proposition
- **For Landowners**: Discover property potential and monetization opportunities
- **For BirdDog**: Convert anonymous traffic to registered users
- **For Partners**: Qualified leads for agricultural services

## 3. User Stories & Personas

### 3.1 Landowner Stories

**Epic: Property Discovery**
- As a landowner, I want to search for my property by address so I can view its information
- As a landowner, I want to see my property boundaries on a map so I can verify accuracy
- As a landowner, I want to view agricultural data about my land so I can understand its potential
- As a landowner, I want to claim my property so I can access management tools

**Epic: Information Access**
- As an anonymous user, I want to see basic property information so I can evaluate the platform
- As a registered user, I want to access detailed soil and crop data so I can make informed decisions
- As a verified owner, I want full property analytics so I can optimize my land use

**Epic: Mobile Experience**
- As a landowner in the field, I want to search by my current location so I can find nearby properties
- As a mobile user, I want to cache property data so I can view it offline
- As a mobile user, I want large touch targets so I can easily interact while on my property

### 3.2 System Integration Stories
- As a system, I need to query Snowflake for Regrid property data
- As a system, I need to geocode addresses using MapBox with Google fallback
- As a system, I need to enrich property data with USDA APIs

## 4. Functional Requirements

### 4.1 Search Functionality

#### 4.1.1 Address Search
**Priority**: P0 (Critical)

**Functional Requirements**:
- Primary search using MapBox Geocoding API
- Fallback to Google Places API for enhanced accuracy
- Support for rural route addresses and P.O. boxes
- Auto-complete suggestions with 300ms debounce
- Bias results toward pilot counties (Texas initially)

**Acceptance Criteria**:
- Search returns results in <2 seconds
- Minimum 3 characters to trigger autocomplete
- Display up to 5 suggestions
- Handle rural address formats (RR, FM roads, etc.)
- Clear indication when no results found

#### 4.1.2 Alternative Search Methods
**Priority**: P0 (Critical)

**Functional Requirements**:
- **Coordinate Search**: Accept latitude/longitude pairs
- **Parcel ID Search**: Direct lookup by county parcel number
- **Section/Township/Range**: Support PLSS grid system
- **Current Location**: GPS-based property detection

**Input Validation**:
```typescript
// Coordinate format: decimal degrees
const isValidCoordinate = (lat: number, lng: number) => {
  return lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180;
};

// Parcel ID format: varies by county
const isValidParcelId = (id: string, county: string) => {
  return countyParcelPatterns[county].test(id);
};
```

### 4.2 Map Interface

#### 4.2.1 Base Map Display
**Priority**: P0 (Critical)

**Functional Requirements**:
- MapBox base map with satellite imagery layer
- Default zoom to show Texas pilot counties
- Smooth pan and zoom controls
- Layer toggle for satellite/street view
- Property boundary overlay from Regrid data

**Map Controls**:
- Zoom in/out buttons
- Full-screen toggle
- Layer selector
- Current location button
- Measurement tools

#### 4.2.2 Property Visualization
**Priority**: P0 (Critical)

**Functional Requirements**:
- Display property boundaries as polygons
- Color coding by property status:
  - Green: Available/unclaimed
  - Orange: Claimed/verified
  - Gray: Unavailable data
- Hover effects showing basic info
- Click to select and view details

**Boundary Styling**:
```typescript
const propertyStyles = {
  unclaimed: {
    fillColor: '#4CAF50',
    fillOpacity: 0.3,
    strokeColor: '#2E7D32',
    strokeWeight: 2
  },
  claimed: {
    fillColor: '#FF6B35',
    fillOpacity: 0.3,
    strokeColor: '#FF4B00',
    strokeWeight: 2
  }
};
```

### 4.3 Property Intelligence Display

#### 4.3.1 Progressive Information Tiers
**Priority**: P0 (Critical)

**Anonymous Users See**:
- Property boundaries
- Total acreage
- County and state
- General land use type

**Registered Users See (Additional)**:
- Soil quality indicators
- Historical crop data (last 5 years)
- Ownership information
- Assessed value
- Nearby property comparisons

**Verified Owners See (Full Access)**:
- Detailed soil composition
- 10-year crop history
- Water rights information
- Tax optimization opportunities
- Revenue potential analysis
- Environmental assessments

#### 4.3.2 Data Visualization
**Priority**: P1 (High)

**Functional Requirements**:
- Soil quality heat map overlay
- Crop rotation timeline
- Acreage breakdown by use type
- Elevation profile
- Water feature mapping

**Chart Components**:
- Bar charts for soil composition
- Timeline for crop history
- Pie chart for land use distribution
- Line graph for elevation changes

### 4.4 Property Profile Pages

#### 4.4.1 Page Structure
**Priority**: P0 (Critical)

**Page Sections**:
1. **Hero Section**
   - Satellite image with boundary overlay
   - Property name/address
   - Quick stats (acreage, value, status)
   - Primary CTA (Claim/View Details)

2. **Overview Tab**
   - Key metrics cards
   - Location details
   - Land use summary
   - Quick actions

3. **Agricultural Intelligence Tab**
   - Soil analysis
   - Crop history
   - Productivity ratings
   - Climate data

4. **Ownership Tab** (Registered users only)
   - Current owner info
   - Tax assessment
   - Deed history
   - Legal description

5. **Monetization Tab** (Verified owners only)
   - Lease potential
   - Section 180 eligibility
   - Revenue projections

#### 4.4.2 Mobile Optimization
**Priority**: P0 (Critical)

**Requirements**:
- Single column layout on mobile
- Collapsible sections
- Swipeable image gallery
- Bottom sheet for actions
- Minimum 48px touch targets

### 4.5 User Registration Flow

#### 4.5.1 Registration Triggers
**Priority**: P0 (Critical)

**Trigger Points**:
- After viewing 2 properties
- Attempting to access gated content
- Clicking "Save Property" 
- Selecting "Claim Property"

**Registration Form**:
- Email address only (initial)
- Password creation
- Optional: Phone number
- Terms acceptance
- Email verification

#### 4.5.2 Progressive Profiling
**Priority**: P1 (High)

**Data Collection Stages**:
1. **Initial**: Email only
2. **Post-Registration**: Name, phone
3. **First Property Save**: Location preferences
4. **Claim Initiation**: Full profile

### 4.6 Property Claiming Workflow

#### 4.6.1 Claim Initiation
**Priority**: P0 (Critical)

**Requirements**:
- "Claim This Property" button for registered users
- Modal explaining claiming process
- Eligibility pre-check
- Multi-step wizard interface

**Pre-Claim Validation**:
- User email verified
- Property not already claimed
- Property data available
- User agrees to verification process

#### 4.6.2 Verification Steps
**Priority**: P0 (Critical)

**Step 1: Identity Confirmation**
- Full legal name
- Phone number verification
- Mailing address

**Step 2: Ownership Verification**
- Name match with property records
- Document upload options:
  - Property tax bill
  - Deed copy
  - Utility bill
  - Insurance documents

**Step 3: Final Verification**
- Review submitted information
- Consent to verification
- Submit for processing

**Step 4: Confirmation**
- Success message
- Next steps guidance
- Access to owner features

## 5. Search & Discovery

### 5.1 Search Architecture

```typescript
// Search service interface
interface PropertySearchService {
  searchByAddress(query: string): Promise<SearchResult[]>;
  searchByCoordinates(lat: number, lng: number): Promise<Property>;
  searchByParcelId(id: string, county: string): Promise<Property>;
  searchByPLSS(section: string, township: string, range: string): Promise<Property[]>;
  getNearbyProperties(center: [number, number], radius: number): Promise<Property[]>;
}
```

### 5.2 Geocoding Strategy

**Primary: MapBox Geocoding**
- 100,000 free requests/month
- Focus on US addresses
- Bounding box for pilot counties
- Cache results for 24 hours

**Fallback: Google Places API**
- Enhanced rural address handling
- Session-based billing
- Used when MapBox confidence < 0.8
- Maximum 10,000 requests/month

### 5.3 Search Result Ranking

1. Exact address matches
2. Parcel ID matches
3. Coordinate proximity (< 100m)
4. Partial address matches
5. County + owner name matches

## 6. Property Intelligence

### 6.1 Data Sources

**Snowflake (Primary)**:
- Regrid parcel boundaries
- Ownership information
- Tax assessment data
- Legal descriptions

**USDA APIs (Free)**:
- Soil Data Access API
- Cropland Data Layer
- Climate data
- Conservation programs

**Calculated Metrics**:
- Productivity scores
- Revenue potential
- Sustainability ratings
- Market comparables

### 6.2 Data Enrichment Pipeline

```typescript
// Property enrichment flow
async function enrichPropertyData(property: BaseProperty): Promise<EnrichedProperty> {
  const enrichmentTasks = [
    fetchSoilData(property.boundary),
    fetchCropHistory(property.centroid),
    fetchClimateData(property.location),
    calculateProductivityScore(property),
    estimateRevenueRange(property)
  ];
  
  const results = await Promise.allSettled(enrichmentTasks);
  return mergeEnrichmentData(property, results);
}
```

## 7. Data Models

### 7.1 Property Entity

```typescript
interface Property {
  // Core identifiers
  id: string;
  parcelId: string;
  alternateIds: {
    county?: string;
    state?: string;
    plss?: string;
  };
  
  // Location data
  location: {
    address?: string;
    county: string;
    state: string;
    centroid: [number, number];
    boundary: GeoJSON.Polygon;
    bbox: [number, number, number, number];
  };
  
  // Property characteristics
  characteristics: {
    totalAcres: number;
    landUse: {
      tillable: number;
      pasture: number;
      woodland: number;
      water: number;
      other: number;
    };
    improvements: string[];
    waterRights?: string;
  };
  
  // Agricultural data
  agricultural: {
    soilTypes: SoilType[];
    cropHistory: CropYear[];
    productivityRating: number;
    irrigationType?: string;
    conservationPrograms: string[];
  };
  
  // Ownership
  ownership: {
    currentOwner: string;
    ownerAddress?: string;
    purchaseDate?: Date;
    assessedValue: number;
    taxAmount: number;
    claimed: boolean;
    claimedBy?: string;
    verificationStatus?: VerificationStatus;
  };
  
  // Metadata
  metadata: {
    dataSource: string;
    lastUpdated: Date;
    accuracy: number;
    completeness: number;
  };
}
```

### 7.2 Search Result Entity

```typescript
interface SearchResult {
  id: string;
  displayName: string;
  address: string;
  location: [number, number];
  accuracy: number;
  source: 'mapbox' | 'google' | 'snowflake';
  propertyId?: string;
  distance?: number;
}
```

### 7.3 User Property Relationship

```typescript
interface UserPropertyRelation {
  userId: string;
  propertyId: string;
  relationship: 'viewer' | 'claimed' | 'verified_owner';
  savedAt?: Date;
  claimedAt?: Date;
  verifiedAt?: Date;
  verificationMethod?: string;
  permissions: string[];
}
```

## 8. User Experience

### 8.1 Design Principles
- **Simple First**: Start with map, add complexity progressively
- **Mobile-First**: Design for phone screens, enhance for desktop
- **Fast Feedback**: Instant search results and map updates
- **Clear CTAs**: Obvious next steps at each stage
- **Rural-Friendly**: Large text, simple navigation, offline support

### 8.2 BirdDog Brand Integration

**Typography**:
- Headlines: Obviously Wide Bold
- Subheads: Obviously Wide Semibold  
- Body: Inter Regular
- Captions: Inter Regular

**Color Usage**:
- Primary CTA: Hunter Orange (#FF4B00)
- Text: Midnight (#00003A)
- Success: Grass (#00C17E)
- Interactive: Water (#41D7EC)
- Backgrounds: Sand (#F3F3EF)

### 8.3 Key User Flows

#### Property Discovery Flow
```
Landing Page → Search Entry → Map Results → Property Selection → 
Profile View → Registration Prompt → Enhanced Data → Claim Option
```

#### Property Claiming Flow
```
Claim Button → Registration Check → Identity Form → 
Document Upload → Verification → Confirmation → Owner Dashboard
```

### 8.4 Responsive Breakpoints

| Breakpoint | Width | Layout Changes |
|------------|-------|----------------|
| Mobile | < 768px | Single column, bottom navigation |
| Tablet | 768-1024px | Two columns, side navigation |
| Desktop | > 1024px | Three columns, advanced filters |

## 9. Business Rules

### 9.1 Search Rules
- Minimum 3 characters for address search
- Maximum 5 search suggestions displayed
- Search history saved for registered users only
- Rate limiting: 60 searches per minute per IP

### 9.2 Property Display Rules
- Anonymous users see maximum 5 property details per session
- Registered users see unlimited properties
- Claimed properties show owner badge
- Properties update from Snowflake nightly

### 9.3 Claiming Rules
- One claim per property
- Users can claim multiple properties
- 48-hour verification review period
- Rejected claims can reapply after 30 days
- Verified owners cannot be unclaimed without support

### 9.4 Data Access Rules
- USDA data cached for 7 days
- Snowflake data refreshed nightly
- User data retained for 90 days after last login
- Verification documents deleted after approval

## 10. Integration Points

### 10.1 External Services

**MapBox**:
- Geocoding API for address search
- Vector tiles for base map
- Satellite imagery layer
- Usage tracking for billing

**Google Maps**:
- Places API for address fallback
- Satellite imagery enhancement
- Street View integration (future)
- Session-based pricing

**Snowflake**:
- Primary property data store
- Nightly ETL from Regrid
- Query optimization with clustering
- Row-level security for user data

**USDA APIs**:
- Soil Data Access
- Cropland Data Layer  
- NASS QuickStats
- Climate hubs data

### 10.2 Internal Systems

**Authentication Service**:
- User registration
- Email verification
- Session management
- Role-based access

**Document Service**:
- Verification document upload
- Secure storage in S3
- Virus scanning
- Access control

**Notification Service**:
- Email verification
- Claim status updates
- Welcome sequences
- Property alerts

**Analytics Service**:
- Search tracking
- Conversion funnel
- User behavior
- A/B test results

## 11. Performance Requirements

### 11.1 Response Times

| Operation | Target (P95) | Max Acceptable |
|-----------|--------------|----------------|
| Address Search | < 500ms | 1s |
| Map Initial Load | < 2s | 3s |
| Property Details | < 1s | 2s |
| Boundary Render | < 500ms | 1s |
| Data Enrichment | < 3s | 5s |

### 11.2 Scalability

- Support 10,000 concurrent map users
- Handle 1,000 searches/minute
- Store 10M property records (initial)
- Process 100 claims/hour
- Cache hit rate > 80%

### 11.3 Mobile Performance

- Initial page load < 3s on 3G
- Time to interactive < 5s
- Offline mode for viewed properties
- Progressive image loading
- Lazy load below-fold content

## 12. Security Requirements

### 12.1 Data Protection
- HTTPS only for all connections
- API authentication via JWT tokens
- Rate limiting per user and IP
- Input sanitization for searches
- SQL injection prevention

### 12.2 Privacy Compliance
- CCPA compliant for California users
- Email consent for marketing
- Data deletion requests honored
- Minimal PII collection
- Secure document handling

### 12.3 Verification Security
- Document encryption at rest
- Secure upload with virus scanning
- Access logs for all views
- Time-limited document URLs
- PII redaction in logs

## 13. Success Metrics

### 13.1 Engagement Metrics
- Average session duration: > 3 minutes
- Properties viewed per session: > 4
- Map interaction rate: > 60%
- Search success rate: > 80%
- Mobile usage: > 50%

### 13.2 Conversion Metrics
- Visitor to registration: > 15%
- Registration to first save: > 40%
- Saves to claim attempt: > 25%
- Claim completion rate: > 60%
- Verified owner activation: > 80%

### 13.3 Technical Metrics
- Page load time: < 2s (P95)
- Search latency: < 500ms (P95)
- Uptime: > 99.9%
- Error rate: < 0.1%
- Cache hit rate: > 80%

### 13.4 Business Metrics
- Cost per acquisition: < $50
- Monthly active properties: > 1,000
- Verified owners: > 100/month
- API costs: < $500/month
- Support tickets: < 5% of users

## 14. Implementation Considerations

### 14.1 Phase 1: MVP (Weeks 1-4)
- MapBox integration
- Basic property search
- Simple map display
- Property profile pages
- Anonymous browsing

### 14.2 Phase 2: User Engagement (Weeks 5-8)
- User registration
- Progressive disclosure
- Save properties feature
- Enhanced profile pages
- Mobile optimization

### 14.3 Phase 3: Property Intelligence (Weeks 9-12)
- USDA data integration
- Agricultural insights
- Claiming workflow
- Verification process
- Owner features

### 14.4 Phase 4: Optimization (Weeks 13-16)
- Performance tuning
- A/B testing
- Advanced search filters
- Offline support
- Analytics dashboard

### 14.5 Technical Considerations

**Frontend Architecture**:
- Next.js 15 with App Router
- Server Components for SEO
- Progressive enhancement
- Material-UI theming
- TypeScript strict mode

**Backend Services**:
- RESTful API design
- GraphQL for complex queries
- Redis caching layer
- Queue for enrichment
- Event tracking

**Infrastructure**:
- AWS/Vercel hosting
- CloudFront CDN
- Auto-scaling groups
- RDS for user data
- S3 for documents

**Development Practices**:
- Git flow branching
- Automated testing (>80%)
- CI/CD pipeline
- Feature flags
- Error monitoring

## Appendices

### A. Rural Address Formats
Examples of supported rural address patterns:
- RR 2 Box 145
- FM 1234 North
- County Road 456
- Highway 287 Mile Marker 23
- Section 15, Township 2N, Range 3E

### B. Texas Pilot Counties
Initial launch counties with Regrid data:
1. Harris County
2. Dallas County
3. Tarrant County
4. Travis County
5. Bexar County

### C. Competitive Analysis
- Zillow: Consumer-friendly but lacks agricultural focus
- LandWatch: Good rural coverage but dated UX
- AcreValue: Strong data but limited user features
- Lands of America: Listing focus, not discovery

### D. Future Enhancements
- Drone imagery integration
- 3D elevation models
- Historical imagery timeline
- Neighboring property alerts
- Investment analysis tools
- Carbon credit calculations