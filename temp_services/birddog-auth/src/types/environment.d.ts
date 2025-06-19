declare global {
  namespace NodeJS {
    interface ProcessEnv {
      NODE_ENV: 'development' | 'production' | 'test';
      PORT?: string;
      LOG_LEVEL?: string;
      
      // Auth0 configuration
      AUTH0_DOMAIN?: string;
      AUTH0_AUDIENCE?: string;
      
      // CORS configuration
      ALLOWED_ORIGINS?: string;
      
      // Redis configuration
      REDIS_HOST?: string;
      REDIS_PORT?: string;
      REDIS_USERNAME?: string;
      REDIS_PASSWORD?: string;
      REDIS_SSL?: string;
      
      // AWS configuration
      AWS_REGION?: string;
      AWS_SECRET_NAME?: string;
    }
  }
}

export {};