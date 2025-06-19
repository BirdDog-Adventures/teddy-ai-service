import { Request, Response, NextFunction } from 'express';
import { findMatchingRoute, RouteConfig } from '../routes/routeConfig';
import { HttpClient } from '../utils/httpClient';
import { Logger } from '../utils/logger';
import { BirdDogError, ErrorCode } from '../utils/errors';

export const routingMiddleware = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    // Find matching route
    const route = findMatchingRoute(req.path);
    if (!route) {
      throw new BirdDogError(
        ErrorCode.ROUTING_ERROR,
        'The requested API endpoint does not exist',
        { context: { path: req.path } }
      );
    }

    // Forward request to service
    const response = await forwardRequest(req, route);

    // Send response back to client
    res.status(response.status)
      .set(filterResponseHeaders(response.headers))
      .send(response.data);

    // Log successful request
    req.logger?.info('Request forwarded successfully', {
      path: req.path,
      service: route.service,
      status: response.status,
      duration: response.duration
    });

  } catch (error) {
    // Handle and log errors
    if (error instanceof BirdDogError) {
      req.logger?.error('Error forwarding request', {
        path: req.path,
        code: error.code,
        message: error.message
      });
      return next(error);
    }

    if ((error as any).timeout) {
      const timeoutError = new BirdDogError(
        ErrorCode.REQUEST_TIMEOUT,
        'The service took too long to respond',
        { 
          context: { path: req.path },
          originalError: error as Error
        }
      );
      return next(timeoutError);
    }

    const gatewayError = new BirdDogError(
      ErrorCode.SERVICE_UNAVAILABLE,
      'Error connecting to the service',
      { 
        context: { path: req.path },
        originalError: error as Error
      }
    );
    return next(gatewayError);
  }
};

async function forwardRequest(req: Request, route: RouteConfig) {
  // Create HTTP client config with timeout and retry settings
  const clientConfig: any = {
    baseURL: `http://${route.service}:${route.port}`,
    timeout: route.timeout || 10000
  };

  // Configure retry policy if enabled
  if (route.retry) {
    if (typeof route.retry === 'boolean') {
      // Simple boolean to enable/disable with defaults
      clientConfig.retry = route.retry;
    } else {
      // Detailed retry configuration
      clientConfig.retry = {
        attempts: route.retry.attempts,
        ...(route.retry.statusCodes && { statusCodes: route.retry.statusCodes }),
        ...(route.retry.methods && { methods: route.retry.methods }),
        ...(route.retry.backoff && { backoff: route.retry.backoff })
      };
    }
  }

  const client = new HttpClient(clientConfig);

  // Prepare the path to forward
  let forwardPath = req.path;
  if (route.stripPrefix && route.path.endsWith('/*')) {
    const prefix = route.path.slice(0, -2); // Remove '/*'
    forwardPath = req.path.substring(prefix.length);
  }

  // Apply path rewriting if configured
  if (route.rewrite) {
    Object.entries(route.rewrite).forEach(([pattern, replacement]) => {
      forwardPath = forwardPath.replace(new RegExp(pattern), replacement);
    });
  }

  // Forward the request
  const response = await client.request({
    method: req.method as string,
    url: forwardPath,
    headers: filterRequestHeaders(req.headers),
    data: req.body,
    params: req.query
  });

  // Log retry information if retries were performed
  if (response.retries && response.retries > 0) {
    req.logger?.info('Request retried successfully', {
      path: req.path,
      service: route.service,
      retries: response.retries
    });
  }

  return response;
}

function filterRequestHeaders(headers: Record<string, any>): Record<string, any> {
  // Headers to remove when forwarding to backend services
  const headersToRemove = ['host', 'connection', 'content-length'];
  
  // Create a copy of the headers
  const filteredHeaders: Record<string, any> = { ...headers };
  
  // Remove headers that shouldn't be forwarded
  headersToRemove.forEach(header => {
    delete filteredHeaders[header];
  });
  
  return filteredHeaders;
}

function filterResponseHeaders(headers: Record<string, any>): Record<string, any> {
  // Headers to remove from the service response
  const headersToRemove = ['transfer-encoding', 'connection'];
  
  // Create a copy of the headers
  const filteredHeaders: Record<string, any> = { ...headers };
  
  // Remove headers that shouldn't be returned to client
  headersToRemove.forEach(header => {
    delete filteredHeaders[header];
  });
  
  return filteredHeaders;
}