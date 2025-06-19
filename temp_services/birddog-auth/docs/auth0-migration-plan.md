# Auth0 Migration Plan: Keycloak to Auth0

This document outlines the strategy and implementation plan for migrating BirdDog's user authentication from Keycloak to Auth0, with specific focus on role management and security requirements.

## Current Role Structure

BirdDog's current role structure in Keycloak:

1. **Users** (equivalent to "hunters" in documentation): Default role for all users, granting access to the hunting/experience marketplace.
2. **Landowners**: Explicitly assigned to users who have signed up as land providers.
3. **Managers**: Users granted access by Landowners to manage properties associated with the Landowner's account.
4. **Admins**: BirdDog administrative users with system-wide permissions.

## Auth0 Role Architecture

### Role Design Principles

In Auth0, we'll implement the following role design:

1. **Base Role Approach**:
   - All users get a base `user` role automatically
   - Additional roles are additive and explicitly granted

2. **Hierarchical Permission Strategy**:
   - Each role inherits permissions from lower roles
   - Specialized permissions are only granted to specific roles

3. **Dynamic Assignment**:
   - Roles can be assigned/removed without requiring user re-authentication
   - Role changes should take effect on next token refresh

### Updated Role Structure

| Role | Description | Assignment | Inherits From |
|------|-------------|------------|--------------|
| `user` | Default role for all users (marketplace access) | Automatic on registration | None |
| `landowner` | Land providers | Explicit assignment | `user` |
| `manager` | Property managers for a specific landowner account | Explicit assignment + account association | `user` |
| `admin` | BirdDog administrative users | Explicit assignment | None |

### Role-Account Association Model

For the manager role, which needs association with specific landowner accounts:

```javascript
// Example app_metadata structure
{
  "roles": ["user", "manager"],
  "managed_accounts": ["account_id_1", "account_id_2"],
  "account_permissions": {
    "account_id_1": ["property:manage", "bookings:view"],
    "account_id_2": ["property:view", "bookings:manage"]
  }
}
```

## Migration Strategy

### 1. Data Extraction Phase

1. **User Inventory**:
   - Extract complete user data from PostgreSQL/Keycloak
   - Map key attributes:
     - Identity (email, phone)
     - Profile data (name, preferences)
     - Role assignments
     - Account associations
     - Credential hash format identification

2. **Role & Permission Mapping**:
   - Document all existing roles
   - Map permissions for each role
   - Document special cases (e.g., managers with custom permissions)

### 2. Auth0 Configuration

1. **Database Connection Setup**:
   ```
   Auth0 Dashboard > Authentication > Database > Create DB Connection > "BirdDog-Users"
   ```
   - Enable custom database
   - Set appropriate password policies
   - Configure brute force protection

2. **Role Configuration**:
   ```
   Auth0 Dashboard > User Management > Roles
   ```
   - Create all roles: `user`, `landowner`, `manager`, `admin`
   - Configure permissions for each role (see permission table)

3. **Permission Setup**:
   ```
   Auth0 Dashboard > Applications > APIs > [Your API] > Permissions
   ```
   - Define all granular permissions
   - Assign permissions to roles

4. **Rules for Custom Claims**:
   ```
   Auth0 Dashboard > Actions > Flows > Login
   ```
   - Create action for adding role-based claims
   - Include account associations for managers
   - Add any tenant-specific attributes

### 3. Migration Implementation

#### Progressive Migration Approach

1. **Custom DB Scripts**:
   
   **Login Script**:
   ```javascript
   function login(email, password, callback) {
     // 1. Check if user already exists in Auth0
     const getAuthZeroUser = function(callback) {
       const query = 'SELECT * FROM users WHERE email = $1';
       const params = [email];
       
       connection.query(query, params, function(err, results) {
         if (err) return callback(err);
         if (results && results.length > 0) return callback(null, results[0]);
         return callback(null, null);
       });
     };
     
     // 2. If not, validate against Keycloak
     const validateKeycloak = function(callback) {
       request.post({
         url: configuration.KEYCLOAK_TOKEN_URL,
         form: {
           client_id: configuration.KEYCLOAK_CLIENT_ID,
           username: email,
           password: password,
           grant_type: 'password'
         }
       }, function(err, response, body) {
         if (err) return callback(err);
         if (response.statusCode !== 200) return callback(new Error('Invalid credentials'));
         
         try {
           const tokenResponse = JSON.parse(body);
           return callback(null, tokenResponse);
         } catch (e) {
           return callback(new Error('Invalid response from Keycloak'));
         }
       });
     };
     
     // 3. Query PostgreSQL for complete user data
     const getPostgresData = function(keycloakData, callback) {
       // Extract the subject from Keycloak token
       const subject = keycloakData.sub;
       
       // Query PostgreSQL for user detail including roles and account associations
       request.get({
         url: configuration.USER_API_URL + '/users/' + subject,
         headers: {
           'Authorization': 'Bearer ' + keycloakData.access_token
         }
       }, function(err, response, body) {
         if (err) return callback(err);
         if (response.statusCode !== 200) return callback(new Error('User data not found'));
         
         try {
           const userData = JSON.parse(body);
           return callback(null, userData);
         } catch (e) {
           return callback(new Error('Invalid user data'));
         }
       });
     };
     
     // 4. Create user in Auth0 with complete data
     const createAuth0User = function(userData, callback) {
       // Map roles from Keycloak/PostgreSQL to Auth0
       const roles = ['user']; // Start with base role
       if (userData.roles.includes('Landowner')) roles.push('landowner');
       if (userData.roles.includes('Manager')) roles.push('manager');
       if (userData.roles.includes('Admin')) roles.push('admin');
       
       // Prepare user data for Auth0
       const auth0User = {
         email: email,
         password: password, // Will be hashed by Auth0
         email_verified: userData.email_verified || false,
         name: userData.name,
         user_metadata: {
           profile_completed: userData.profile_completed || false,
           preferences: userData.preferences || {}
         },
         app_metadata: {
           roles: roles,
           birddog_user_id: userData.id,
           keycloak_id: userData.keycloak_id,
           migrated_from_keycloak: true,
           migration_date: new Date().toISOString()
         }
       };
       
       // If user is a manager, add account associations
       if (roles.includes('manager')) {
         auth0User.app_metadata.managed_accounts = userData.managed_accounts || [];
         auth0User.app_metadata.account_permissions = userData.account_permissions || {};
       }
       
       return callback(null, auth0User);
     };
     
     // Execution flow
     getAuthZeroUser(function(err, user) {
       if (err) return callback(err);
       
       // User already migrated to Auth0
       if (user) return callback(null, user);
       
       // User needs migration from Keycloak
       validateKeycloak(function(err, keycloakData) {
         if (err) return callback(err);
         
         getPostgresData(keycloakData, function(err, userData) {
           if (err) return callback(err);
           
           createAuth0User(userData, function(err, auth0User) {
             if (err) return callback(err);
             
             return callback(null, auth0User);
           });
         });
       });
     });
   }
   ```

   **Get User Script**:
   ```javascript
   function getByEmail(email, callback) {
     // Similar logic to check both Auth0 and Keycloak/PostgreSQL
     // Return user data with roles and permissions mapped to Auth0 structure
   }
   ```

   **Create User Script**:
   ```javascript
   function create(user, callback) {
     // Ensure user has at least the 'user' role
     const roles = user.app_metadata && user.app_metadata.roles || ['user'];
     if (!roles.includes('user')) roles.push('user');
     
     // Set app_metadata with roles
     user.app_metadata = user.app_metadata || {};
     user.app_metadata.roles = roles;
     
     callback(null, user);
   }
   ```

2. **Bulk Migration Script**:
   - Create a script to pre-populate Auth0 with existing users
   - Include complete user profiles, roles, and metadata
   - Store original Keycloak IDs for reference

3. **Token Enrichment Action**:
   ```javascript
   exports.onExecutePostLogin = async (event, api) => {
     const namespace = 'https://birddogit.com';
     
     // Ensure there's an app_metadata object
     const metadata = event.user.app_metadata || {};
     
     // Get user roles with fallback to base role
     const roles = metadata.roles || ['user'];
     
     // Add roles claim to token
     api.accessToken.setCustomClaim(`${namespace}/roles`, roles);
     
     // Add BirdDog user ID if available
     if (metadata.birddog_user_id) {
       api.accessToken.setCustomClaim(
         `${namespace}/user_id`, 
         metadata.birddog_user_id
       );
     }
     
     // For manager role, add account associations
     if (roles.includes('manager') && metadata.managed_accounts) {
       api.accessToken.setCustomClaim(
         `${namespace}/managed_accounts`,
         metadata.managed_accounts
       );
       
       // Optionally include specific account permissions
       if (metadata.account_permissions) {
         api.accessToken.setCustomClaim(
           `${namespace}/account_permissions`,
           metadata.account_permissions
         );
       }
     }
     
     // Add tenant ID if multi-tenant
     if (metadata.tenant_id) {
       api.accessToken.setCustomClaim(
         `${namespace}/tenant_id`,
         metadata.tenant_id
       );
     }
   };
   ```

### 4. Security Measures

1. **MFA Enforcement**:
   ```javascript
   exports.onExecutePostLogin = async (event, api) => {
     const roles = event.user.app_metadata.roles || [];
     
     // Require MFA for high-privilege roles
     if (roles.includes('landowner') || roles.includes('manager') || roles.includes('admin')) {
       if (!event.authentication.methods.find(method => method.name === 'mfa')) {
         api.multifactor.enable('any');
       }
     }
   };
   ```

2. **IP Verification for Admins**:
   ```javascript
   exports.onExecutePostLogin = async (event, api) => {
     const roles = event.user.app_metadata.roles || [];
     
     // Check if admin login is from authorized IP
     if (roles.includes('admin')) {
       // Get allowed IP ranges from configuration
       const allowedIPs = ['203.0.113.0/24', '198.51.100.0/24'];
       const clientIP = event.request.ip;
       
       // Use a library like netmask to check IP ranges
       const inAllowedRange = checkIPInRanges(clientIP, allowedIPs);
       
       if (!inAllowedRange) {
         // Either deny login or force additional verification
         api.multifactor.enable('any');
         // Log suspicious access attempt
         api.accessToken.setCustomClaim('auth_level', 'restricted');
       }
     }
   };
   ```

3. **Suspicious Activity Detection**:
   ```javascript
   exports.onExecutePostLogin = async (event, api) => {
     // Check for location change
     const lastLoginGeo = event.user.last_login_geo || {};
     const currentGeo = event.request.geoip || {};
     
     // Calculate distance between login locations
     if (lastLoginGeo.latitude && currentGeo.latitude) {
       const distance = calculateDistance(
         lastLoginGeo.latitude, lastLoginGeo.longitude,
         currentGeo.latitude, currentGeo.longitude
       );
       
       // If significant geographic shift and high-privilege account
       if (distance > 500 && 
           event.user.app_metadata.roles.some(r => ['landowner', 'manager', 'admin'].includes(r))) {
         // Force additional verification
         api.multifactor.enable('any');
         // Add risk score to token
         api.accessToken.setCustomClaim('risk_score', 'high');
       }
     }
   };
   ```

## Permission Table

| Permission | User | Landowner | Manager | Admin |
|------------|------|-----------|---------|-------|
| profile:read | ✓ | ✓ | ✓ | ✓ |
| profile:edit | ✓ | ✓ | ✓ | ✓ |
| hunts:read | ✓ | ✓ | ✓ | ✓ |
| hunts:book | ✓ | ✓ | ✓ | ✓ |
| reviews:create | ✓ | ✓ | ✓ | ✓ |
| payment:manage | ✓ | ✓ | ✓ | ✓ |
| property:read | ✓ | ✓ | ✓ | ✓ |
| property:create | ✗ | ✓ | ✓* | ✓ |
| property:edit | ✗ | ✓ | ✓* | ✓ |
| property:delete | ✗ | ✓ | ✓* | ✓ |
| bookings:read | ✓ | ✓ | ✓ | ✓ |
| bookings:manage | ✗ | ✓ | ✓* | ✓ |
| analytics:view | ✗ | ✓ | ✓* | ✓ |
| users:read | ✗ | ✗ | ✗ | ✓ |
| users:manage | ✗ | ✗ | ✗ | ✓ |
| roles:assign | ✗ | ✗ | ✗ | ✓ |
| system:configure | ✗ | ✗ | ✗ | ✓ |

*Manager permissions apply only to associated landowner accounts

## Implementation Timeline

1. **Phase 1: Preparation (Weeks 1-2)**
   - Set up Auth0 tenants for dev/staging/production
   - Configure database connections
   - Define roles and permissions
   - Develop and test custom database scripts

2. **Phase 2: Pilot Migration (Weeks 3-4)**
   - Migrate a small set of test users
   - Validate complete user profiles
   - Verify role assignments
   - Test authentication flows

3. **Phase 3: Progressive Migration (Weeks 5-8)**
   - Enable migration scripts in production
   - Monitor migration metrics
   - Support dual-system operation (users can authenticate via either system)
   - Gradually migrate users as they authenticate

4. **Phase 4: Completion (Weeks 9-10)**
   - Bulk migrate remaining users
   - Validate entire user base
   - Decommission Keycloak
   - Monitor and optimize Auth0 performance

## Operational Considerations

### Monitoring During Migration

1. **Migration Metrics**:
   - Users successfully migrated
   - Migration failures
   - Authentication success/failure rates
   - Average migration time

2. **Alert Thresholds**:
   - >5% migration failure rate
   - >2% authentication failure increase
   - >500ms increase in auth latency

### Rollback Plan

1. **Trigger Conditions**:
   - Critical security issues
   - >10% authentication failure rate
   - Data loss or corruption

2. **Rollback Process**:
   - Revert to Keycloak authentication endpoints
   - Maintain Auth0 in read-only mode
   - Communicate status to users

## Recommendations for Auth0 Setup Changes

Based on the updated role structure, the following changes to the existing Auth0 setup are recommended:

1. **Update Role Definitions**:
   - Add `user` role as the base role
   - Add `manager` role with account association capability
   - Maintain existing `landowner` and `admin` roles

2. **Enhance Token Enrichment Rules**:
   - Include account associations for managers
   - Add proper role inheritance
   - Include risk assessment flags

3. **Strengthen Security**:
   - Implement conditional MFA for all privileged roles
   - Add IP-based restrictions for admin access
   - Configure brute force protection
   - Set up geo-velocity checks for suspicious logins

4. **Update Documentation**:
   - Revise permission tables to reflect complete role structure
   - Document account association model for managers
   - Include migration process for existing users

These adjustments will ensure a smooth transition from Keycloak to Auth0 while maintaining or enhancing the security posture of the authentication system.