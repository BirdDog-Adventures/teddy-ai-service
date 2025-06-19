import { Router } from 'express';
import { asyncHandler, createError } from '../middleware/error.middleware';
import { PropertyService } from '../services/property.service';
import { PropertySearchParams } from '@teddy/types';

const router = Router();
const propertyService = new PropertyService();

// GET /api/v1/properties - Search properties
router.get('/', asyncHandler(async (req, res) => {
  const searchParams: PropertySearchParams = {
    query: req.query.q as string,
    location: req.query.lat && req.query.lng ? {
      lat: parseFloat(req.query.lat as string),
      lng: parseFloat(req.query.lng as string),
      radius: req.query.radius ? parseFloat(req.query.radius as string) : undefined
    } : undefined,
    filters: {
      minAcres: req.query.minAcres ? parseFloat(req.query.minAcres as string) : undefined,
      maxAcres: req.query.maxAcres ? parseFloat(req.query.maxAcres as string) : undefined,
      landUse: req.query.landUse ? (req.query.landUse as string).split(',') : undefined,
      priceRange: req.query.minPrice || req.query.maxPrice ? {
        min: req.query.minPrice ? parseFloat(req.query.minPrice as string) : 0,
        max: req.query.maxPrice ? parseFloat(req.query.maxPrice as string) : Number.MAX_SAFE_INTEGER
      } : undefined,
      soilQuality: req.query.minSoilQuality ? {
        min: parseFloat(req.query.minSoilQuality as string)
      } : undefined,
      waterAccess: req.query.waterAccess === 'true',
      irrigated: req.query.irrigated === 'true'
    },
    sort: req.query.sortBy ? {
      field: req.query.sortBy as 'acres' | 'price' | 'soilQuality' | 'distance',
      direction: (req.query.sortDir as 'asc' | 'desc') || 'asc'
    } : undefined,
    pagination: {
      page: req.query.page ? parseInt(req.query.page as string) : 1,
      limit: req.query.limit ? parseInt(req.query.limit as string) : 20
    }
  };

  const result = await propertyService.searchProperties(searchParams);
  
  res.json({
    success: true,
    data: result.properties,
    pagination: {
      page: result.page,
      limit: result.limit,
      total: result.total,
      hasMore: result.hasMore
    },
    aggregations: result.aggregations,
    meta: {
      timestamp: new Date().toISOString(),
      requestId: req.headers['x-request-id'],
      version: '1.0.0'
    }
  });
}));

// GET /api/v1/properties/:id - Get property by ID
router.get('/:id', asyncHandler(async (req, res) => {
  const { id } = req.params;
  const includeIntelligence = req.query.includeIntelligence === 'true';
  
  if (!id) {
    throw createError('Property ID is required', 400, 'MISSING_PROPERTY_ID');
  }

  const property = await propertyService.getPropertyById(id, includeIntelligence);
  
  if (!property) {
    throw createError('Property not found', 404, 'PROPERTY_NOT_FOUND');
  }

  res.json({
    success: true,
    data: property,
    meta: {
      timestamp: new Date().toISOString(),
      requestId: req.headers['x-request-id'],
      version: '1.0.0'
    }
  });
}));

// GET /api/v1/properties/:id/intelligence - Get property intelligence
router.get('/:id/intelligence', asyncHandler(async (req, res) => {
  const { id } = req.params;
  
  if (!id) {
    throw createError('Property ID is required', 400, 'MISSING_PROPERTY_ID');
  }

  const intelligence = await propertyService.getPropertyIntelligence(id);
  
  if (!intelligence) {
    throw createError('Property intelligence not found', 404, 'INTELLIGENCE_NOT_FOUND');
  }

  res.json({
    success: true,
    data: intelligence,
    meta: {
      timestamp: new Date().toISOString(),
      requestId: req.headers['x-request-id'],
      version: '1.0.0'
    }
  });
}));

// GET /api/v1/properties/:id/comparables - Get property comparables
router.get('/:id/comparables', asyncHandler(async (req, res) => {
  const { id } = req.params;
  const radius = req.query.radius ? parseFloat(req.query.radius as string) : 5; // 5 mile default
  const limit = req.query.limit ? parseInt(req.query.limit as string) : 10;
  
  if (!id) {
    throw createError('Property ID is required', 400, 'MISSING_PROPERTY_ID');
  }

  const comparables = await propertyService.getPropertyComparables(id, radius, limit);

  res.json({
    success: true,
    data: comparables,
    meta: {
      timestamp: new Date().toISOString(),
      requestId: req.headers['x-request-id'],
      version: '1.0.0'
    }
  });
}));

// POST /api/v1/properties/:id/claim - Claim a property
router.post('/:id/claim', asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { userId, documents } = req.body;
  
  if (!id) {
    throw createError('Property ID is required', 400, 'MISSING_PROPERTY_ID');
  }
  
  if (!userId) {
    throw createError('User ID is required', 400, 'MISSING_USER_ID');
  }

  const claim = await propertyService.claimProperty(id, userId, documents);

  res.status(201).json({
    success: true,
    data: claim,
    meta: {
      timestamp: new Date().toISOString(),
      requestId: req.headers['x-request-id'],
      version: '1.0.0'
    }
  });
}));

// GET /api/v1/properties/:id/claims - Get property claims
router.get('/:id/claims', asyncHandler(async (req, res) => {
  const { id } = req.params;
  
  if (!id) {
    throw createError('Property ID is required', 400, 'MISSING_PROPERTY_ID');
  }

  const claims = await propertyService.getPropertyClaims(id);

  res.json({
    success: true,
    data: claims,
    meta: {
      timestamp: new Date().toISOString(),
      requestId: req.headers['x-request-id'],
      version: '1.0.0'
    }
  });
}));

// PUT /api/v1/properties/:id/claims/:claimId - Update claim status
router.put('/:id/claims/:claimId', asyncHandler(async (req, res) => {
  const { id, claimId } = req.params;
  const { status, verificationNotes } = req.body;
  
  if (!id || !claimId) {
    throw createError('Property ID and Claim ID are required', 400, 'MISSING_IDS');
  }

  const updatedClaim = await propertyService.updateClaimStatus(
    claimId, 
    status, 
    verificationNotes
  );

  res.json({
    success: true,
    data: updatedClaim,
    meta: {
      timestamp: new Date().toISOString(),
      requestId: req.headers['x-request-id'],
      version: '1.0.0'
    }
  });
}));

// GET /api/v1/properties/geocode - Geocode address
router.get('/geocode', asyncHandler(async (req, res) => {
  const { address } = req.query;
  
  if (!address) {
    throw createError('Address is required', 400, 'MISSING_ADDRESS');
  }

  const results = await propertyService.geocodeAddress(address as string);

  res.json({
    success: true,
    data: results,
    meta: {
      timestamp: new Date().toISOString(),
      requestId: req.headers['x-request-id'],
      version: '1.0.0'
    }
  });
}));

export { router as propertyRoutes };
