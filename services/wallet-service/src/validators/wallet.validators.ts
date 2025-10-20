import Joi from 'joi';
import { 
  WalletType, 
  Currency, 
  TransactionType, 
  TransactionStatus,
  SourceType,
  PaymentMethodType,
  PaymentProvider 
} from '../types/wallet.types';

/**
 * Wallet Validation Schemas
 * Joi validation schemas for wallet operations
 */

// ===========================================
// COMMON VALIDATION HELPERS
// ===========================================

/**
 * Common field validations
 */
export const commonValidations = {
  id: Joi.string().min(1).max(50).required(),
  userId: Joi.string().min(1).max(50).required(),
  organizationId: Joi.string().min(1).max(50).optional().allow(null),
  currency: Joi.string().valid(...Object.values(Currency)).required(),
  amount: Joi.alternatives().try(
    Joi.number().positive().precision(4),
    Joi.string().pattern(/^\d+(\.\d{1,4})?$/)
  ).required(),
  optionalAmount: Joi.alternatives().try(
    Joi.number().positive().precision(4),
    Joi.string().pattern(/^\d+(\.\d{1,4})?$/)
  ).optional(),
  metadata: Joi.object().max(20).optional(), // Max 20 properties
  description: Joi.string().max(500).optional(),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
  date: Joi.date().iso(),
  optionalDate: Joi.date().iso().optional()
};

// ===========================================
// WALLET VALIDATION SCHEMAS
// ===========================================

/**
 * Create wallet validation
 */
export const createWalletSchema = Joi.object({
  userId: commonValidations.userId,
  organizationId: commonValidations.organizationId,
  walletType: Joi.string().valid(...Object.values(WalletType)).required(),
  currency: commonValidations.currency,
  isDefault: Joi.boolean().default(false),
  metadata: commonValidations.metadata
});

/**
 * Update wallet validation
 */
export const updateWalletSchema = Joi.object({
  isActive: Joi.boolean().optional(),
  isDefault: Joi.boolean().optional(),
  metadata: commonValidations.metadata
}).min(1); // At least one field must be provided

/**
 * Wallet query parameters validation
 */
export const walletQuerySchema = Joi.object({
  userId: Joi.string().min(1).max(50).optional(),
  organizationId: commonValidations.organizationId,
  walletType: Joi.string().valid(...Object.values(WalletType)).optional(),
  currency: Joi.string().valid(...Object.values(Currency)).optional(),
  isActive: Joi.boolean().optional(),
  isDefault: Joi.boolean().optional(),
  page: commonValidations.page,
  limit: commonValidations.limit,
  sortBy: Joi.string().valid('createdAt', 'currency', 'balance', 'walletType').default('createdAt'),
  sortOrder: Joi.string().valid('asc', 'desc').default('desc')
});

/**
 * Wallet ID parameter validation
 */
export const walletIdSchema = Joi.object({
  walletId: commonValidations.id
});

// ===========================================
// TRANSACTION VALIDATION SCHEMAS
// ===========================================

/**
 * Create transaction validation
 */
export const createTransactionSchema = Joi.object({
  walletId: commonValidations.id,
  relatedWalletId: Joi.string().min(1).max(50).optional(),
  transactionType: Joi.string().valid(...Object.values(TransactionType)).required(),
  amount: commonValidations.amount,
  currency: commonValidations.currency,
  sourceType: Joi.string().valid(...Object.values(SourceType)).required(),
  sourceId: Joi.string().max(100).optional(),
  description: commonValidations.description,
  metadata: commonValidations.metadata,
  processedBy: Joi.string().max(50).optional()
});

/**
 * Transaction query parameters validation
 */
export const transactionQuerySchema = Joi.object({
  walletId: Joi.string().min(1).max(50).optional(),
  userId: Joi.string().min(1).max(50).optional(),
  transactionType: Joi.string().valid(...Object.values(TransactionType)).optional(),
  status: Joi.string().valid(...Object.values(TransactionStatus)).optional(),
  currency: Joi.string().valid(...Object.values(Currency)).optional(),
  fromDate: commonValidations.optionalDate,
  toDate: commonValidations.optionalDate,
  minAmount: commonValidations.optionalAmount,
  maxAmount: commonValidations.optionalAmount,
  page: commonValidations.page,
  limit: commonValidations.limit,
  sortBy: Joi.string().valid('createdAt', 'amount', 'status', 'transactionType').default('createdAt'),
  sortOrder: Joi.string().valid('asc', 'desc').default('desc')
});

/**
 * Transaction ID parameter validation
 */
export const transactionIdSchema = Joi.object({
  transactionId: commonValidations.id
});

// ===========================================
// PAYMENT METHOD VALIDATION SCHEMAS
// ===========================================

/**
 * Create payment method validation
 */
export const createPaymentMethodSchema = Joi.object({
  methodType: Joi.string().valid(...Object.values(PaymentMethodType)).required(),
  provider: Joi.string().valid(...Object.values(PaymentProvider)).required(),
  paymentData: Joi.object().required(), // Will be validated by specific provider
  isDefault: Joi.boolean().default(false)
});

/**
 * Payment method query parameters validation
 */
export const paymentMethodQuerySchema = Joi.object({
  methodType: Joi.string().valid(...Object.values(PaymentMethodType)).optional(),
  provider: Joi.string().valid(...Object.values(PaymentProvider)).optional(),
  isActive: Joi.boolean().optional(),
  isDefault: Joi.boolean().optional(),
  page: commonValidations.page,
  limit: commonValidations.limit
});

/**
 * Payment method ID parameter validation
 */
export const paymentMethodIdSchema = Joi.object({
  paymentMethodId: commonValidations.id
});

// ===========================================
// CURRENCY EXCHANGE VALIDATION SCHEMAS
// ===========================================

/**
 * Currency conversion validation
 */
export const currencyConversionSchema = Joi.object({
  fromWalletId: commonValidations.id,
  toWalletId: commonValidations.id,
  amount: commonValidations.amount,
  exchangeRate: commonValidations.optionalAmount
});

/**
 * Exchange rate query validation
 */
export const exchangeRateQuerySchema = Joi.object({
  fromCurrency: commonValidations.currency,
  toCurrency: commonValidations.currency,
  date: commonValidations.optionalDate,
  provider: Joi.string().max(30).optional()
});

// ===========================================
// TRANSFER VALIDATION SCHEMAS
// ===========================================

/**
 * Wallet transfer validation
 */
export const walletTransferSchema = Joi.object({
  fromWalletId: commonValidations.id,
  toWalletId: commonValidations.id,
  amount: commonValidations.amount,
  description: commonValidations.description,
  metadata: commonValidations.metadata
}).custom((value, helpers) => {
  // Ensure fromWalletId and toWalletId are different
  if (value.fromWalletId === value.toWalletId) {
    return helpers.error('any.invalid', { message: 'Cannot transfer to the same wallet' });
  }
  return value;
});

// ===========================================
// DEPOSIT/WITHDRAWAL VALIDATION SCHEMAS
// ===========================================

/**
 * Deposit validation
 */
export const depositSchema = Joi.object({
  walletId: commonValidations.id,
  amount: commonValidations.amount,
  paymentMethodId: commonValidations.id,
  description: commonValidations.description,
  metadata: commonValidations.metadata
});

/**
 * Withdrawal validation
 */
export const withdrawalSchema = Joi.object({
  walletId: commonValidations.id,
  amount: commonValidations.amount,
  paymentMethodId: commonValidations.id,
  description: commonValidations.description,
  metadata: commonValidations.metadata
});

// ===========================================
// PORTFOLIO VALIDATION SCHEMAS
// ===========================================

/**
 * Portfolio query validation
 */
export const portfolioQuerySchema = Joi.object({
  includeCurrency: Joi.array().items(
    Joi.string().valid(...Object.values(Currency))
  ).optional(),
  excludeCurrency: Joi.array().items(
    Joi.string().valid(...Object.values(Currency))
  ).optional(),
  includeUsdValue: Joi.boolean().default(false)
});

// ===========================================
// BALANCE VALIDATION SCHEMAS
// ===========================================

/**
 * Balance query validation
 */
export const balanceQuerySchema = Joi.object({
  walletId: commonValidations.id.optional(),
  userId: commonValidations.userId.optional(),
  currency: Joi.string().valid(...Object.values(Currency)).optional(),
  includeHistory: Joi.boolean().default(false)
}).or('walletId', 'userId'); // At least one must be provided

// ===========================================
// ADMIN VALIDATION SCHEMAS
// ===========================================

/**
 * Admin wallet adjustment validation
 */
export const adminAdjustmentSchema = Joi.object({
  walletId: commonValidations.id,
  amount: Joi.alternatives().try(
    Joi.number().precision(4), // Can be negative for deductions
    Joi.string().pattern(/^-?\d+(\.\d{1,4})?$/)
  ).required(),
  reason: Joi.string().min(10).max(500).required(),
  adminId: commonValidations.userId,
  metadata: commonValidations.metadata
});

/**
 * Admin transaction override validation
 */
export const adminTransactionOverrideSchema = Joi.object({
  transactionId: commonValidations.id,
  newStatus: Joi.string().valid(...Object.values(TransactionStatus)).required(),
  reason: Joi.string().min(10).max(500).required(),
  adminId: commonValidations.userId
});

// ===========================================
// ADDITIONAL TRANSACTION VALIDATION SCHEMAS
// ===========================================

/**
 * Deposit transaction validation (for transaction endpoints)
 */
export const depositTransactionSchema = Joi.object({
  walletId: commonValidations.id,
  amount: commonValidations.amount,
  sourceType: Joi.string().valid(...Object.values(SourceType)).required(),
  sourceId: Joi.string().max(100).optional(),
  description: commonValidations.description,
  metadata: commonValidations.metadata
});

/**
 * Withdrawal transaction validation (for transaction endpoints)
 */
export const withdrawalTransactionSchema = Joi.object({
  walletId: commonValidations.id,
  amount: commonValidations.amount,
  sourceType: Joi.string().valid(...Object.values(SourceType)).required(),
  sourceId: Joi.string().max(100).optional(),
  description: commonValidations.description,
  metadata: commonValidations.metadata
});

/**
 * Transfer between wallets validation
 */
export const transferSchema = Joi.object({
  fromWalletId: commonValidations.id,
  toWalletId: commonValidations.id,
  amount: commonValidations.amount,
  description: commonValidations.description,
  metadata: commonValidations.metadata
}).custom((value, helpers) => {
  // Ensure fromWalletId and toWalletId are different
  if (value.fromWalletId === value.toWalletId) {
    return helpers.error('any.invalid', { message: 'Cannot transfer to the same wallet' });
  }
  return value;
});

// ===========================================
// VALIDATION UTILITIES
// ===========================================

/**
 * Validate request body against schema
 */
export const validateBody = (schema: Joi.ObjectSchema) => {
  return (req: any, res: any, next: any) => {
    const { error, value } = schema.validate(req.body, {
      abortEarly: false,
      stripUnknown: true,
      convert: true
    });

    if (error) {
      const details = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message,
        value: detail.context?.value
      }));

      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Request validation failed',
          details
        },
        timestamp: new Date().toISOString()
      });
    }

    req.body = value;
    next();
  };
};

/**
 * Validate query parameters against schema
 */
export const validateQuery = (schema: Joi.ObjectSchema) => {
  return (req: any, res: any, next: any) => {
    const { error, value } = schema.validate(req.query, {
      abortEarly: false,
      stripUnknown: true,
      convert: true
    });

    if (error) {
      const details = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message,
        value: detail.context?.value
      }));

      return res.status(400).json({
        success: false,
        error: {
          code: 'QUERY_VALIDATION_ERROR',
          message: 'Query parameter validation failed',
          details
        },
        timestamp: new Date().toISOString()
      });
    }

    req.query = value;
    next();
  };
};

/**
 * Validate route parameters against schema
 */
export const validateParams = (schema: Joi.ObjectSchema) => {
  return (req: any, res: any, next: any) => {
    const { error, value } = schema.validate(req.params, {
      abortEarly: false,
      stripUnknown: true,
      convert: true
    });

    if (error) {
      const details = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message,
        value: detail.context?.value
      }));

      return res.status(400).json({
        success: false,
        error: {
          code: 'PARAMS_VALIDATION_ERROR',
          message: 'Route parameter validation failed',
          details
        },
        timestamp: new Date().toISOString()
      });
    }

    req.params = value;
    next();
  };
};