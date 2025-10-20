import { Router } from 'express';
import Joi from 'joi';
import { TransactionController } from '../controllers/transaction.controller';
import { 
  validateBody, 
  validateQuery, 
  validateParams,
  createTransactionSchema,
  transactionQuerySchema,
  transactionIdSchema,
  transferSchema,
  depositTransactionSchema,
  withdrawalTransactionSchema,
  adminAdjustmentSchema,
  commonValidations
} from '../validators/wallet.validators';
import { rateLimitMiddleware, readOnlyRateLimit, strictRateLimitMiddleware, highValueTransactionRateLimit } from '../middleware/rateLimit.middleware';

/**
 * Transaction Routes
 * API routes for transaction processing operations
 */

const router = Router();
const transactionController = new TransactionController();

// Apply general rate limiting to all transaction routes
router.use(rateLimitMiddleware);

// ===========================================
// HEALTH CHECK ROUTE (Must be first!)
// ===========================================

/**
 * GET /api/transactions/health
 * Transaction controller health check
 */
router.get('/health', transactionController.health);

// ===========================================
// TRANSACTION PROCESSING ROUTES
// ===========================================

/**
 * POST /api/transactions
 * Process a new transaction
 */
router.post(
  '/',
  strictRateLimitMiddleware, // Strict limits for transaction processing
  validateBody(createTransactionSchema),
  transactionController.processTransaction
);

/**
 * GET /api/transactions/history
 * Get transaction history with filtering
 * Note: This must come before /:transactionId to avoid route conflicts
 */
router.get(
  '/history',
  readOnlyRateLimit,
  validateQuery(transactionQuerySchema),
  transactionController.getTransactionHistory
);

/**
 * GET /api/transactions/:transactionId
 * Get transaction by ID
 */
router.get(
  '/:transactionId',
  readOnlyRateLimit,
  validateParams(transactionIdSchema),
  transactionController.getTransaction
);

// ===========================================
// CONVENIENCE TRANSACTION ROUTES
// ===========================================

/**
 * POST /api/transactions/deposit
 * Process deposit transaction
 */
router.post(
  '/deposit',
  strictRateLimitMiddleware,
  validateBody(depositTransactionSchema),
  transactionController.processDeposit
);

/**
 * POST /api/transactions/withdrawal  
 * Process withdrawal transaction
 */
router.post(
  '/withdrawal',
  strictRateLimitMiddleware,
  validateBody(withdrawalTransactionSchema),
  transactionController.processWithdrawal
);

/**
 * POST /api/transactions/transfer
 * Process wallet transfer
 */
router.post(
  '/transfer',
  strictRateLimitMiddleware,
  validateBody(transferSchema),
  transactionController.processTransfer
);

// ===========================================
// ADMIN ROUTES
// ===========================================

/**
 * POST /api/transactions/admin/adjust-balance
 * Admin balance adjustment
 */
router.post(
  '/admin/adjust-balance',
  highValueTransactionRateLimit, // Very strict limits for admin operations
  validateBody(adminAdjustmentSchema),
  // TODO: Add admin role middleware
  transactionController.adjustBalance
);

export default router;