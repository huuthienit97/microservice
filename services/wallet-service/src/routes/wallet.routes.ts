import { Router } from 'express';
import Joi from 'joi';
import { WalletController } from '../controllers/wallet.controller';
import { 
  validateBody, 
  validateQuery, 
  validateParams,
  createWalletSchema,
  updateWalletSchema,
  walletQuerySchema,
  walletIdSchema,
  balanceQuerySchema,
  portfolioQuerySchema,
  commonValidations
} from '../validators/wallet.validators';
import { rateLimitMiddleware, readOnlyRateLimit, strictRateLimitMiddleware } from '../middleware/rateLimit.middleware';

/**
 * Wallet Routes
 * API routes for wallet management operations
 */

const router = Router();
const walletController = new WalletController();

// Apply general rate limiting to all wallet routes
router.use(rateLimitMiddleware);

// ===========================================
// HEALTH CHECK ROUTE (Must be first!)
// ===========================================

/**
 * GET /api/wallets/health
 * Wallet controller health check
 */
router.get('/health', walletController.health);

// ===========================================
// WALLET CRUD ROUTES
// ===========================================

/**
 * POST /api/wallets
 * Create a new wallet
 */
router.post(
  '/',
  strictRateLimitMiddleware, // Stricter limits for write operations
  validateBody(createWalletSchema),
  walletController.createWallet
);

/**
 * GET /api/wallets
 * Get wallets with filtering and pagination
 */
router.get(
  '/',
  readOnlyRateLimit, // More permissive for read operations
  validateQuery(walletQuerySchema),
  walletController.getWallets
);

/**
 * GET /api/wallets/:walletId
 * Get wallet by ID
 */
router.get(
  '/:walletId',
  readOnlyRateLimit,
  validateParams(walletIdSchema),
  walletController.getWallet
);

/**
 * PUT /api/wallets/:walletId
 * Update wallet
 */
router.put(
  '/:walletId',
  strictRateLimitMiddleware,
  validateParams(walletIdSchema),
  validateBody(updateWalletSchema),
  walletController.updateWallet
);

/**
 * DELETE /api/wallets/:walletId
 * Soft delete wallet
 */
router.delete(
  '/:walletId',
  strictRateLimitMiddleware,
  validateParams(walletIdSchema),
  walletController.deleteWallet
);

// ===========================================
// BALANCE ROUTES
// ===========================================

/**
 * GET /api/wallets/:walletId/balance
 * Get wallet balance
 */
router.get(
  '/:walletId/balance',
  readOnlyRateLimit,
  validateParams(walletIdSchema),
  walletController.getBalance
);

// ===========================================
// PORTFOLIO ROUTES
// ===========================================

/**
 * GET /api/wallets/portfolio/:userId
 * Get user portfolio (all wallets)
 */
router.get(
  '/portfolio/:userId',
  readOnlyRateLimit,
  validateParams(Joi.object({ userId: commonValidations.userId })),
  validateQuery(portfolioQuerySchema),
  walletController.getPortfolio
);

// Health check route moved to top to avoid conflicts

export default router;