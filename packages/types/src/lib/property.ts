// Property Discovery Types - Based on Property Discovery PRD

// GeoJSON Types
export interface GeoJSONGeometry {
  type: string;
  coordinates: number[] | number[][] | number[][][] | number[][][][];
}

export interface GeoJSONPolygon extends GeoJSONGeometry {
  type: 'Polygon';
  coordinates: number[][][];
}

export interface Property {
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
    boundary: GeoJSONPolygon;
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

export interface SoilType {
  type: string;
  percentage: number;
  quality: number;
  drainage: string;
  slope: number;
}

export interface CropYear {
  year: number;
  cropType: string;
  acres: number;
  yield?: number;
  revenue?: number;
}

export type VerificationStatus = 
  | 'pending'
  | 'documents_submitted'
  | 'under_review'
  | 'verified'
  | 'rejected';

export interface SearchResult {
  id: string;
  displayName: string;
  address: string;
  location: [number, number];
  accuracy: number;
  source: 'mapbox' | 'google' | 'snowflake';
  propertyId?: string;
  distance?: number;
}

export interface UserPropertyRelation {
  userId: string;
  propertyId: string;
  relationship: 'viewer' | 'claimed' | 'verified_owner';
  savedAt?: Date;
  claimedAt?: Date;
  verifiedAt?: Date;
  verificationMethod?: string;
  permissions: string[];
}

// Property Intelligence Types
export interface PropertyIntelligence {
  soilQuality: SoilQualityData;
  cropPotential: CropPotentialData;
  marketAnalysis: MarketAnalysisData;
  sustainabilityScore: SustainabilityData;
}

export interface SoilQualityData {
  overallRating: number; // 0-100
  composition: {
    sand: number;
    silt: number;
    clay: number;
  };
  nutrients: {
    nitrogen: number;
    phosphorus: number;
    potassium: number;
    ph: number;
  };
  organicMatter: number;
  drainage: 'poor' | 'fair' | 'good' | 'excellent';
}

export interface CropPotentialData {
  suitability: {
    corn: number;
    soybeans: number;
    wheat: number;
    cotton: number;
    pasture: number;
  };
  expectedYields: {
    [cropType: string]: number;
  };
  irrigationNeeds: 'none' | 'minimal' | 'moderate' | 'high';
}

export interface MarketAnalysisData {
  estimatedValue: {
    perAcre: number;
    total: number;
    confidence: number;
  };
  leaseRates: {
    cashRent: {
      low: number;
      average: number;
      high: number;
    };
    cropShare: {
      typical: number;
    };
  };
  comparables: PropertyComparable[];
}

export interface PropertyComparable {
  distance: number;
  acres: number;
  salePrice?: number;
  saleDate?: Date;
  leaseRate?: number;
  similarity: number;
}

export interface SustainabilityData {
  carbonSequestration: number;
  soilHealth: number;
  waterConservation: number;
  biodiversity: number;
  overallScore: number;
}

// Search and Discovery Types
export interface PropertySearchParams {
  query?: string;
  location?: {
    lat: number;
    lng: number;
    radius?: number;
  };
  filters?: {
    minAcres?: number;
    maxAcres?: number;
    landUse?: string[];
    priceRange?: {
      min: number;
      max: number;
    };
    soilQuality?: {
      min: number;
    };
    waterAccess?: boolean;
    irrigated?: boolean;
  };
  sort?: {
    field: 'acres' | 'price' | 'soilQuality' | 'distance';
    direction: 'asc' | 'desc';
  };
  pagination?: {
    page: number;
    limit: number;
  };
}

export interface PropertySearchResponse {
  properties: Property[];
  total: number;
  page: number;
  limit: number;
  hasMore: boolean;
  aggregations?: {
    averageAcres: number;
    averagePrice: number;
    landUseDistribution: Record<string, number>;
  };
}

// User and Claiming Types
export interface PropertyClaim {
  id: string;
  propertyId: string;
  userId: string;
  status: ClaimStatus;
  submittedAt: Date;
  documents: ClaimDocument[];
  verificationNotes?: string;
  reviewedAt?: Date;
  reviewedBy?: string;
}

export type ClaimStatus = 
  | 'initiated'
  | 'documents_uploaded'
  | 'under_review'
  | 'additional_info_needed'
  | 'approved'
  | 'rejected';

export interface ClaimDocument {
  id: string;
  type: 'deed' | 'tax_bill' | 'utility_bill' | 'insurance' | 'other';
  filename: string;
  uploadedAt: Date;
  verified: boolean;
}

// API Response Types
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: any;
  };
  meta?: {
    timestamp: Date;
    requestId: string;
    version: string;
  };
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  pagination: {
    page: number;
    limit: number;
    total: number;
    hasMore: boolean;
  };
}
