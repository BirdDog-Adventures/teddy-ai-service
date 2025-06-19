import winston from 'winston';
import { Request, Response, NextFunction } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { traceContext, withTraceContext } from './traceContext';

// Create default logger configuration that doesn't require config
const createDefaultLogger = () => {
  return winston.createLogger({
    level: 'info',
    format: winston.format.combine(
      winston.format.timestamp(),
      winston.format.json()
    ),
    defaultMeta: { 
      service: 'api-gateway',
    },
    transports: [
      new winston.transports.Console({
        format: winston.format.combine(
          winston.format.colorize(),
          winston.format.printf(({ timestamp, level, message, ...rest }) => {
            const meta = Object.keys(rest).length ? JSON.stringify(rest) : '';
            return `${timestamp} [${level}]: ${message} ${meta}`;
          })
        )
      })
    ]
  });
};

// Start with a default logger that doesn't depend on config
let logger = createDefaultLogger();

// Add custom format for masked sensitive data
const maskSensitiveData = winston.format((info) => {
  // Create a copy of the info object
  const maskedInfo = { ...info };
  
  // Check if headers exist and mask Authorization header
  if (maskedInfo.headers && 
      typeof maskedInfo.headers === 'object' && 
      'authorization' in maskedInfo.headers) {
    maskedInfo.headers = { ...maskedInfo.headers as Record<string, any> };
    (maskedInfo.headers as Record<string, any>).authorization = '[REDACTED]';
  }
  
  // Check for other sensitive fields (passwords, tokens, keys)
  const sensitiveFields = ['password', 'token', 'key', 'secret', 'credential', 'auth'];
  
  const maskObject = (obj: any) => {
    if (!obj || typeof obj !== 'object') return;
    
    for (const key of Object.keys(obj)) {
      const lowerKey = key.toLowerCase();
      
      // Check if key contains any sensitive terms
      if (sensitiveFields.some(field => lowerKey.includes(field))) {
        obj[key] = '[REDACTED]';
      } else if (typeof obj[key] === 'object') {
        maskObject(obj[key]);
      }
    }
  };
  
  maskObject(maskedInfo);
  return maskedInfo;
});

// Function to configure the logger with config
export function configureLogger(config: any): void {
  // Configure logger only if it wasn't already configured
  const logLevel = config?.logging?.level || 'info';
  
  // Create the Winston logger with proper configuration
  logger = winston.createLogger({
    level: logLevel,
    format: winston.format.combine(
      maskSensitiveData(),
      winston.format.timestamp(),
      winston.format.json()
    ),
    defaultMeta: { 
      service: 'api-gateway',
      environment: config.environment
    },
    transports: [
      new winston.transports.Console({
        format: winston.format.combine(
          winston.format.colorize(),
          winston.format.printf(({ timestamp, level, message, ...rest }) => {
            const meta = Object.keys(rest).length ? JSON.stringify(rest) : '';
            return `${timestamp} [${level}]: ${message} ${meta}`;
          })
        )
      })
    ]
  });
}

// Request logging middleware
export const requestLoggingMiddleware = (req: Request, res: Response, next: NextFunction): void => {
  // Get config from req.app.locals if available
  const config = (req.app && req.app.locals && req.app.locals.config) || { 
    logging: { 
      captureResponseBody: false,
      maxResponseBodySize: 4096
    } 
  };

  // Generate a unique correlation ID for this request if not present
  const correlationId = req.headers['x-correlation-id'] as string || 
                      `req-${uuidv4()}`;

  // Add the correlation ID to response headers
  res.set('x-correlation-id', correlationId);

  // Store correlation ID in AsyncLocalStorage for propagation to downstream services
  const traceStore = new Map<string, any>();
  traceStore.set('correlationId', correlationId);
  traceStore.set('requestId', req.id);
  
  // Create a request-scoped logger with this context
  req.logger = logger.child({
    correlationId,
    requestId: req.id,
    method: req.method,
    path: req.path,
    route: req.route?.path, // Include route pattern if available
    ip: req.ip,
    userAgent: req.headers['user-agent'],
    referer: req.headers['referer'] || req.headers['referrer']
  });

  // Log incoming request with headers and query params (excluding sensitive data)
  const requestDetails = {
    headers: { ...req.headers },
    query: req.query,
    params: req.params
  };
  
  // Log the request with detailed information
  req.logger.info('Request received', requestDetails);

  // Track response time
  const startTime = Date.now();

  // Capture response body for detailed logging (if enabled in config)
  const originalSend = res.send;
  let responseBody: any;
  
  if (config.logging.captureResponseBody) {
    res.send = function(body) {
      responseBody = body;
      return originalSend.call(this, body);
    };
  }

  // Log the response when completed
  res.on('finish', () => {
    const duration = Date.now() - startTime;
    const responseSize = parseInt(res.get('content-length') || '0', 10);
    
    // Prepare response logging object
    const responseLog: Record<string, any> = {
      statusCode: res.statusCode,
      duration,
      responseSize,
      responseHeaders: res.getHeaders()
    };
    
    // Include response body if enabled and not too large
    const maxBodySize = config.logging.maxResponseBodySize || 4096;
    if (config.logging.captureResponseBody && responseBody && responseSize < maxBodySize) {
      try {
        // For JSON responses
        if (typeof responseBody === 'string' && responseBody.startsWith('{')) {
          responseLog.responseBody = JSON.parse(responseBody);
        } else if (typeof responseBody === 'object') {
          responseLog.responseBody = responseBody;
        }
      } catch (e) {
        // If parsing fails, don't include the body
      }
    }
    
    // Log with appropriate level based on status code
    if (req.logger) {
      if (res.statusCode >= 500) {
        req.logger.error('Request failed', responseLog);
      } else if (res.statusCode >= 400) {
        req.logger.warn('Request completed with client error', responseLog);
      } else {
        req.logger.info('Request completed successfully', responseLog);
      }
    } else {
      // Fallback to global logger if request logger isn't available
      Logger.error('Request completed but logger unavailable', {
        ...responseLog,
        note: 'Using fallback logger'
      });
    }
  });

  // Execute the rest of the middleware chain within the trace context
  traceContext.run(traceStore, () => {
    next();
  });
};

// Enhanced logger interface that automatically includes trace context
export const Logger = {
  debug: (message: string, meta: Record<string, any> = {}): winston.Logger => {
    return logger.debug(message, withTraceContext(meta));
  },
  info: (message: string, meta: Record<string, any> = {}): winston.Logger => {
    return logger.info(message, withTraceContext(meta));
  },
  warn: (message: string, meta: Record<string, any> = {}): winston.Logger => {
    return logger.warn(message, withTraceContext(meta));
  },
  error: (message: string, meta: Record<string, any> = {}): winston.Logger => {
    return logger.error(message, withTraceContext(meta));
  }
};