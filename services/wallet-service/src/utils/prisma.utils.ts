import { PrismaClient } from '../../prisma/generated/client';
import { logger } from './logger';

/**
 * Prisma Utilities
 * Database connection and query utilities
 */

let prisma: PrismaClient;

/**
 * Get Prisma client instance (singleton)
 */
export const getPrismaClient = (): PrismaClient => {
  if (!prisma) {
    prisma = new PrismaClient({
      log: process.env.NODE_ENV === 'development' ? ['query', 'info', 'warn', 'error'] : ['error']
    });

    // Note: Event-based logging is disabled due to TypeScript compatibility issues
    // with current Prisma version. Logs are handled via log array configuration above.
  }

  return prisma;
};

/**
 * Disconnect Prisma client
 */
export const disconnectPrisma = async (): Promise<void> => {
  if (prisma) {
    await prisma.$disconnect();
  }
};

/**
 * Database health check
 */
export const checkDatabaseHealth = async (): Promise<{ status: string; responseTime: number }> => {
  const startTime = Date.now();
  
  try {
    await getPrismaClient().$queryRaw`SELECT 1`;
    const responseTime = Date.now() - startTime;
    
    return {
      status: 'connected',
      responseTime
    };
  } catch (error) {
    logger.error('Database health check failed', {
      error: error instanceof Error ? error.message : String(error),
      responseTime: Date.now() - startTime,
      category: 'DATABASE_HEALTH'
    });
    
    return {
      status: 'disconnected',
      responseTime: Date.now() - startTime
    };
  }
};

/**
 * Transaction wrapper with automatic retry
 */
export const withTransaction = async <T>(
  operation: (tx: any) => Promise<T>,
  maxRetries: number = 3
): Promise<T> => {
  const client = getPrismaClient();
  let lastError: Error | null = null;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await client.$transaction(operation);
    } catch (error) {
      const err = error instanceof Error ? error : new Error(String(error));
      lastError = err;
      
      // Only retry on specific errors (deadlock, connection issues)
      if (
        attempt < maxRetries &&
        ((err as any).code === 'P2034' || // Transaction conflicts
         (err as any).code === 'P1008' || // Operations timed out
         err.message.includes('deadlock'))
      ) {
        logger.warn(`Transaction attempt ${attempt} failed, retrying...`, {
          error: err.message,
          attempt,
          maxRetries,
          category: 'TRANSACTION_RETRY'
        });
        
        // Exponential backoff
        await new Promise(resolve => setTimeout(resolve, Math.pow(2, attempt) * 100));
        continue;
      }
      
      throw error;
    }
  }

  throw lastError || new Error('Transaction failed after maximum retries');
};

/**
 * Performance monitoring wrapper
 */
export const withPerformanceLogging = async <T>(
  operation: string,
  fn: () => Promise<T>
): Promise<T> => {
  const startTime = Date.now();
  
  try {
    const result = await fn();
    const duration = Date.now() - startTime;
    
    if (duration > 1000) { // Log slow queries (>1s)
      logger.warn('Slow database operation detected', {
        operation,
        duration,
        category: 'SLOW_QUERY'
      });
    }
    
    return result;
  } catch (error) {
    const duration = Date.now() - startTime;
    
    logger.error('Database operation failed', {
      operation,
      duration,
      error: error instanceof Error ? error.message : String(error),
      category: 'DATABASE_OPERATION_ERROR'
    });
    
    throw error;
  }
};

/**
 * Pagination helper
 */
export const getPaginationParams = (page: number = 1, limit: number = 20) => {
  const normalizedPage = Math.max(1, page);
  const normalizedLimit = Math.min(Math.max(1, limit), 100); // Max 100 items per page
  const skip = (normalizedPage - 1) * normalizedLimit;
  
  return {
    skip,
    take: normalizedLimit,
    page: normalizedPage,
    limit: normalizedLimit
  };
};

/**
 * Build dynamic where clause
 */
export const buildWhereClause = (filters: Record<string, any>): Record<string, any> => {
  const where: Record<string, any> = {};
  
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      where[key] = value;
    }
  });
  
  return where;
};