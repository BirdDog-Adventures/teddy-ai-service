# BirdDog Auth Service Postman Collection

This directory contains Postman configuration files for testing the BirdDog Auth Service.

## Files

- `birddog-auth-collection.json` - The main Postman collection with all API endpoints
- `local-environment.json` - Environment configuration for testing against local Docker setup
- `dev-environment.json` - Environment configuration for testing against development environment
- `stage-environment.json` - Environment configuration for testing against staging environment

## Getting Started

1. **Install Postman**
   - Download from [postman.com](https://www.postman.com/downloads/)

2. **Import the Collection**
   - Open Postman
   - Click "Import" button
   - Select the `birddog-auth-collection.json` file

3. **Import an Environment**
   - Click "Import" button again
   - Select the appropriate environment file based on where you want to test:
     - `local-environment.json` for Docker-based local testing
     - `dev-environment.json` for the development environment
     - `stage-environment.json` for the staging environment

4. **Configure Environment Variables**
   - Select the imported environment from the dropdown in the top right
   - Click the "eye" icon next to the environment dropdown
   - Update the following variables:
     - `client_id` - Your Auth0 client ID
     - `client_secret` - Your Auth0 client secret

5. **Run Tests**
   - Start with the Health Check endpoint to ensure connectivity
   - Use one of the authentication methods to get tokens
   - Test other endpoints with the acquired token

## Authentication Methods

The collection includes multiple ways to authenticate:

- **Auth - Get Token (Client Credentials)** - Direct API call to Auth0 for a token
- **Auth - Interactive Login** - OAuth 2.0 Authorization Code flow with browser login
- **Auth - Token Exchange** - Exchange an authorization code for tokens

## Documentation

For detailed information about testing the Auth service with Postman, see:
[Postman Testing Documentation](../docs/postman-testing.md)

## Troubleshooting

If you encounter issues:

1. **Connection Errors**
   - Check if the service is running (Docker containers for local testing)
   - Verify your environment variables are correct

2. **Authentication Errors**
   - Ensure your Auth0, API URL, and audience values are correct
   - Check that your Auth0 tenant is properly configured

3. **CORS Errors**
   - Add your Postman callback URL to ALLOWED_ORIGINS in the service configuration

4. **Token Issues**
   - Check Auth0 dashboard logs for authentication failures 
   - Ensure your client has appropriate grants configured