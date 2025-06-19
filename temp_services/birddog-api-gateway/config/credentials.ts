/**
 * Credentials loader
 * Securely loads development credentials from a local file
 * This file is listed in .gitignore to prevent accidental commits
 */

import fs from 'fs';
import path from 'path';
import { Logger } from '../src/utils/logger';

// Define the credentials structure
export interface Credentials {
  auth0?: {
    domain?: string;
    audience?: string;
    jwksUri?: string;
    clientId?: string;
    clientSecret?: string;
  };
  redis?: {
    host?: string;
    port?: number;
    password?: string;
    poolSize?: number;
    tls?: boolean;
  };
  // Add other credential types as needed
}

/**
 * Load development credentials from a local JSON file
 * Returns undefined if the file doesn't exist or can't be parsed
 */
export function loadCredentials(): Credentials | undefined {
  const credentialsPath = path.resolve(__dirname, './development-credentials.json');
  
  try {
    // Check if file exists
    if (!fs.existsSync(credentialsPath)) {
      // File doesn't exist, but that's not an error
      return undefined;
    }
    
    // Read and parse the file
    const fileContent = fs.readFileSync(credentialsPath, 'utf8');
    const credentials = JSON.parse(fileContent) as Credentials;
    
    console.info('Loaded development credentials');
    return credentials;
  } catch (error) {
    // Log the error but don't crash the application
    console.warn('Failed to load development credentials', {
      error: (error as Error).message,
      path: credentialsPath,
    });
    
    return undefined;
  }
}
