import jwt from 'jsonwebtoken';
import { hasRequiredRoles, hasPermission, hasAccountAccess } from '../../src/services/authService';

// Mock the required modules
jest.mock('../../src/services/redisService', () => ({
  get: jest.fn(),
  setWithExpiry: jest.fn(),
  initialize: jest.fn(),
  closeRedisConnection: jest.fn()
}));

jest.mock('../../src/utils/logger', () => ({
  Logger: {
    info: jest.fn(),
    error: jest.fn(),
    warn: jest.fn(),
    debug: jest.fn()
  }
}));

jest.mock('jwks-rsa', () => ({
  __esModule: true,
  default: jest.fn().mockImplementation(() => ({
    getSigningKey: jest.fn().mockResolvedValue({
      getPublicKey: jest.fn().mockReturnValue('mock-public-key')
    })
  }))
}));

describe('Auth Service', () => {
  describe('hasRequiredRoles', () => {
    it('should return true if user has at least one required role', () => {
      const userRoles = ['user', 'landowner'];
      const requiredRoles = ['admin', 'landowner'];
      
      expect(hasRequiredRoles(userRoles, requiredRoles)).toBe(true);
    });
    
    it('should return false if user has none of the required roles', () => {
      const userRoles = ['user'];
      const requiredRoles = ['admin', 'landowner'];
      
      expect(hasRequiredRoles(userRoles, requiredRoles)).toBe(false);
    });
    
    it('should return false if user roles array is empty', () => {
      const userRoles: string[] = [];
      const requiredRoles = ['admin', 'landowner'];
      
      expect(hasRequiredRoles(userRoles, requiredRoles)).toBe(false);
    });
  });
  
  describe('hasPermission', () => {
    it('should return true if user has the required permission', () => {
      const userPermissions = ['profile:read', 'property:edit'];
      const requiredPermission = 'property:edit';
      
      expect(hasPermission(userPermissions, requiredPermission)).toBe(true);
    });
    
    it('should return false if user does not have the required permission', () => {
      const userPermissions = ['profile:read'];
      const requiredPermission = 'property:edit';
      
      expect(hasPermission(userPermissions, requiredPermission)).toBe(false);
    });
  });
  
  describe('hasAccountAccess', () => {
    it('should return true if user is admin', () => {
      const user = {
        'https://birddogit.com/roles': ['admin'],
        'https://birddogit.com/account_id': 'account-1'
      };
      
      expect(hasAccountAccess(user, 'account-2')).toBe(true);
    });
    
    it('should return true if landowner accessing own account', () => {
      const user = {
        'https://birddogit.com/roles': ['landowner'],
        'https://birddogit.com/account_id': 'account-1'
      };
      
      expect(hasAccountAccess(user, 'account-1')).toBe(true);
    });
    
    it('should return false if landowner accessing different account', () => {
      const user = {
        'https://birddogit.com/roles': ['landowner'],
        'https://birddogit.com/account_id': 'account-1'
      };
      
      expect(hasAccountAccess(user, 'account-2')).toBe(false);
    });
    
    it('should return true if manager has access to account', () => {
      const user = {
        'https://birddogit.com/roles': ['manager'],
        'https://birddogit.com/managed_accounts': ['account-1', 'account-2']
      };
      
      expect(hasAccountAccess(user, 'account-2')).toBe(true);
    });
    
    it('should return false if manager does not have access to account', () => {
      const user = {
        'https://birddogit.com/roles': ['manager'],
        'https://birddogit.com/managed_accounts': ['account-1']
      };
      
      expect(hasAccountAccess(user, 'account-2')).toBe(false);
    });
  });
});