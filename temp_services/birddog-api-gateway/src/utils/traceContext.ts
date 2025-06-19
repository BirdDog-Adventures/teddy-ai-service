/**
 * Trace context for request correlation
 * This separates out the trace context functionality to avoid circular dependencies
 */
import { AsyncLocalStorage } from 'async_hooks';

// Create trace context for request correlation
export const traceContext = new AsyncLocalStorage<Map<string, any>>();

/**
 * Get correlation ID from the current trace context
 * Returns undefined if not in a request context
 */
export function getCorrelationId(): string | undefined {
  const store = traceContext.getStore();
  return store?.get('correlationId');
}

/**
 * Get request ID from the current trace context
 * Returns undefined if not in a request context
 */
export function getRequestId(): string | undefined {
  const store = traceContext.getStore();
  return store?.get('requestId');
}

/**
 * Add trace context to the given object
 * @param obj Object to add trace context to
 * @returns The object with trace context added
 */
export function withTraceContext<T extends Record<string, any>>(obj: T): T & {
  correlationId?: string;
  requestId?: string;
} {
  const store = traceContext.getStore();
  if (!store) return obj as T & { correlationId?: string; requestId?: string };
  
  const result = { ...obj } as T & { correlationId?: string; requestId?: string };
  
  const correlationId = store.get('correlationId');
  if (correlationId) {
    result.correlationId = correlationId;
  }
  
  const requestId = store.get('requestId');
  if (requestId) {
    result.requestId = requestId;
  }
  
  return result;
}