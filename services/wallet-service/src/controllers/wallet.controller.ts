import { Request, Response, NextFunction } from 'express';
import { WalletService } from '../services/wallet.service';
import { 
  CreateWalletRequest, 
  UpdateWalletRequest, 
  WalletQueryFilters,
  Currency,
  WalletType 
} from '../types/wallet.types';
import { logger, loggerUtils } from '../utils/logger';
import { asyncHandler } from '../middleware/error.middleware';

/**
 * Wallet Controller
 * HTTP request handlers for wallet operations
 */
export class WalletController {
  private walletService: WalletService;

  constructor() {
    this.walletService = new WalletService();
  }

  // ===========================================
  // WALLET CRUD ENDPOINTS
  // ===========================================

  /**
   * @swagger
   * /api/wallets:
   *   post:
   *     tags: [Wallets]
   *     summary: Create a new wallet
   *     description: Create a new multi-currency wallet for a user
   *     security:
   *       - BearerAuth: []
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required: [userId, walletType, currency]
   *             properties:
   *               userId:
   *                 type: string
   *                 example: "user_123"
   *               organizationId:
   *                 type: string
   *                 nullable: true
   *                 example: "org_456"
   *               walletType:
   *                 type: string
   *                 enum: [personal, organization, system]
   *                 example: "personal"
   *               currency:
   *                 type: string
   *                 enum: [USD, VND, EUR, GBP, JPY, BTC, ETH, USDC, USDT, POINTS, REWARDS]
   *                 example: "USD"
   *               isDefault:
   *                 type: boolean
   *                 default: false
   *               metadata:
   *                 type: object
   *                 example: {}
   *     responses:
   *       201:
   *         description: Wallet created successfully
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/SuccessResponse'
   *       400:
   *         description: Validation error
   *       409:
   *         description: Wallet already exists
   */
  createWallet = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const startTime = Date.now();
    const requestId = req.headers['x-request-id'] as string;
    const userId = (req as any).user?.userId || (req as any).user?.id;

    try {
      const request: CreateWalletRequest = req.body;
      
      // Create wallet
      const wallet = await this.walletService.createWallet(request);

      // Log successful creation
      loggerUtils.logWallet(
        wallet.id,
        'CREATE_API',
        request.userId,
        request.currency,
        0,
        0,
        0,
        { requestId, responseTime: Date.now() - startTime }
      );

      res.status(201).json({
        success: true,
        data: {
          wallet: {
            id: wallet.id,
            userId: wallet.userId,
            organizationId: wallet.organizationId,
            walletType: wallet.walletType,
            currency: wallet.currency,
            balance: wallet.balance.toString(),
            availableBalance: wallet.availableBalance.toString(),
            pendingBalance: wallet.pendingBalance.toString(),
            isActive: wallet.isActive,
            isDefault: wallet.isDefault,
            metadata: wallet.metadata,
            createdAt: wallet.createdAt,
            updatedAt: wallet.updatedAt
          }
        },
        message: 'Wallet created successfully',
        timestamp: new Date().toISOString(),
        requestId
      });

    } catch (error) {
      logger.error('Create wallet API error', {
        request: req.body,
        userId,
        error: error.message,
        requestId,
        responseTime: Date.now() - startTime,
        category: 'WALLET_API_ERROR'
      });
      throw error;
    }
  });

  /**
   * @swagger
   * /api/wallets/{walletId}:
   *   get:
   *     tags: [Wallets]
   *     summary: Get wallet by ID
   *     description: Retrieve wallet details by wallet ID
   *     security:
   *       - BearerAuth: []
   *     parameters:
   *       - in: path
   *         name: walletId
   *         required: true
   *         schema:
   *           type: string
   *         description: Wallet ID
   *     responses:
   *       200:
   *         description: Wallet retrieved successfully
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/SuccessResponse'
   *       404:
   *         description: Wallet not found
   */
  getWallet = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const startTime = Date.now();
    const requestId = req.headers['x-request-id'] as string;
    const userId = (req as any).user?.userId || (req as any).user?.id;
    const { walletId } = req.params;

    try {
      const wallet = await this.walletService.getWallet(walletId, userId);

      res.json({
        success: true,
        data: {
          wallet: {
            id: wallet.id,
            userId: wallet.userId,
            organizationId: wallet.organizationId,
            walletType: wallet.walletType,
            currency: wallet.currency,
            balance: wallet.balance.toString(),
            availableBalance: wallet.availableBalance.toString(),
            pendingBalance: wallet.pendingBalance.toString(),
            isActive: wallet.isActive,
            isDefault: wallet.isDefault,
            metadata: wallet.metadata,
            createdAt: wallet.createdAt,
            updatedAt: wallet.updatedAt
          }
        },
        timestamp: new Date().toISOString(),
        requestId
      });

    } catch (error) {
      logger.error('Get wallet API error', {
        walletId,
        userId,
        error: error.message,
        requestId,
        responseTime: Date.now() - startTime,
        category: 'WALLET_API_ERROR'
      });
      throw error;
    }
  });

  /**
   * @swagger
   * /api/wallets:
   *   get:
   *     tags: [Wallets]
   *     summary: Get wallets with filtering
   *     description: Retrieve wallets with optional filtering and pagination
   *     security:
   *       - BearerAuth: []
   *     parameters:
   *       - in: query
   *         name: userId
   *         schema:
   *           type: string
   *         description: Filter by user ID
   *       - in: query
   *         name: organizationId
   *         schema:
   *           type: string
   *         description: Filter by organization ID
   *       - in: query
   *         name: walletType
   *         schema:
   *           type: string
   *           enum: [personal, organization, system]
   *         description: Filter by wallet type
   *       - in: query
   *         name: currency
   *         schema:
   *           type: string
   *         description: Filter by currency
   *       - in: query
   *         name: isActive
   *         schema:
   *           type: boolean
   *         description: Filter by active status
   *       - in: query
   *         name: isDefault
   *         schema:
   *           type: boolean
   *         description: Filter by default status
   *       - in: query
   *         name: page
   *         schema:
   *           type: integer
   *           minimum: 1
   *           default: 1
   *         description: Page number
   *       - in: query
   *         name: limit
   *         schema:
   *           type: integer
   *           minimum: 1
   *           maximum: 100
   *           default: 20
   *         description: Items per page
   *       - in: query
   *         name: sortBy
   *         schema:
   *           type: string
   *           enum: [createdAt, currency, balance, walletType]
   *           default: createdAt
   *         description: Sort by field
   *       - in: query
   *         name: sortOrder
   *         schema:
   *           type: string
   *           enum: [asc, desc]
   *           default: desc
   *         description: Sort order
   *     responses:
   *       200:
   *         description: Wallets retrieved successfully
   *         content:
   *           application/json:
   *             schema:
   *               type: object
   *               properties:
   *                 success:
   *                   type: boolean
   *                 data:
   *                   type: array
   *                   items:
   *                     $ref: '#/components/schemas/Wallet'
   *                 pagination:
   *                   type: object
   */
  getWallets = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const startTime = Date.now();
    const requestId = req.headers['x-request-id'] as string;
    const userId = (req as any).user?.userId || (req as any).user?.id;

    try {
      const {
        userId: filterUserId,
        organizationId,
        walletType,
        currency,
        isActive,
        isDefault,
        page,
        limit,
        sortBy,
        sortOrder
      } = req.query as any;

      const filters: WalletQueryFilters = {
        userId: filterUserId,
        organizationId,
        walletType: walletType as WalletType,
        currency: currency as Currency,
        isActive: isActive !== undefined ? isActive === 'true' : undefined,
        isDefault: isDefault !== undefined ? isDefault === 'true' : undefined
      };

      const result = await this.walletService.getWallets(
        filters,
        parseInt(page) || 1,
        parseInt(limit) || 20,
        sortBy || 'createdAt',
        sortOrder || 'desc'
      );

      // Format wallet data for response
      const formattedResult = {
        ...result,
        data: result.data.map(wallet => ({
          id: wallet.id,
          userId: wallet.userId,
          organizationId: wallet.organizationId,
          walletType: wallet.walletType,
          currency: wallet.currency,
          balance: wallet.balance.toString(),
          availableBalance: wallet.availableBalance.toString(),
          pendingBalance: wallet.pendingBalance.toString(),
          isActive: wallet.isActive,
          isDefault: wallet.isDefault,
          metadata: wallet.metadata,
          createdAt: wallet.createdAt,
          updatedAt: wallet.updatedAt
        }))
      };

      res.json({
        ...formattedResult,
        requestId
      });

    } catch (error) {
      logger.error('Get wallets API error', {
        query: req.query,
        userId,
        error: error.message,
        requestId,
        responseTime: Date.now() - startTime,
        category: 'WALLET_API_ERROR'
      });
      throw error;
    }
  });

  /**
   * @swagger
   * /api/wallets/{walletId}:
   *   put:
   *     tags: [Wallets]
   *     summary: Update wallet
   *     description: Update wallet properties
   *     security:
   *       - BearerAuth: []
   *     parameters:
   *       - in: path
   *         name: walletId
   *         required: true
   *         schema:
   *           type: string
   *         description: Wallet ID
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             properties:
   *               isActive:
   *                 type: boolean
   *               isDefault:
   *                 type: boolean
   *               metadata:
   *                 type: object
   *     responses:
   *       200:
   *         description: Wallet updated successfully
   *       404:
   *         description: Wallet not found
   */
  updateWallet = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const startTime = Date.now();
    const requestId = req.headers['x-request-id'] as string;
    const userId = (req as any).user?.userId || (req as any).user?.id;
    const { walletId } = req.params;

    try {
      const request: UpdateWalletRequest = req.body;
      
      const wallet = await this.walletService.updateWallet(walletId, request, userId);

      res.json({
        success: true,
        data: {
          wallet: {
            id: wallet.id,
            userId: wallet.userId,
            organizationId: wallet.organizationId,
            walletType: wallet.walletType,
            currency: wallet.currency,
            balance: wallet.balance.toString(),
            availableBalance: wallet.availableBalance.toString(),
            pendingBalance: wallet.pendingBalance.toString(),
            isActive: wallet.isActive,
            isDefault: wallet.isDefault,
            metadata: wallet.metadata,
            createdAt: wallet.createdAt,
            updatedAt: wallet.updatedAt
          }
        },
        message: 'Wallet updated successfully',
        timestamp: new Date().toISOString(),
        requestId
      });

    } catch (error) {
      logger.error('Update wallet API error', {
        walletId,
        request: req.body,
        userId,
        error: error.message,
        requestId,
        responseTime: Date.now() - startTime,
        category: 'WALLET_API_ERROR'
      });
      throw error;
    }
  });

  /**
   * @swagger
   * /api/wallets/{walletId}:
   *   delete:
   *     tags: [Wallets]
   *     summary: Delete wallet
   *     description: Soft delete (deactivate) a wallet
   *     security:
   *       - BearerAuth: []
   *     parameters:
   *       - in: path
   *         name: walletId
   *         required: true
   *         schema:
   *           type: string
   *         description: Wallet ID
   *     responses:
   *       200:
   *         description: Wallet deleted successfully
   *       400:
   *         description: Cannot delete wallet with balance
   *       404:
   *         description: Wallet not found
   */
  deleteWallet = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const startTime = Date.now();
    const requestId = req.headers['x-request-id'] as string;
    const userId = (req as any).user?.userId || (req as any).user?.id;
    const { walletId } = req.params;

    try {
      await this.walletService.deleteWallet(walletId, userId);

      res.json({
        success: true,
        message: 'Wallet deleted successfully',
        timestamp: new Date().toISOString(),
        requestId
      });

    } catch (error) {
      logger.error('Delete wallet API error', {
        walletId,
        userId,
        error: error.message,
        requestId,
        responseTime: Date.now() - startTime,
        category: 'WALLET_API_ERROR'
      });
      throw error;
    }
  });

  // ===========================================
  // BALANCE ENDPOINTS
  // ===========================================

  /**
   * @swagger
   * /api/wallets/{walletId}/balance:
   *   get:
   *     tags: [Wallets]
   *     summary: Get wallet balance
   *     description: Get detailed balance information for a wallet
   *     security:
   *       - BearerAuth: []
   *     parameters:
   *       - in: path
   *         name: walletId
   *         required: true
   *         schema:
   *           type: string
   *         description: Wallet ID
   *     responses:
   *       200:
   *         description: Balance retrieved successfully
   *         content:
   *           application/json:
   *             schema:
   *               type: object
   *               properties:
   *                 success:
   *                   type: boolean
   *                 data:
   *                   type: object
   *                   properties:
   *                     totalBalance:
   *                       type: string
   *                     availableBalance:
   *                       type: string
   *                     pendingBalance:
   *                       type: string
   *                     currency:
   *                       type: string
   *                     lastUpdated:
   *                       type: string
   *                       format: date-time
   *       404:
   *         description: Wallet not found
   */
  getBalance = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const startTime = Date.now();
    const requestId = req.headers['x-request-id'] as string;
    const userId = (req as any).user?.userId || (req as any).user?.id;
    const { walletId } = req.params;

    try {
      const balance = await this.walletService.getBalance(walletId, userId);

      res.json({
        success: true,
        data: {
          totalBalance: balance.totalBalance.toString(),
          availableBalance: balance.availableBalance.toString(),
          pendingBalance: balance.pendingBalance.toString(),
          currency: balance.currency,
          lastUpdated: balance.lastUpdated
        },
        timestamp: new Date().toISOString(),
        requestId
      });

    } catch (error) {
      logger.error('Get balance API error', {
        walletId,
        userId,
        error: error.message,
        requestId,
        responseTime: Date.now() - startTime,
        category: 'BALANCE_API_ERROR'
      });
      throw error;
    }
  });

  /**
   * @swagger
   * /api/wallets/portfolio/{userId}:
   *   get:
   *     tags: [Wallets]
   *     summary: Get user portfolio
   *     description: Get all wallets and balances for a user
   *     security:
   *       - BearerAuth: []
   *     parameters:
   *       - in: path
   *         name: userId
   *         required: true
   *         schema:
   *           type: string
   *         description: User ID
   *       - in: query
   *         name: includeUsdValue
   *         schema:
   *           type: boolean
   *           default: false
   *         description: Include USD equivalent values
   *     responses:
   *       200:
   *         description: Portfolio retrieved successfully
   *         content:
   *           application/json:
   *             schema:
   *               type: object
   *               properties:
   *                 success:
   *                   type: boolean
   *                 data:
   *                   type: object
   *                   properties:
   *                     userId:
   *                       type: string
   *                     wallets:
   *                       type: array
   *                       items:
   *                         type: object
   *                     totalUsdValue:
   *                       type: string
   *                       nullable: true
   *                     lastUpdated:
   *                       type: string
   *                       format: date-time
   */
  getPortfolio = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const startTime = Date.now();
    const requestId = req.headers['x-request-id'] as string;
    const currentUserId = (req as any).user?.userId || (req as any).user?.id;
    const { userId } = req.params;
    const { includeUsdValue } = req.query;

    try {
      // Security: Users can only access their own portfolio (unless admin)
      // TODO: Add admin role check
      if (currentUserId !== userId) {
        throw new Error('Unauthorized access to portfolio');
      }

      const portfolio = await this.walletService.getPortfolio(
        userId, 
        includeUsdValue === 'true'
      );

      // Format portfolio for response
      const formattedPortfolio = {
        userId: portfolio.userId,
        wallets: portfolio.wallets.map(wallet => ({
          walletId: wallet.walletId,
          currency: wallet.currency,
          balance: wallet.balance.toString(),
          availableBalance: wallet.availableBalance.toString(),
          pendingBalance: wallet.pendingBalance.toString(),
          usdEquivalent: wallet.usdEquivalent?.toString() || null
        })),
        totalUsdValue: portfolio.totalUsdValue?.toString() || null,
        lastUpdated: portfolio.lastUpdated
      };

      res.json({
        success: true,
        data: formattedPortfolio,
        timestamp: new Date().toISOString(),
        requestId
      });

    } catch (error) {
      logger.error('Get portfolio API error', {
        userId,
        currentUserId,
        includeUsdValue,
        error: error.message,
        requestId,
        responseTime: Date.now() - startTime,
        category: 'PORTFOLIO_API_ERROR'
      });
      throw error;
    }
  });

  // ===========================================
  // UTILITY METHODS
  // ===========================================

  /**
   * Health check for wallet controller
   */
  health = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    try {
      // Simple health check without database
      res.json({
        success: true,
        message: 'Wallet controller is healthy',
        status: 'operational',
        features: ['wallet-crud', 'balance-tracking', 'multi-currency'],
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Wallet controller health check failed',
        error: error.message,
        timestamp: new Date().toISOString()
      });
    }
  });
}