// ✅ Payment Service Error Handling Utilities
// Handles blockchain-specific errors and implements retry logic

import type pino from 'pino';

export enum PaymentErrorCode {
  DUPLICATE_TRANSACTION = 'DUPLICATE_TRANSACTION',
  BLOCKCHAIN_CONNECTION_ERROR = 'BLOCKCHAIN_CONNECTION_ERROR', 
  TRANSACTION_NOT_FOUND = 'TRANSACTION_NOT_FOUND',
  INSUFFICIENT_CONFIRMATIONS = 'INSUFFICIENT_CONFIRMATIONS',
  AMOUNT_MISMATCH = 'AMOUNT_MISMATCH',
  EXPIRED_PAYMENT_INTENT = 'EXPIRED_PAYMENT_INTENT',
  DATABASE_ERROR = 'DATABASE_ERROR',
  RATE_LIMIT_EXCEEDED = 'RATE_LIMIT_EXCEEDED',
  NETWORK_ERROR = 'NETWORK_ERROR'
}

export class PaymentError extends Error {
  constructor(
    public code: PaymentErrorCode,
    public message: string,
    public originalError?: any,
    public retryable: boolean = false,
    public metadata?: any
  ) {
    super(message);
    this.name = 'PaymentError';
  }
}

export class PaymentErrorHandler {
  constructor(private logger: pino.Logger) {}

  /**
   * Categorize and handle different types of errors
   */
  handleError(error: any, context: string): PaymentError {
    this.logger.error({ error, context }, 'handling payment error');

    // Database errors (Prisma)
    if (error.code === 'P2002') {
      return new PaymentError(
        PaymentErrorCode.DUPLICATE_TRANSACTION,
        'Transaction already processed',
        error,
        false, // Not retryable - duplicate is expected behavior
        { constraint: error.meta?.target }
      );
    }

    if (error.code?.startsWith('P2')) {
      return new PaymentError(
        PaymentErrorCode.DATABASE_ERROR,
        'Database operation failed',
        error,
        true, // Retryable
        { prismaCode: error.code }
      );
    }

    // Blockchain/Network errors
    if (error.code === 'NETWORK_ERROR' || error.code === 'SERVER_ERROR') {
      return new PaymentError(
        PaymentErrorCode.BLOCKCHAIN_CONNECTION_ERROR,
        'Failed to connect to blockchain network',
        error,
        true, // Retryable
        { networkError: error.reason }
      );
    }

    if (error.code === 'TIMEOUT') {
      return new PaymentError(
        PaymentErrorCode.NETWORK_ERROR,
        'Network request timeout',
        error,
        true, // Retryable
        { timeout: true }
      );
    }

    if (error.code === 'CALL_EXCEPTION') {
      return new PaymentError(
        PaymentErrorCode.TRANSACTION_NOT_FOUND,
        'Transaction not found or invalid',
        error,
        false, // Not retryable - transaction doesn't exist
        { callException: error.reason }
      );
    }

    // Rate limiting
    if (error.code === 429 || error.message?.includes('rate limit')) {
      return new PaymentError(
        PaymentErrorCode.RATE_LIMIT_EXCEEDED,
        'API rate limit exceeded',
        error,
        true, // Retryable with backoff
        { rateLimited: true }
      );
    }

    // Default unknown error
    return new PaymentError(
      PaymentErrorCode.NETWORK_ERROR,
      'Unknown payment processing error',
      error,
      true, // Default to retryable
      { unknown: true }
    );
  }

  /**
   * Implement exponential backoff retry logic
   */
  async retryWithBackoff<T>(
    operation: () => Promise<T>,
    maxRetries: number = 3,
    baseDelay: number = 1000,
    context: string = 'unknown'
  ): Promise<T> {
    let lastError: PaymentError;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        return await operation();
      } catch (error) {
        lastError = this.handleError(error, context);
        
        if (!lastError.retryable) {
          this.logger.warn({ 
            context, 
            attempt, 
            error: lastError.code 
          }, 'error not retryable, aborting');
          throw lastError;
        }

        if (attempt === maxRetries) {
          this.logger.error({ 
            context, 
            attempt, 
            maxRetries,
            error: lastError.code 
          }, 'max retries exceeded');
          throw lastError;
        }

        const delay = baseDelay * Math.pow(2, attempt - 1);
        this.logger.warn({ 
          context, 
          attempt, 
          delay, 
          error: lastError.code 
        }, 'retrying operation after delay');

        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }

    throw lastError!;
  }

  /**
   * Check if error should trigger circuit breaker
   */
  isCircuitBreakerError(error: PaymentError): boolean {
    return [
      PaymentErrorCode.BLOCKCHAIN_CONNECTION_ERROR,
      PaymentErrorCode.NETWORK_ERROR,
      PaymentErrorCode.RATE_LIMIT_EXCEEDED
    ].includes(error.code);
  }

  /**
   * Get retry delay based on error type
   */
  getRetryDelay(error: PaymentError, attempt: number): number {
    switch (error.code) {
      case PaymentErrorCode.RATE_LIMIT_EXCEEDED:
        return 5000 * Math.pow(2, attempt); // Longer delays for rate limiting
      case PaymentErrorCode.BLOCKCHAIN_CONNECTION_ERROR:
        return 2000 * Math.pow(1.5, attempt); // Moderate backoff for network issues
      default:
        return 1000 * Math.pow(2, attempt); // Standard exponential backoff
    }
  }
}

/**
 * Utility function to check if operation should be retried
 */
export function shouldRetry(error: any, attempt: number, maxAttempts: number): boolean {
  if (attempt >= maxAttempts) return false;
  
  // Don't retry duplicate transaction errors
  if (error.code === 'P2002') return false;
  
  // Don't retry validation errors
  if (error.name === 'ValidationError') return false;
  
  // Retry network and temporary errors
  return [
    'NETWORK_ERROR',
    'SERVER_ERROR', 
    'TIMEOUT',
    'ETIMEDOUT',
    'ECONNRESET',
    'ENOTFOUND'
  ].some(code => error.code === code || error.message?.includes(code));
}
