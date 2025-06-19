import { Request, Response } from 'express';
import { authMiddleware, requireRoles } from '../../src/middleware/authMiddleware';
import { BirdDogError } from '../../src/utils/errors';

// Mock services
jest.mock('../../src/services/authService', () => ({
  verifyToken: jest.fn(),
  hasRequiredRoles: jest.fn()
}));

import { verifyToken, hasRequiredRoles } from '../../src/services/authService';

// Mock types
const mockVerifyToken = verifyToken as jest.Mock;
const mockHasRequiredRoles = hasRequiredRoles as jest.Mock;

describe('Auth Middleware', () => {
  let mockRequest: Partial<Request>;
  let mockResponse: Partial<Response>;
  let nextFunction: jest.Mock;

  beforeEach(() => {
    mockRequest = {
      path: '/api/test',
      headers: {},
      logger: {
        info: jest.fn(),
        error: jest.fn(),
        debug: jest.fn(),
        warn: jest.fn()
      }
    };
    mockResponse = {
      status: jest.fn(() => mockResponse as any),
      json: jest.fn()
    };
    nextFunction = jest.fn();
    
    // Reset mocks
    mockVerifyToken.mockReset();
    mockHasRequiredRoles.mockReset();
  });

  describe('authMiddleware', () => {
    it('should skip auth if not required for route', async () => {
      const routeConfig = {
        path: '/api/test',
        service: 'test-service',
        port: 80,
        authentication: {
          required: false
        }
      };

      await authMiddleware(routeConfig)(
        mockRequest as Request,
        mockResponse as Response,
        nextFunction
      );

      expect(nextFunction).toHaveBeenCalled();
      expect(mockVerifyToken).not.toHaveBeenCalled();
    });

    it('should handle missing token', async () => {
      const routeConfig = {
        path: '/api/test',
        service: 'test-service',
        port: 80,
        authentication: {
          required: true
        }
      };

      await authMiddleware(routeConfig)(
        mockRequest as Request,
        mockResponse as Response,
        nextFunction
      );

      expect(nextFunction).toHaveBeenCalledWith(expect.any(BirdDogError));
      expect(mockVerifyToken).not.toHaveBeenCalled();
    });

    it('should validate token and set user on request', async () => {
      const routeConfig = {
        path: '/api/test',
        service: 'test-service',
        port: 80,
        authentication: {
          required: true
        }
      };

      mockRequest.headers = {
        authorization: 'Bearer valid-token'
      };

      const mockUser = {
        'https://birddogit.com/user_id': 'user-1',
        'https://birddogit.com/roles': ['user']
      };

      mockVerifyToken.mockResolvedValue(mockUser);

      await authMiddleware(routeConfig)(
        mockRequest as Request,
        mockResponse as Response,
        nextFunction
      );

      expect(mockVerifyToken).toHaveBeenCalledWith('valid-token');
      expect(mockRequest.user).toEqual(mockUser);
      expect(nextFunction).toHaveBeenCalled();
    });

    it('should check scopes if required', async () => {
      const routeConfig = {
        path: '/api/test',
        service: 'test-service',
        port: 80,
        authentication: {
          required: true,
          scopes: ['events:write']
        }
      };

      mockRequest.headers = {
        authorization: 'Bearer valid-token'
      };

      const mockUser = {
        'https://birddogit.com/user_id': 'user-1',
        'https://birddogit.com/roles': ['user']
      };

      mockVerifyToken.mockResolvedValue(mockUser);
      
      // First call for requireRoles
      mockHasRequiredRoles.mockReturnValueOnce(true);

      await authMiddleware(routeConfig)(
        mockRequest as Request,
        mockResponse as Response,
        nextFunction
      );

      expect(mockRequest.user).toEqual(mockUser);
      expect(nextFunction).toHaveBeenCalled();
    });

    it('should handle token validation errors', async () => {
      const routeConfig = {
        path: '/api/test',
        service: 'test-service',
        port: 80,
        authentication: {
          required: true
        }
      };

      mockRequest.headers = {
        authorization: 'Bearer invalid-token'
      };

      mockVerifyToken.mockRejectedValue(new Error('Invalid token'));

      await authMiddleware(routeConfig)(
        mockRequest as Request,
        mockResponse as Response,
        nextFunction
      );

      expect(mockVerifyToken).toHaveBeenCalledWith('invalid-token');
      expect(nextFunction).toHaveBeenCalledWith(expect.any(BirdDogError));
    });
  });

  describe('requireRoles', () => {
    it('should call next if user has required role', () => {
      mockRequest.user = {
        'https://birddogit.com/roles': ['user', 'landowner']
      };

      mockHasRequiredRoles.mockReturnValue(true);

      requireRoles(['landowner'])(
        mockRequest as Request,
        mockResponse as Response,
        nextFunction
      );

      expect(nextFunction).toHaveBeenCalled();
    });

    it('should return error if user does not have required role', () => {
      mockRequest.user = {
        'https://birddogit.com/roles': ['user']
      };

      mockHasRequiredRoles.mockReturnValue(false);

      requireRoles(['admin'])(
        mockRequest as Request,
        mockResponse as Response,
        nextFunction
      );

      expect(nextFunction).toHaveBeenCalledWith(expect.any(BirdDogError));
    });

    it('should handle missing user', () => {
      mockRequest.user = undefined;

      requireRoles(['admin'])(
        mockRequest as Request,
        mockResponse as Response,
        nextFunction
      );

      expect(nextFunction).toHaveBeenCalledWith(expect.any(BirdDogError));
      expect(mockHasRequiredRoles).not.toHaveBeenCalled();
    });
  });
});