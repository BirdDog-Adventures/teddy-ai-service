# Auth0 Setup Guide for BirdDog Authentication

This guide provides step-by-step instructions for setting up and configuring Auth0 for the BirdDog authentication microservice.

## 1. Create Auth0 Tenant

### Development Tenant

1. Navigate to [Auth0 Dashboard](https://manage.auth0.com/)
2. Create a new tenant named `birddog-dev`
3. Select the region closest to your users (US or EU)

### Staging Tenant

1. Create a new tenant named `birddog-staging`
2. Use the same region as the development tenant

### Production Tenant

1. Create a new tenant named `birddog`
2. Use the same region as the development tenant

## 2. Configure API

Create an API for each tenant to represent the BirdDog backend services:

1. Go to **Applications > APIs** and click **Create API**
2. Set the following values:
   - **Name**: `BirdDog API`
   - **Identifier**: `https://auth-dev.birddogit.com` (for dev, adjust for staging/prod)
   - **Signing Algorithm**: `RS256`
3. Click **Create**
4. In the API settings, enable the following:
   - **Allow Offline Access** (to use refresh tokens)
   - **RBAC** (Role-Based Access Control)
   - **Add Permissions in the Access Token**

## 3. Configure Applications

BirdDog uses server-rendered multi-page applications rather than SPAs. Configure the Auth0 applications accordingly:

### 3.1 Regular Web Applications

1. Go to **Applications > Applications** and click **Create Application**
2. Select **Regular Web Application**
3. Name it `BirdDog Web Portal`
4. In the settings, configure:
   - **Allowed Callback URLs**: 
     ```
     http://localhost:3000/callback,
     https://app-dev.birddogit.com/callback,
     https://app-dev.birddogit.com/manage/callback,
     https://basecamp-dev.birddogit.com/callback
     ```
   - **Allowed Logout URLs**: 
     ```
     http://localhost:3000,
     https://app-dev.birddogit.com,
     https://app-dev.birddogit.com/manage,
     https://basecamp-dev.birddogit.com
     ```
   - **Allowed Web Origins**: 
     ```
     http://localhost:3000,
     https://app-dev.birddogit.com,
     https://basecamp-dev.birddogit.com
     ```
5. In **Advanced Settings > Grant Types**, ensure the following are enabled:
   - Authorization Code
   - Refresh Token
   - Client Credentials
6. Record your Client ID and Client Secret (you'll need these for your server-side implementation)
7. Save changes

### 3.2 Application URIs Explanation

The application URIs configured above correspond to BirdDog's different web portals:

| Portal | URL | Purpose |
|--------|-----|---------|
| Hunting Platform | https://app-dev.birddogit.com | Main customer-facing hunting marketplace |
| Landowner Portal | https://app-dev.birddogit.com/manage | Property management for landowners |
| Admin Portal | https://basecamp-dev.birddogit.com | Internal administrative interface |

### 3.3 BirdDog Technology Stack Implementation

BirdDog uses NextJS for frontend applications with Java and Node.js backend services:

#### NextJS Frontend Implementation

For NextJS server-side authentication:

1. Install the NextJS Auth0 package:
   ```bash
   npm install @auth0/nextjs-auth0
   ```

2. Create an Auth0 configuration in `.env.local`:
   ```
   AUTH0_SECRET='LONG_RANDOM_STRING'
   AUTH0_BASE_URL='https://app-dev.birddogit.com'
   AUTH0_ISSUER_BASE_URL='https://birddog-dev.us.auth0.com'
   AUTH0_CLIENT_ID='YOUR_CLIENT_ID'
   AUTH0_CLIENT_SECRET='YOUR_CLIENT_SECRET'
   AUTH0_SCOPE='openid profile email offline_access'
   AUTH0_AUDIENCE='https://auth-dev.birddogit.com'
   ```

3. Setup Auth0 provider in `pages/_app.js`:
   ```javascript
   // pages/_app.js
   import { UserProvider } from '@auth0/nextjs-auth0/client';
   
   export default function App({ Component, pageProps }) {
     return (
       <UserProvider>
         <Component {...pageProps} />
       </UserProvider>
     );
   }
   ```

4. Create authentication API routes in `pages/api/auth/[...auth0].js`:
   ```javascript
   // pages/api/auth/[...auth0].js
   import { handleAuth, handleLogin, handleCallback, handleLogout } from '@auth0/nextjs-auth0';
   
   export default handleAuth({
     login: handleLogin({
       authorizationParams: {
         audience: 'https://auth-dev.birddogit.com',
         scope: 'openid profile email offline_access'
       }
     }),
     callback: handleCallback(),
     logout: handleLogout()
   });
   ```

5. Create protected routes with `withPageAuthRequired`:
   ```javascript
   // pages/profile.js
   import { withPageAuthRequired, useUser } from '@auth0/nextjs-auth0/client';
   
   export default withPageAuthRequired(function Profile() {
     const { user, error, isLoading } = useUser();
   
     if (isLoading) return <div>Loading...</div>;
     if (error) return <div>{error.message}</div>;
   
     return (
       <div>
         <h1>Profile</h1>
         <pre>{JSON.stringify(user, null, 2)}</pre>
       </div>
     );
   });
   ```

#### Java Backend Integration

For Java Spring Boot backend services:

1. Add dependencies to `pom.xml`:
   ```xml
   <dependencies>
     <!-- Spring Security OAuth2 Resource Server -->
     <dependency>
       <groupId>org.springframework.boot</groupId>
       <artifactId>spring-boot-starter-oauth2-resource-server</artifactId>
     </dependency>
     <dependency>
       <groupId>org.springframework.security</groupId>
       <artifactId>spring-security-oauth2-jose</artifactId>
     </dependency>
   </dependencies>
   ```

2. Configure OAuth2 Resource Server in `application.properties`:
   ```properties
   spring.security.oauth2.resourceserver.jwt.issuer-uri=https://birddog-dev.us.auth0.com/
   auth0.audience=https://auth-dev.birddogit.com
   ```

3. Setup JWT validation:
   ```java
   @Configuration
   @EnableWebSecurity
   public class SecurityConfig extends WebSecurityConfigurerAdapter {
   
     @Value("${auth0.audience}")
     private String audience;
   
     @Value("${spring.security.oauth2.resourceserver.jwt.issuer-uri}")
     private String issuer;
     
     @Override
     protected void configure(HttpSecurity http) throws Exception {
       http.authorizeRequests()
         .antMatchers("/api/public/**").permitAll()
         .antMatchers("/api/private/**").authenticated()
         .and().cors()
         .and().oauth2ResourceServer().jwt()
         .decoder(jwtDecoder());
     }
     
     JwtDecoder jwtDecoder() {
       NimbusJwtDecoder jwtDecoder = JwtDecoders.fromOidcIssuerLocation(issuer);
       
       // Token validation
       OAuth2TokenValidator<Jwt> audienceValidator = new AudienceValidator(audience);
       OAuth2TokenValidator<Jwt> withIssuer = JwtValidators.createDefaultWithIssuer(issuer);
       OAuth2TokenValidator<Jwt> withAudience = new DelegatingOAuth2TokenValidator<>(withIssuer, audienceValidator);
       
       jwtDecoder.setJwtValidator(withAudience);
       return jwtDecoder;
     }
   }
   ```

#### Node.js API Gateway/Services

For Node.js API Gateway and services:

```javascript
// Express middleware for validating JWT
const jwt = require('express-jwt');
const jwksRsa = require('jwks-rsa');

const checkJwt = jwt({
  secret: jwksRsa.expressJwtSecret({
    cache: true,
    rateLimit: true,
    jwksRequestsPerMinute: 5,
    jwksUri: `https://birddog-dev.us.auth0.com/.well-known/jwks.json`
  }),
  audience: 'https://auth-dev.birddogit.com',
  issuer: `https://birddog-dev.us.auth0.com/`,
  algorithms: ['RS256']
});

// Apply the middleware to protected routes
app.get('/api/private', checkJwt, (req, res) => {
  res.json({ message: 'This is a private endpoint!' });
});
```

### 3.4 Testing Application (Optional)

For API testing purposes, you may also want to configure:

1. Go to **Applications > Applications** and click **Create Application**
2. Select **Single Page Application**
3. Name it `BirdDog Testing App`
4. Configure with Postman callback URLs:
   - **Allowed Callback URLs**: `https://oauth.pstmn.io/v1/callback`
   - **Allowed Web Origins**: `https://oauth.pstmn.io`
5. Enable Authorization Code, Implicit, and Refresh Token grant types
6. Make sure to add `https://oauth.pstmn.io` to your CORS origins configuration in both Auth0 and your application config to prevent callback URL mismatch errors when using Postman for interactive testing

## 4. Database Connection

Set up the user database:

1. Go to **Authentication > Database**
2. Click **Create DB Connection**
3. Name it `BirdDog-Users`
4. Configure the following:
   - **Disable Sign Ups**: Set based on your requirements
   - **Password Policy**: Configure as per security requirements
   - **Password History**: Enable to prevent password reuse
   - **Username**: Choose whether to require usernames or not
   - **Custom Database**: Leave disabled for now (will be enabled for migration later)
5. Save changes
6. Go to **Connections** tab for your application and enable the `BirdDog-Users` connection

## 5. Social Connections

Set up social logins for Google:

1. Go to **Authentication > Social**
2. Enable Google
3. Configure the Google credentials from GCP OAuth
4. Enable the connection for your application

## 6. Rules for Token Enrichment

Create rules to add role information to tokens:

1. Go to **Actions > Library**
2. Create a new action with the following code:

```javascript
// Add roles and account-specific data to tokens
exports.onExecutePostLogin = async (event, api) => {
  const namespace = 'https://birddogit.com';
  
  // Ensure there's an app_metadata object
  const metadata = event.user.app_metadata || {};
  
  // Get user roles with fallback to base user role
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
  
  // Add permissions if available
  if (metadata.permissions) {
    api.accessToken.setCustomClaim(`${namespace}/permissions`, metadata.permissions);
  }
  
  // For manager role, add account associations
  if (roles.includes('manager') && metadata.managed_accounts) {
    api.accessToken.setCustomClaim(
      `${namespace}/managed_accounts`,
      metadata.managed_accounts
    );
    
    // Include specific account permissions if available
    if (metadata.account_permissions) {
      api.accessToken.setCustomClaim(
        `${namespace}/account_permissions`,
        metadata.account_permissions
      );
    }
  }
  
  // Add landowner account ID if user is a landowner
  if (roles.includes('landowner') && metadata.account_id) {
    api.accessToken.setCustomClaim(
      `${namespace}/account_id`,
      metadata.account_id
    );
  }
};
```

3. Deploy the action and attach it to the login flow

## 7. Role Configuration

Set up roles for BirdDog users:

1. Go to **User Management > Roles**
2. Create the following roles:
   - **user**: Base role for all users (replaces "hunter" in documentation)
   - **landowner**: Land provider account
   - **manager**: Account managers assigned by landowners
   - **admin**: Administrator account
3. For each role, go to the Permissions tab and assign appropriate permissions:
   
   For `user`:
   - `profile:read`
   - `profile:edit`
   - `hunts:read`
   - `hunts:book`
   - `reviews:create`
   - `payment:manage`
   - `property:read`
   - `bookings:read`
   
   For `landowner`:
   - All `user` permissions, plus:
   - `property:create`
   - `property:edit`
   - `property:delete`
   - `bookings:manage`
   - `analytics:view`
   - `account:manage`
   
   For `manager`:
   - All `user` permissions, plus:
   - `property:create` (for associated accounts only)
   - `property:edit` (for associated accounts only)
   - `property:delete` (for associated accounts only)
   - `bookings:manage` (for associated accounts only)
   - `analytics:view` (for associated accounts only)
   
   For `admin`:
   - All permissions including:
   - `admin:access`
   - `users:manage`
   - `roles:assign`
   - `properties:manage`
   - `bookings:manage`
   - `system:configure`

4. Configure role-account association for managers:
   - Manager permissions apply only to specific landowner accounts
   - Store account associations in app_metadata using the following JSON structure:
     ```json
     {
       "app_metadata": {
         "managed_accounts": ["account-id-1", "account-id-2"],
         "account_permissions": {
           "account-id-1": ["property:edit", "bookings:manage", "analytics:view"],
           "account-id-2": ["property:read", "analytics:view"]
         }
       }
     }
     ```
   - Update manager associations via Auth0 Management API:
     ```javascript
     // Update a manager's account associations
     const ManagementClient = require('auth0').ManagementClient;
     const management = new ManagementClient({
       domain: 'birddog-dev.us.auth0.com',
       clientId: CLIENT_ID,
       clientSecret: CLIENT_SECRET
     });
     
     management.updateAppMetadata({ id: USER_ID }, {
       managed_accounts: ['account-id-1', 'account-id-3'],
       account_permissions: {
         'account-id-1': ['property:edit', 'bookings:manage'],
         'account-id-3': ['property:read', 'analytics:view']
       }
     });
     ```
   - Use token enrichment to include account associations in JWT (already configured in section 6)
   - Add validation to API endpoints to check whether a manager has access to requested account:
     ```javascript
     // Express middleware to verify manager account access
     function verifyManagerAccess(req, res, next) {
       const user = req.auth;
       const requestedAccountId = req.params.accountId;
       const roles = user[`https://birddogit.com/roles`] || [];
       
       // If user is admin, allow all access
       if (roles.includes('admin')) {
         return next();
       }
       
       // If user is manager, check account associations
       if (roles.includes('manager')) {
         const managedAccounts = user[`https://birddogit.com/managed_accounts`] || [];
         
         if (managedAccounts.includes(requestedAccountId)) {
           return next();
         }
       }
       
       // Check if user is the landowner of this account
       if (roles.includes('landowner') && 
           user[`https://birddogit.com/account_id`] === requestedAccountId) {
         return next();
       }
       
       return res.status(403).json({ 
         error: 'Forbidden', 
         message: 'You do not have access to this account' 
       });
     }
     ```

## 8. User Migration (From Keycloak and PostgreSQL)

For migrating users from Keycloak and PostgreSQL:

1. Go to the `BirdDog-Users` database connection
2. Enable **Custom Database**
3. Implement the following scripts:
   - **Login**: Script to verify credentials against Keycloak and migrate user data
   - **Get User**: Script to retrieve user information from both sources
   - **Create User**: Script to create user in Auth0 with proper role structure

For a comprehensive migration approach, refer to the [Auth0 Migration Plan](auth0-migration-plan.md) document.

Example migration script for Login:

```javascript
function login(email, password, callback) {
  // First check if user already exists in Auth0
  const getAuth0User = function(callback) {
    const query = 'SELECT * FROM users WHERE email = $1';
    const params = [email];
    
    connection.query(query, params, function(err, results) {
      if (err) return callback(err);
      if (results && results.length > 0) return callback(null, results[0]);
      return callback(null, null);
    });
  };

  // Call Keycloak API to validate credentials if not in Auth0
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
      
      if (response.statusCode !== 200) return callback();
      
      // Login successful in Keycloak
      try {
        const keycloakUser = JSON.parse(body);
        return callback(null, keycloakUser);
      } catch (e) {
        return callback(new Error('Invalid response from Keycloak'));
      }
    });
  };
  
  // Get complete user profile from PostgreSQL
  const getCompleteUserProfile = function(keycloakUser, callback) {
    // Call your user profile API with the Keycloak token
    request.get({
      url: configuration.USER_API_URL + '/users/profile',
      headers: {
        'Authorization': 'Bearer ' + keycloakUser.access_token
      }
    }, function(err, response, body) {
      if (err) return callback(err);
      if (response.statusCode !== 200) return callback(new Error('Failed to get user profile'));
      
      try {
        const userProfile = JSON.parse(body);
        return callback(null, userProfile);
      } catch (e) {
        return callback(new Error('Invalid user profile data'));
      }
    });
  };
  
  // Map Keycloak roles to Auth0 roles
  const mapRolesToAuth0 = function(keycloakRoles) {
    const roleMap = {
      'User': 'user',
      'Landowner': 'landowner',
      'Manager': 'manager', 
      'Admin': 'admin'
    };
    
    // Default to 'user' role if no roles are present
    if (!keycloakRoles || !keycloakRoles.length) {
      return ['user'];
    }
    
    // Map all roles and ensure 'user' role is included
    const auth0Roles = keycloakRoles
      .map(role => roleMap[role] || null)
      .filter(role => role !== null);
    
    // Add 'user' base role if not already included
    if (!auth0Roles.includes('user') && !auth0Roles.includes('admin')) {
      auth0Roles.unshift('user');
    }
    
    return auth0Roles;
  };
  
  // Convert to Auth0 user format
  const createAuth0User = function(keycloakUser, userProfile, callback) {
    // Map roles from Keycloak to Auth0 format
    const roles = mapRolesToAuth0(userProfile.roles || []);
    
    // Create the basic user object
    const auth0User = {
      email: email,
      email_verified: userProfile.email_verified || false,
      name: userProfile.name || '',
      given_name: userProfile.given_name || '',
      family_name: userProfile.family_name || '',
      user_metadata: {
        preferences: userProfile.preferences || {}
      },
      app_metadata: {
        roles: roles,
        birddog_user_id: userProfile.id,
        keycloak_id: keycloakUser.sub,
        migrated_from_keycloak: true,
        migration_date: new Date().toISOString()
      }
    };
    
    // Add manager account associations if applicable
    if (roles.includes('manager') && userProfile.managed_accounts) {
      auth0User.app_metadata.managed_accounts = userProfile.managed_accounts;
      
      // Include account-specific permissions if available
      if (userProfile.account_permissions) {
        auth0User.app_metadata.account_permissions = userProfile.account_permissions;
      }
    }
    
    // Add landowner account ID if applicable
    if (roles.includes('landowner') && userProfile.account_id) {
      auth0User.app_metadata.account_id = userProfile.account_id;
    }
    
    // Add any custom claims needed for your application
    if (userProfile.custom_claims) {
      auth0User.app_metadata.custom_claims = userProfile.custom_claims;
    }
    
    return callback(null, auth0User);
  };
  
  // Execute the migration flow
  getAuth0User(function(err, auth0User) {
    if (err) return callback(err);
    
    // If user already exists in Auth0, use that
    if (auth0User) return callback(null, auth0User);
    
    // Try to authenticate against Keycloak
    validateKeycloak(function(err, keycloakUser) {
      if (err) return callback(err);
      if (!keycloakUser) return callback();
      
      // Get complete user profile
      getCompleteUserProfile(keycloakUser, function(err, userProfile) {
        if (err) return callback(err);
        
        // Create Auth0 user with full profile data
        createAuth0User(keycloakUser, userProfile, callback);
      });
    });
  });
}
```

## 9. Universal Login Customization

Customize the login experience:

1. Go to **Branding > Universal Login**
2. Choose the New Universal Login Experience
3. Customize the login page with BirdDog branding:
   - Upload logo
   - Set primary color to match BirdDog branding
   - Customize the login page HTML/CSS if needed

## 10. MFA Configuration

Configure Multi-Factor Authentication:

1. Go to **Security > Multi-factor Auth**
2. Enable the methods you want to support:
   - Authenticator apps
   - SMS (for high-value accounts)
3. Create a rule to enforce MFA for landowners and admins:

```javascript
// Enforce MFA for privileged roles
exports.onExecutePostLogin = async (event, api) => {
  const roles = event.user.app_metadata?.roles || [];
  
  // Enforce MFA for privileged roles (landowners, managers, admins)
  if (roles.includes('landowner') || roles.includes('manager') || roles.includes('admin')) {
    // Check if MFA is already enrolled and verified
    const hasMFA = !!event.authentication.methods.find(
      method => method.name === 'mfa'
    );
    
    // If MFA not used for this login, require it
    if (!hasMFA) {
      api.multifactor.enable('any');
      
      // Log the MFA enforcement event
      console.log(`MFA enforced for user ${event.user.email} with roles: ${roles.join(', ')}`);
    }
    
    // For admins, add additional security restrictions
    if (roles.includes('admin')) {
      // Get allowed IP ranges for admins
      const allowedAdminIPs = api.redirect.encodeQuery('ALLOWED_ADMIN_IPS');
      const currentIP = event.request.ip;
      
      // If IP validation is configured and this IP is not in allowed range
      if (allowedAdminIPs && !ipInAllowedRanges(currentIP, allowedAdminIPs.split(','))) {
        // Always enforce MFA for admins from unknown IPs and add a risk flag
        api.accessToken.setCustomClaim('auth_risk', 'elevated');
        console.log(`Admin login from non-allowlisted IP: ${currentIP}`);
      }
    }
  }
};

// Helper function to check if IP is in allowed ranges
function ipInAllowedRanges(ip, ranges) {
  // This is a simplified check - in production, use a proper IP library
  return ranges.some(range => ip.startsWith(range.split('/')[0]));
}
```

## 11. Email Templates

Customize email templates:

1. Go to **Communications > Email Templates**
2. Customize each template with BirdDog branding:
   - Verification Email
   - Welcome Email
   - Password Reset
   - MFA Enrollment Email
   - etc.

## 12. Tenant Settings

Configure tenant-wide settings:

1. Go to **Tenant Settings**
2. In the **API Authorization Settings** tab:
   - Set the Default Directory to `BirdDog-Users`
   - Set Token Lifetime settings:
     - ID Token: 10 hours
     - Access Token: 1 hour
     - Refresh Token: 14 days (with rotation)

## 13. Logging and Monitoring

Set up logging:

1. Go to **Monitoring > Logs**
2. Set up log streaming to your preferred destination:
   - Google Cloud Logging
   - Datadog
   - Splunk
   - etc.

## 14. User Management

Create test users for development:

1. Go to **User Management > Users**
2. Create test users for each role:
   - Create a hunter user
   - Create a landowner user
   - Create an admin user
3. Assign appropriate roles to each user

## Checklist for Production Readiness

- [ ] Secured all API endpoints
- [ ] Configured proper CORS settings
- [ ] Implemented proper error handling
- [ ] Set up log streaming for monitoring
- [ ] Configured alerts for suspicious activities
- [ ] Tested user registration and login flows
- [ ] Tested social login integrations
- [ ] Tested password reset flows
- [ ] Tested MFA flows
- [ ] Verified token contents and lifetimes
- [ ] Implemented proper rate limiting
- [ ] Documented all configuration for each environment