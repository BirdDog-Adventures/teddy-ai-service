import { Request, Response } from 'express';
import { getAllCircuitBreakersStats, getCircuitBreaker } from '../services/circuitBreakerService';
import { Logger } from '../utils/logger';
import { BirdDogError, ErrorCode } from '../utils/errors';

/**
 * Get stats for all circuit breakers
 */
export async function getCircuitBreakerStats(req: Request, res: Response): Promise<void> {
  try {
    const stats = await getAllCircuitBreakersStats();
    res.json({
      success: true,
      timestamp: new Date().toISOString(),
      circuitBreakers: stats
    });
  } catch (error) {
    Logger.error('Error retrieving circuit breaker stats', {
      error: (error as Error).message
    });
    
    res.status(500).json({
      success: false,
      code: ErrorCode.RUNTIME_ERROR,
      message: 'Failed to retrieve circuit breaker stats',
      timestamp: new Date().toISOString()
    });
  }
}

/**
 * Reset a specific circuit breaker
 */
export async function resetCircuitBreaker(req: Request, res: Response): Promise<void> {
  try {
    const { service } = req.params;
    
    if (!service) {
      throw new BirdDogError(
        ErrorCode.VALIDATION_ERROR,
        'Service name is required',
        { context: { path: req.path } }
      );
    }
    
    const circuitBreaker = getCircuitBreaker(service);
    await circuitBreaker.reset();
    
    const stats = await circuitBreaker.getStats();
    
    res.json({
      success: true,
      message: `Circuit breaker for ${service} has been reset`,
      timestamp: new Date().toISOString(),
      circuitBreaker: stats
    });
  } catch (error) {
    if (error instanceof BirdDogError) {
      res.status(error.httpStatus).json(error.toJSON());
      return;
    }
    
    Logger.error('Error resetting circuit breaker', {
      service: req.params.service,
      error: (error as Error).message
    });
    
    res.status(500).json({
      success: false,
      code: ErrorCode.RUNTIME_ERROR,
      message: 'Failed to reset circuit breaker',
      timestamp: new Date().toISOString()
    });
  }
}