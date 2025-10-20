import { Request, Response, NextFunction } from 'express';
import { TransactionService } from '../services/transaction.service';
import { 
  CreateTransactionRequest, 
  TransactionHistoryQuery,
  TransactionType,
  TransactionStatus,
  SourceType,
  Currency 
} from '../types/wallet.types';
import { logger, loggerUtils } from '../utils/logger';
import { asyncHandler } from '../middleware/error.middleware';
import { Decimal } from 'decimal.js';

/**
 * Transaction Controller
 * HTTP request handlers for transaction operations
 */
export class TransactionController {
  private transactionService: TransactionService;

  constructor() {
    this.transactionService = new TransactionService();
  }

  // ===========================================
  // TRANSACTION PROCESSING ENDPOINTS
  // ===========================================

  /**
   * @swagger
   * /api/transactions:
   *   post:
   *     tags: [Transactions]
   *     summary: Process a new transaction
   *     description: Create and process a financial transaction with atomic operations
   *     security:
   *       - BearerAuth: []
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required: [walletId, transactionType, amount, currency, sourceType]
   *             properties:
   *               walletId:
   *                 type: string
   *                 example: "wallet_123"
   *               relatedWalletId:
   *                 type: string
   *                 nullable: true
   *                 example: "wallet_456"
   *               transactionType:
   *                 type: string
   *                 enum: [DEPOSIT, WITHDRAWAL, TRANSFER_OUT, TRANSFER_IN, PURCHASE, REFUND, POINTS_CONVERSION, FEE, ADJUSTMENT]
   *                 example: "DEPOSIT"
   *               amount:
   *                 type: number
   *                 format: decimal
   *                 example: 100.00
   *               currency:
   *                 type: string
   *                 enum: [USD, VND, EUR, GBP, JPY, BTC, ETH, USDC, USDT, POINTS, REWARDS]
   *                 example: "USD"
   *               sourceType:
   *                 type: string
   *                 enum: [STRIPE, PAYPAL, VNPAY, BANK_TRANSFER, WALLET_TRANSFER, PPOINT_SERVICE, NFT_SERVICE, ADMIN, SYSTEM]
   *                 example: "STRIPE"
   *               sourceId:
   *                 type: string
   *                 nullable: true
   *                 example: "pi_123456"
   *               description:
   *                 type: string
   *                 nullable: true
   *                 example: "Credit card deposit"
   *               metadata:
   *                 type: object
   *                 nullable: true
   *                 example: {}
   *     responses:
   *       201:
   *         description: Transaction processed successfully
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
   *                     transaction:
   *                       $ref: '#/components/schemas/WalletTransaction'
   *                     wallet:
   *                       type: object
   *                     balanceBefore:
   *                       type: string
   *                     balanceAfter:
   *                       type: string
   *       400:
   *         description: Validation error or insufficient balance
   *       404:
   *         description: Wallet not found
   */
  /**
   * Internal method for processing transactions
   */
  private async internalProcessTransaction(req: Request, res: Response): Promise<void> {
    const startTime = Date.now();
    const requestId = req.headers['x-request-id'] as string;
    const userId = (req as any).user?.userId || (req as any).user?.id;

    try {
      const request: CreateTransactionRequest = {
        ...req.body,
        processedBy: userId || 'system'
      };

      // Process transaction
      const result = await this.transactionService.processTransaction(request);

      // Log successful transaction
      loggerUtils.logTransaction(
        result.transaction.id,
        request.transactionType,
        result.transaction.amount.toNumber(),
        request.currency,
        'completed',
        userId,
        { requestId, responseTime: Date.now() - startTime }
      );

      res.status(201).json({
        success: true,
        data: {
          transaction: {
            id: result.transaction.id,
            walletId: result.transaction.walletId,
            relatedWalletId: result.transaction.relatedWalletId,
            transactionType: result.transaction.transactionType,
            amount: result.transaction.amount.toString(),
            balanceBefore: result.transaction.balanceBefore.toString(),
            balanceAfter: result.transaction.balanceAfter.toString(),
            currency: result.transaction.currency,
            status: result.transaction.status,
            sourceType: result.transaction.sourceType,
            sourceId: result.transaction.sourceId,
            description: result.transaction.description,
            metadata: result.transaction.metadata,
            processedBy: result.transaction.processedBy,
            processedAt: result.transaction.processedAt,
            createdAt: result.transaction.createdAt
          },
          wallet: {
            id: result.wallet.id,
            balance: result.wallet.balance.toString(),
            availableBalance: result.wallet.availableBalance.toString(),
            pendingBalance: result.wallet.pendingBalance.toString(),
            updatedAt: result.wallet.updatedAt
          },
          balanceBefore: result.balanceBefore.toString(),
          balanceAfter: result.balanceAfter.toString()
        },
        message: 'Transaction processed successfully',
        timestamp: new Date().toISOString(),
        requestId
      });

    } catch (error) {
      logger.error('Process transaction API error', {
        request: req.body,
        userId,
        error: error instanceof Error ? error.message : String(error),
        requestId,
        responseTime: Date.now() - startTime,
        category: 'TRANSACTION_API_ERROR'
      });
      throw error;
    }
  }

  /**
   * Public API endpoint for processing transactions
   */
  processTransaction = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    return this.internalProcessTransaction(req, res);
  });

  /**
   * @swagger
   * /api/transactions/{transactionId}:
   *   get:
   *     tags: [Transactions]
   *     summary: Get transaction by ID
   *     description: Retrieve transaction details by transaction ID
   *     security:
   *       - BearerAuth: []
   *     parameters:
   *       - in: path
   *         name: transactionId
   *         required: true
   *         schema:
   *           type: string
   *         description: Transaction ID
   *     responses:
   *       200:
   *         description: Transaction retrieved successfully
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/SuccessResponse'
   *       404:
   *         description: Transaction not found
   */
  getTransaction = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const startTime = Date.now();
    const requestId = req.headers['x-request-id'] as string;
    const userId: string | undefined = (req as any).user?.userId || (req as any).user?.id;
    const { transactionId } = req.params;

    try {
      const transaction = await (this.transactionService as any).getTransaction(transactionId, userId);

      res.json({
        success: true,
        data: {
          transaction: {
            id: transaction.id,
            walletId: transaction.walletId,
            relatedWalletId: transaction.relatedWalletId,
            transactionType: transaction.transactionType,
            amount: transaction.amount.toString(),
            balanceBefore: transaction.balanceBefore.toString(),
            balanceAfter: transaction.balanceAfter.toString(),
            currency: transaction.currency,
            status: transaction.status,
            sourceType: transaction.sourceType,
            sourceId: transaction.sourceId,
            description: transaction.description,
            metadata: transaction.metadata,
            processedBy: transaction.processedBy,
            processedAt: transaction.processedAt,
            createdAt: transaction.createdAt
          }
        },
        timestamp: new Date().toISOString(),
        requestId
      });

    } catch (error) {
      logger.error('Get transaction API error', {
        transactionId,
        userId,
        error: error instanceof Error ? error.message : String(error),
        requestId,
        responseTime: Date.now() - startTime,
        category: 'TRANSACTION_API_ERROR'
      });
      throw error;
    }
  });

  /**
   * @swagger
   * /api/transactions/history:
   *   get:
   *     tags: [Transactions]
   *     summary: Get transaction history
   *     description: Retrieve transaction history with filtering and pagination
   *     security:
   *       - BearerAuth: []
   *     parameters:
   *       - in: query
   *         name: walletId
   *         schema:
   *           type: string
   *         description: Filter by wallet ID
   *       - in: query
   *         name: userId
   *         schema:
   *           type: string
   *         description: Filter by user ID
   *       - in: query
   *         name: transactionType
   *         schema:
   *           type: string
   *         description: Filter by transaction type
   *       - in: query
   *         name: status
   *         schema:
   *           type: string
   *         description: Filter by status
   *       - in: query
   *         name: currency
   *         schema:
   *           type: string
   *         description: Filter by currency
   *       - in: query
   *         name: fromDate
   *         schema:
   *           type: string
   *           format: date-time
   *         description: Filter from date
   *       - in: query
   *         name: toDate
   *         schema:
   *           type: string
   *           format: date-time
   *         description: Filter to date
   *       - in: query
   *         name: minAmount
   *         schema:
   *           type: number
   *         description: Filter minimum amount
   *       - in: query
   *         name: maxAmount
   *         schema:
   *           type: number
   *         description: Filter maximum amount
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
   *           enum: [createdAt, amount, status, transactionType]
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
   *         description: Transaction history retrieved successfully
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
   *                     $ref: '#/components/schemas/WalletTransaction'
   *                 pagination:
   *                   type: object
   */
  getTransactionHistory = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const startTime = Date.now();
    const requestId = req.headers['x-request-id'] as string;
    const userId = (req as any).user?.userId || (req as any).user?.id;

    try {
      const {
        walletId,
        userId: filterUserId,
        transactionType,
        status,
        currency,
        fromDate,
        toDate,
        minAmount,
        maxAmount,
        page,
        limit,
        sortBy,
        sortOrder
      } = req.query as any;

      const query: TransactionHistoryQuery = {
        walletId,
        userId: filterUserId,
        transactionType: transactionType as TransactionType,
        status: status as TransactionStatus,
        currency: currency as Currency,
        ...(fromDate && { fromDate: new Date(fromDate) }),
        ...(toDate && { toDate: new Date(toDate) }),
        ...(minAmount && { minAmount: parseFloat(minAmount) }),
        ...(maxAmount && { maxAmount: parseFloat(maxAmount) }),
        sortBy: sortBy || 'createdAt',
        sortOrder: sortOrder || 'desc'
      };

      const result = await this.transactionService.getTransactionHistory(
        query,
        parseInt(page) || 1,
        parseInt(limit) || 20
      );

      // Format transaction data for response
      const formattedResult = {
        ...result,
        data: result.data.map(transaction => ({
          id: transaction.id,
          walletId: transaction.walletId,
          relatedWalletId: transaction.relatedWalletId,
          transactionType: transaction.transactionType,
          amount: transaction.amount.toString(),
          balanceBefore: transaction.balanceBefore.toString(),
          balanceAfter: transaction.balanceAfter.toString(),
          currency: transaction.currency,
          status: transaction.status,
          sourceType: transaction.sourceType,
          sourceId: transaction.sourceId,
          description: transaction.description,
          metadata: transaction.metadata,
          processedBy: transaction.processedBy,
          processedAt: transaction.processedAt,
          createdAt: transaction.createdAt
        }))
      };

      res.json({
        ...formattedResult,
        requestId
      });

    } catch (error) {
      logger.error('Get transaction history API error', {
        query: req.query,
        userId,
        error: error instanceof Error ? error.message : String(error),
        requestId,
        responseTime: Date.now() - startTime,
        category: 'TRANSACTION_API_ERROR'
      });
      throw error;
    }
  });

  // ===========================================
  // CONVENIENCE ENDPOINTS
  // ===========================================

  /**
   * @swagger
   * /api/transactions/deposit:
   *   post:
   *     tags: [Transactions]
   *     summary: Process deposit transaction
   *     description: Convenient endpoint for deposit transactions
   *     security:
   *       - BearerAuth: []
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required: [walletId, amount, sourceType]
   *             properties:
   *               walletId:
   *                 type: string
   *               amount:
   *                 type: number
   *               sourceType:
   *                 type: string
   *               sourceId:
   *                 type: string
   *               description:
   *                 type: string
   *               metadata:
   *                 type: object
   *     responses:
   *       201:
   *         description: Deposit processed successfully
   */
  processDeposit = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const userId = (req as any).user?.userId || (req as any).user?.id;
    const { walletId, amount, sourceType, sourceId, description, metadata } = req.body;

    // Get wallet to determine currency
    const wallet = await this.transactionService.getWallet(walletId, userId);

    const transactionRequest: CreateTransactionRequest = {
      walletId,
      transactionType: TransactionType.DEPOSIT,
      amount,
      currency: wallet.currency,
      sourceType,
      sourceId,
      description: description || 'Deposit transaction',
      metadata,
      processedBy: userId
    };

    req.body = transactionRequest;
    return this.internalProcessTransaction(req, res);
  });

  /**
   * @swagger
   * /api/transactions/withdrawal:
   *   post:
   *     tags: [Transactions]
   *     summary: Process withdrawal transaction
   *     description: Convenient endpoint for withdrawal transactions
   *     security:
   *       - BearerAuth: []
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required: [walletId, amount, sourceType]
   *             properties:
   *               walletId:
   *                 type: string
   *               amount:
   *                 type: number
   *               sourceType:
   *                 type: string
   *               sourceId:
   *                 type: string
   *               description:
   *                 type: string
   *               metadata:
   *                 type: object
   *     responses:
   *       201:
   *         description: Withdrawal processed successfully
   */
  processWithdrawal = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const userId = (req as any).user?.userId || (req as any).user?.id;
    const { walletId, amount, sourceType, sourceId, description, metadata } = req.body;

    // Get wallet to determine currency
    const wallet = await this.transactionService.getWallet(walletId, userId);

    const transactionRequest: CreateTransactionRequest = {
      walletId,
      transactionType: TransactionType.WITHDRAWAL,
      amount,
      currency: wallet.currency,
      sourceType,
      sourceId,
      description: description || 'Withdrawal transaction',
      metadata,
      processedBy: userId
    };

    req.body = transactionRequest;
    return this.internalProcessTransaction(req, res);
  });

  /**
   * @swagger
   * /api/transactions/transfer:
   *   post:
   *     tags: [Transactions]
   *     summary: Process wallet transfer
   *     description: Transfer funds between wallets
   *     security:
   *       - BearerAuth: []
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required: [fromWalletId, toWalletId, amount]
   *             properties:
   *               fromWalletId:
   *                 type: string
   *               toWalletId:
   *                 type: string
   *               amount:
   *                 type: number
   *               description:
   *                 type: string
   *               metadata:
   *                 type: object
   *     responses:
   *       201:
   *         description: Transfer processed successfully
   */
  processTransfer = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const userId = (req as any).user?.userId || (req as any).user?.id;
    const { fromWalletId, toWalletId, amount, description, metadata } = req.body;

    // Get source wallet to determine currency
    const fromWallet = await this.transactionService.getWallet(fromWalletId, userId);

    const transactionRequest: CreateTransactionRequest = {
      walletId: fromWalletId,
      relatedWalletId: toWalletId,
      transactionType: TransactionType.TRANSFER_OUT,
      amount,
      currency: fromWallet.currency,
      sourceType: SourceType.WALLET_TRANSFER,
      description: description || 'Wallet transfer',
      metadata,
      processedBy: userId
    };

    req.body = transactionRequest;
    return this.internalProcessTransaction(req, res);
  });

  // ===========================================
  // ADMIN ENDPOINTS
  // ===========================================

  /**
   * @swagger
   * /api/transactions/admin/adjust-balance:
   *   post:
   *     tags: [Transactions]
   *     summary: Admin balance adjustment
   *     description: Adjust wallet balance (admin only)
   *     security:
   *       - BearerAuth: []
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required: [walletId, amount, reason]
   *             properties:
   *               walletId:
   *                 type: string
   *               amount:
   *                 type: number
   *                 description: Can be positive or negative
   *               reason:
   *                 type: string
   *                 minLength: 10
   *     responses:
   *       201:
   *         description: Balance adjustment processed successfully
   *       403:
   *         description: Admin access required
   */
  adjustBalance = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const startTime = Date.now();
    const requestId = req.headers['x-request-id'] as string;
    const adminId = (req as any).user?.userId || (req as any).user?.id;
    const { walletId, amount, reason } = req.body;

    try {
      // TODO: Add admin role validation

      const result = await this.transactionService.adjustBalance(
        walletId,
        new Decimal(amount.toString()),
        reason,
        adminId
      );

      res.status(201).json({
        success: true,
        data: {
          transaction: {
            id: result.transaction.id,
            walletId: result.transaction.walletId,
            transactionType: result.transaction.transactionType,
            amount: result.transaction.amount.toString(),
            balanceBefore: result.transaction.balanceBefore.toString(),
            balanceAfter: result.transaction.balanceAfter.toString(),
            currency: result.transaction.currency,
            status: result.transaction.status,
            description: result.transaction.description,
            processedBy: result.transaction.processedBy,
            processedAt: result.transaction.processedAt,
            createdAt: result.transaction.createdAt
          },
          wallet: {
            id: result.wallet.id,
            balance: result.wallet.balance.toString(),
            availableBalance: result.wallet.availableBalance.toString(),
            pendingBalance: result.wallet.pendingBalance.toString(),
            updatedAt: result.wallet.updatedAt
          },
          adjustment: {
            amount: amount.toString(),
            reason,
            adminId
          }
        },
        message: 'Balance adjustment processed successfully',
        timestamp: new Date().toISOString(),
        requestId
      });

    } catch (error) {
      logger.error('Balance adjustment API error', {
        walletId,
        amount,
        reason,
        adminId,
        error: error instanceof Error ? error.message : String(error),
        requestId,
        responseTime: Date.now() - startTime,
        category: 'BALANCE_ADJUSTMENT_API_ERROR'
      });
      throw error;
    }
  });

  // ===========================================
  // UTILITY METHODS
  // ===========================================

  /**
   * Health check for transaction controller
   */
  health = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    try {
      res.json({
        success: true,
        message: 'Transaction controller is healthy',
        status: 'operational',
        features: ['transaction-processing', 'balance-updates', 'transfer-operations'],
        supportedTypes: Object.values(TransactionType),
        supportedSources: Object.values(SourceType),
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Transaction controller health check failed',
        error: error instanceof Error ? error.message : String(error),
        timestamp: new Date().toISOString()
      });
    }
  });
}