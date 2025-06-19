import * as fs from 'fs';
import * as path from 'path';
import { SecretsManager as AWSSecretsManager, GetSecretValueCommand } from '@aws-sdk/client-secrets-manager';
import { createLogger } from './logger';

const logger = createLogger('secretsManager');

/**
 * Secrets Manager utility
 * Manages secure access to credentials and secrets
 * Handles local development, environment variables, and AWS Secrets Manager
 */
class SecretsManager {
  private secrets: Record<string, any> = {};
  private loaded = false;
  private awsClient: AWSSecretsManager | null = null;
  private environment: string;
  private credentialsFile: string;
  private awsRegion: string;
  private secretsCache: Map<string, any>;

  constructor() {
    this.environment = process.env.NODE_ENV || 'development';
    this.credentialsFile = path.join(__dirname, `../../config/development-credentials.json`);
    this.awsRegion = process.env.AWS_REGION || 'us-east-1';
    this.secretsCache = new Map();
  }

  /**
   * Load secrets based on environment
   * - In development: from local file
   * - In production: from AWS Secrets Manager
   * @returns Success status
   */
  async loadSecrets(): Promise<boolean> {
    try {
      if (this.loaded) {
        return true;
      }

      if (this.environment === 'development') {
        return this._loadLocalSecrets();
      } else {
        // In production/staging, set up AWS client (secrets loaded on-demand)
        this.awsClient = new AWSSecretsManager({ region: this.awsRegion });
        this.loaded = true;
        logger.info('AWS Secrets Manager client initialized');
        return true;
      }
    } catch (error) {
      const err = error as Error;
      logger.error(`Failed to initialize secrets manager: ${err.message}`, { error: err.stack });
      return false;
    }
  }

  /**
   * Load secrets from local development file
   * @private
   * @returns Success status
   */
  private _loadLocalSecrets(): boolean {
    try {
      // Use credentials file path from environment variable if available
      const customCredentialsPath = process.env['CREDENTIALS_FILE_PATH'];
      const credentialsPath = customCredentialsPath || this.credentialsFile;
      
      logger.debug(`Attempting to load credentials from: ${credentialsPath}`);
      
      if (!fs.existsSync(credentialsPath)) {
        logger.warn(`Credentials file not found: ${credentialsPath}, falling back to environment variables`);
        logger.debug(`Environment variables: REDIS_USERNAME=${process.env['REDIS_USERNAME']}, REDIS_PASSWORD=${process.env['REDIS_PASSWORD'] ? '****' : 'undefined'}`);
        
        this.secrets = {
          redis: {
            username: process.env['REDIS_USERNAME'] || '',
            password: process.env['REDIS_PASSWORD'] || '',
            tls: process.env['REDIS_SSL'] === 'true'
          },
          auth0: {
            clientId: process.env['AUTH0_CLIENT_ID'] || '',
            clientSecret: process.env['AUTH0_CLIENT_SECRET'] || ''
          }
        };
        this.loaded = true;
        return true;
      }

      // Read credentials from file
      
      const credentialsContent = fs.readFileSync(credentialsPath, 'utf8');
      this.secrets = JSON.parse(credentialsContent);
      this.loaded = true;
      logger.info(`Loaded secrets from ${credentialsPath}`);
      logger.debug(`Redis credentials: username=${this.secrets['redis']?.username}, password=${this.secrets['redis']?.password ? '****' : 'undefined'}`);
      return true;
    } catch (error) {
      const err = error as Error;
      logger.error(`Failed to load local secrets: ${err.message}`, { error: err.stack });
      return false;
    }
  }

  /**
   * Get secret from AWS Secrets Manager
   * @private
   * @param secretName - Secret name to retrieve
   * @returns Secret value or null if error
   */
  private async _getAWSSecret(secretName: string): Promise<any | null> {
    try {
      // Check cache first
      if (this.secretsCache.has(secretName)) {
        return this.secretsCache.get(secretName);
      }

      if (!this.awsClient) {
        logger.error('AWS Secrets Manager client not initialized');
        return null;
      }

      // Special case for JWT secrets (formatted differently)
      const isJWT = secretName.startsWith('JWT:');
      const formattedName = isJWT ? secretName.replace(':', '/') : secretName;
      
      const command = new GetSecretValueCommand({
        SecretId: formattedName
      });

      const data = await this.awsClient.send(command);
      
      let secretValue: any;
      if (data.SecretString) {
        if (isJWT) {
          // JWT secrets are stored as raw strings
          secretValue = data.SecretString;
        } else {
          try {
            // Most secrets are stored as JSON
            secretValue = JSON.parse(data.SecretString);
          } catch (e) {
            // If not valid JSON, use raw string
            secretValue = data.SecretString;
          }
        }
        
        // Cache the result
        this.secretsCache.set(secretName, secretValue);
        return secretValue;
      }
      return null;
    } catch (error) {
      const err = error as Error;
      logger.error(`Failed to get AWS secret "${secretName}": ${err.message}`, { error: err.stack });
      return null;
    }
  }

  /**
   * Get a secret value
   * @param path - Dot notation path to secret (e.g. 'redis.password')
   * @param defaultValue - Default value if secret not found
   * @returns Secret value or default
   */
  async getSecret(path: string, defaultValue: any = null): Promise<any> {
    // Initialize if not already done
    if (!this.loaded) {
      await this.loadSecrets();
    }

    // In development, get from local file
    if (this.environment === 'development') {
      return this._getLocalSecret(path, defaultValue);
    }
    
    // In production, get from AWS
    const secret = await this._getAWSSecret(path);
    return secret !== null ? secret : defaultValue;
  }

  /**
   * Get secret from local storage
   * @private
   * @param path - Dot notation path to secret
   * @param defaultValue - Default value if secret not found
   * @returns Secret value or default
   */
  private _getLocalSecret(path: string, defaultValue: any = null): any {
    const parts = path.split('.');
    let current: any = this.secrets;

    for (const part of parts) {
      if (current === undefined || current === null || typeof current !== 'object') {
        logger.warn(`Secret not found: ${path}`);
        return defaultValue;
      }
      current = current[part];
    }

    return current !== undefined ? current : defaultValue;
  }
}

const secretsManager = new SecretsManager();

// Export specific methods from the instance directly
export const getSecret = (path: string, defaultValue: any = null): Promise<any> => 
  secretsManager.getSecret(path, defaultValue);

export const loadSecrets = (): Promise<boolean> => 
  secretsManager.loadSecrets();

// Also export the instance as default export for backward compatibility
export default secretsManager;