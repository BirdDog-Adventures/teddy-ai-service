import axios, { AxiosInstance, AxiosRequestConfig, AxiosResponse, InternalAxiosRequestConfig } from 'axios';
import { Logger } from './logger';
import { v4 as uuidv4 } from 'uuid';
import { traceContext, getCorrelationId } from './traceContext';

export interface RetryPolicy {
  attempts: number;          // Number of retry attempts
  statusCodes?: number[];    // HTTP status codes to retry (default: 5xx)
  methods?: string[];        // HTTP methods to retry (default: GET, HEAD, OPTIONS)
  backoff?: {
    initialDelay: number;    // Initial delay in ms
    maxDelay?: number;       // Maximum delay in ms
    factor?: number;         // Exponential backoff factor (default: 2)
    jitter?: boolean;        // Add randomness to delay (default: true)
  };
  shouldRetry?: (error: any) => boolean;  // Custom retry condition
}

export interface HttpClientConfig {
  baseURL?: string;
  timeout?: number;
  headers?: Record<string, string>;
  retry?: RetryPolicy | boolean; // Retry policy or boolean to enable/disable
}

export interface HttpResponse<T = any> {
  status: number;
  headers: Record<string, string>;
  data: T;
  duration: number;
  retries?: number;           // Number of retries performed
}

// Create a custom AxiosRequestConfig that includes metadata
interface ExtendedAxiosRequestConfig extends AxiosRequestConfig {
  metadata?: {
    startTime?: number;
    correlationId?: string;
    retryCount?: number;
    retryConfig?: RetryPolicy;
  };
}

// Extend Axios types to include our metadata
declare module 'axios' {
  interface InternalAxiosRequestConfig {
    metadata?: {
      startTime: number;
      correlationId?: string;
      retryCount?: number;
      retryConfig?: RetryPolicy;
    };
  }
}

// We're using the traceContext from the traceContext.ts module

// Default retry policy
const DEFAULT_RETRY_POLICY: RetryPolicy = {
  attempts: 3,
  statusCodes: [500, 502, 503, 504, 507, 510, 522, 524],
  methods: ['GET', 'HEAD', 'OPTIONS', 'PUT', 'DELETE'],
  backoff: {
    initialDelay: 100,
    maxDelay: 3000,
    factor: 2,
    jitter: true
  }
};

// Helper function to create a delay with exponential backoff
function calculateRetryDelay(retryCount: number, config?: RetryPolicy['backoff']): number {
  const backoff = config || DEFAULT_RETRY_POLICY.backoff!;
  const factor = backoff.factor || 2;
  
  // Calculate exponential backoff
  let delay = backoff.initialDelay * Math.pow(factor, retryCount);
  
  // Apply maximum delay if specified
  if (backoff.maxDelay) {
    delay = Math.min(delay, backoff.maxDelay);
  }
  
  // Add jitter if enabled (default to true)
  if (backoff.jitter !== false) {
    const jitter = 0.2; // 20% jitter
    const min = delay * (1 - jitter);
    const max = delay * (1 + jitter);
    delay = Math.floor(min + Math.random() * (max - min));
  }
  
  return delay;
}

// Helper function to create a promise that resolves after a delay
function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// Function to determine if a request should be retried
function shouldRetryRequest(
  error: any, 
  retryPolicy: RetryPolicy,
  method?: string
): boolean {
  // If there's a custom function, use it
  if (retryPolicy.shouldRetry) {
    return retryPolicy.shouldRetry(error);
  }
  
  // Check if method is allowed to be retried
  if (retryPolicy.methods && method && !retryPolicy.methods.includes(method.toUpperCase())) {
    return false;
  }
  
  // Check for network errors
  if (!error.response && (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT' || error.code === 'ECONNRESET')) {
    return true;
  }
  
  // Check for specific status codes
  if (error.response && retryPolicy.statusCodes) {
    return retryPolicy.statusCodes.includes(error.response.status);
  }
  
  // Default: don't retry
  return false;
}

export class HttpClient {
  private client: AxiosInstance;
  private retryPolicy?: RetryPolicy;

  constructor(config: HttpClientConfig) {
    // Process retry configuration
    if (config.retry === true) {
      this.retryPolicy = DEFAULT_RETRY_POLICY;
    } else if (typeof config.retry === 'object') {
      // Create default backoff if not provided
      const backoff = {
        initialDelay: DEFAULT_RETRY_POLICY.backoff!.initialDelay,
        ...(DEFAULT_RETRY_POLICY.backoff || {}),
        ...(config.retry.backoff || {})
      };
      
      this.retryPolicy = {
        ...DEFAULT_RETRY_POLICY,
        ...config.retry,
        backoff
      };
    }

    this.client = axios.create({
      baseURL: config.baseURL,
      timeout: config.timeout || 10000,
      headers: {
        'Content-Type': 'application/json',
        ...config.headers
      }
    });

    // Add request interceptor for logging and tracing
    this.client.interceptors.request.use((config: InternalAxiosRequestConfig) => {
      // Get current time for duration tracking
      const startTime = Date.now();
      
      // Get correlation ID from current context or generate a new one
      let correlationId: string | undefined;
      
      // Get correlation ID from traceContext
      correlationId = getCorrelationId();
      
      // If no correlation ID in store, check if one was passed in headers
      if (!correlationId && config.headers) {
        correlationId = config.headers['x-correlation-id'] as string;
      }
      
      // If still no correlation ID, generate a new one
      if (!correlationId) {
        correlationId = `trace-${uuidv4()}`;
      }
      
      // Add correlation ID to outgoing request headers
      // Ensure headers is properly initialized
      config.headers = config.headers || {};
      
      // Use type assertion to handle Axios headers type
      if (config.headers) {
        config.headers['x-correlation-id'] = correlationId;
      }
      
      // Store metadata for later use
      config.metadata = { 
        startTime,
        correlationId,
        retryCount: config.metadata?.retryCount || 0,
        retryConfig: config.metadata?.retryConfig || this.retryPolicy
      };
      
      return config;
    });

    // Add response interceptor for logging
    this.client.interceptors.response.use(
      (response) => {
        const duration = Date.now() - (response.config.metadata?.startTime || Date.now());
        const correlationId = response.config.metadata?.correlationId;
        const retryCount = response.config.metadata?.retryCount || 0;
        
        Logger.debug('HTTP request successful', {
          url: response.config.url,
          method: response.config.method,
          status: response.status,
          duration,
          correlationId,
          retryCount,
          responseSize: response.headers['content-length']
        });
        return response;
      },
      (error) => {
        const duration = Date.now() - (error.config?.metadata?.startTime || Date.now());
        const correlationId = error.config?.metadata?.correlationId;
        const retryCount = error.config?.metadata?.retryCount || 0;
        
        Logger.error('HTTP request failed', {
          url: error.config?.url,
          method: error.config?.method,
          error: error.message,
          errorCode: error.code,
          status: error.response?.status,
          duration,
          correlationId,
          retryCount
        });
        return Promise.reject(error);
      }
    );
  }

  async request<T = any>(config: ExtendedAxiosRequestConfig): Promise<HttpResponse<T>> {
    const startTime = Date.now();
    const retryConfig = config.metadata?.retryConfig || this.retryPolicy;
    const currentRetryCount = config.metadata?.retryCount || 0;
    let retries = 0;
    
    try {
      const response: AxiosResponse<T> = await this.client.request(config);
      const duration = Date.now() - startTime;

      return {
        status: response.status,
        headers: response.headers as Record<string, string>,
        data: response.data,
        duration,
        retries: currentRetryCount
      };
    } catch (error: any) {
      // Prepare for retry handling
      let shouldRetry = false;
      let retryData = null;
      
      // Handle standard Axios errors
      if (error.response) {
        // The request was made and the server responded with a status code
        // that falls out of the range of 2xx
        const duration = Date.now() - startTime;
        retryData = {
          status: error.response.status,
          headers: error.response.headers as Record<string, string>,
          data: error.response.data,
          duration,
          retries: currentRetryCount
        };
        
        // Check if we should retry based on status code
        if (retryConfig && currentRetryCount < retryConfig.attempts) {
          shouldRetry = shouldRetryRequest(error, retryConfig, config.method);
        }
      } else {
        // Handle timeout error
        if (error.code === 'ECONNABORTED') {
          error.timeout = true;
        }
        
        // For network errors or timeouts, check retry condition
        if (retryConfig && currentRetryCount < retryConfig.attempts) {
          shouldRetry = shouldRetryRequest(error, retryConfig, config.method);
        }
      }
      
      // If we should retry, do it
      if (shouldRetry) {
        // Calculate delay for exponential backoff
        const delay = calculateRetryDelay(currentRetryCount, retryConfig?.backoff);
        
        // Log retry attempt
        Logger.info('Retrying request', {
          url: config.url,
          method: config.method,
          retryCount: currentRetryCount + 1,
          maxRetries: retryConfig?.attempts,
          delayMs: delay
        });
        
        // Wait for the calculated delay
        await sleep(delay);
        
        // Increment retry count and try again
        retries = currentRetryCount + 1;
        
        // Create new config with updated metadata
        const newConfig: ExtendedAxiosRequestConfig = {
          ...config,
          metadata: {
            ...config.metadata,
            retryCount: retries,
            retryConfig: retryConfig
          }
        };
        
        // Attempt the retry
        return this.request<T>(newConfig);
      }
      
      // If we're not retrying and have a response error, return it
      if (retryData) {
        return retryData;
      }

      // Rethrow other errors
      throw error;
    }
  }

  async get<T = any>(url: string, config?: AxiosRequestConfig): Promise<HttpResponse<T>> {
    return this.request<T>({
      ...config,
      method: 'GET',
      url
    });
  }

  async post<T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<HttpResponse<T>> {
    return this.request<T>({
      ...config,
      method: 'POST',
      url,
      data
    });
  }

  async put<T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<HttpResponse<T>> {
    return this.request<T>({
      ...config,
      method: 'PUT',
      url,
      data
    });
  }

  async delete<T = any>(url: string, config?: AxiosRequestConfig): Promise<HttpResponse<T>> {
    return this.request<T>({
      ...config,
      method: 'DELETE',
      url
    });
  }
}