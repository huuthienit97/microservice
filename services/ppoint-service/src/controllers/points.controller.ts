/**
 * Points Controller
 * 
 * Handles HTTP requests for points management endpoints
 */

import { Response, NextFunction } from 'express';
import { pointsService } from '../services/points.service';
import { AuthenticatedRequest, getUserId } from '../middleware/auth.middleware';
import { logger } from '../utils/logger';
import { ValidationError } from '../middleware/error.middleware';
import { POINTS_CONSTANTS } from '../config';

/**
 * Response helper functions
 */
const sendSuccess = (res: Response, data: any, message?: string, statusCode: number = 200) => {
  res.status(statusCode).json({
    success: true,
    data,
    message,
    timestamp: new Date().toISOString()
  });
};

/**
 * Points Controller Class
 */
export class PointsController {
  /**
   * Get user points balance
   * GET /api/points/balance
   */
  async getBalance(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = getUserId(req);
      const organizationId = req.user?.organizationId;

      const balance = await pointsService.getUserPointsBalance(userId, organizationId);

      // Convert BigInt to numbers for JSON serialization
      const serializedBalance = {
        ...balance,
        totalPoints: Number(balance.totalPoints),
        availablePoints: Number(balance.availablePoints),
        spentPoints: Number(balance.spentPoints),  
        pendingPoints: Number(balance.pendingPoints)
      };

      sendSuccess(res, serializedBalance, 'Points balance retrieved successfully');

    } catch (error) {
      next(error);
    }
  }

  /**
   * Get points transaction history
   * GET /api/points/history
   */
  async getHistory(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = getUserId(req);
      const organizationId = req.user?.organizationId;

      // Parse query parameters
      const limit = Math.min(parseInt(req.query.limit as string) || 20, 100);
      const offset = parseInt(req.query.offset as string) || 0;
      const transactionType = req.query.transactionType as string;
      const sourceType = req.query.sourceType as string;
      
      let startDate: Date | undefined;
      let endDate: Date | undefined;

      if (req.query.startDate) {
        startDate = new Date(req.query.startDate as string);
        if (isNaN(startDate.getTime())) {
          throw new ValidationError('Invalid start date format');
        }
      }

      if (req.query.endDate) {
        endDate = new Date(req.query.endDate as string);
        if (isNaN(endDate.getTime())) {
          throw new ValidationError('Invalid end date format');
        }
      }

      const history = await pointsService.getTransactionHistory({
        userId,
        ...(organizationId && { organizationId }),
        transactionType,
        sourceType,
        ...(startDate && { startDate }),
        ...(endDate && { endDate }),
        limit,
        offset
      });

      // Convert BigInt fields to numbers
      const serializedTransactions = history.transactions.map(transaction => ({
        ...transaction,
        balanceBefore: transaction.balanceBefore ? Number(transaction.balanceBefore) : null,
        balanceAfter: transaction.balanceAfter ? Number(transaction.balanceAfter) : null
      }));

      sendSuccess(res, {
        ...history,
        transactions: serializedTransactions,
        pagination: {
          limit,
          offset,
          total: history.total,
          hasMore: history.hasMore
        }
      }, 'Transaction history retrieved successfully');

    } catch (error) {
      next(error);
    }
  }

  /**
   * Get points summary (balance + recent transactions + monthly stats)
   * GET /api/points/summary
   */
  async getSummary(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = getUserId(req);
      const organizationId = req.user?.organizationId;

      const summary = await pointsService.getPointsSummary(userId, organizationId);

      // Serialize BigInt fields
      const serializedSummary = {
        balance: {
          ...summary.balance,
          totalPoints: Number(summary.balance.totalPoints),
          availablePoints: Number(summary.balance.availablePoints),
          spentPoints: Number(summary.balance.spentPoints),
          pendingPoints: Number(summary.balance.pendingPoints)
        },
        recentTransactions: summary.recentTransactions.map(transaction => ({
          ...transaction,
          balanceBefore: transaction.balanceBefore ? Number(transaction.balanceBefore) : null,
          balanceAfter: transaction.balanceAfter ? Number(transaction.balanceAfter) : null
        })),
        monthlyEarned: summary.monthlyEarned,
        monthlySpent: summary.monthlySpent
      };

      sendSuccess(res, serializedSummary, 'Points summary retrieved successfully');

    } catch (error) {
      next(error);
    }
  }

  /**
   * Transfer points to another user (Admin only)
   * POST /api/points/transfer
   */
  async transferPoints(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const fromUserId = getUserId(req);
      const { toUserId, amount, description } = req.body;

      // Validate request body
      if (!toUserId) {
        throw new ValidationError('Recipient user ID is required');
      }

      if (!amount || amount <= 0) {
        throw new ValidationError('Transfer amount must be positive');
      }

      if (amount > POINTS_CONSTANTS.MAX_TASK_POINTS) {
        throw new ValidationError(`Transfer amount cannot exceed ${POINTS_CONSTANTS.MAX_TASK_POINTS}`);
      }

      const result = await pointsService.transferPoints({
        fromUserId,
        toUserId,
        amount,
        description,
        ...(req.user?.organizationId && { organizationId: req.user.organizationId }),
        processedBy: fromUserId
      });

      // Serialize BigInt fields
      const serializedResult = {
        fromTransaction: {
          ...result.fromTransaction,
          balanceBefore: result.fromTransaction.balanceBefore ? Number(result.fromTransaction.balanceBefore) : null,
          balanceAfter: result.fromTransaction.balanceAfter ? Number(result.fromTransaction.balanceAfter) : null
        },
        toTransaction: {
          ...result.toTransaction,
          balanceBefore: result.toTransaction.balanceBefore ? Number(result.toTransaction.balanceBefore) : null,
          balanceAfter: result.toTransaction.balanceAfter ? Number(result.toTransaction.balanceAfter) : null
        }
      };

      sendSuccess(res, serializedResult, 'Points transferred successfully', 201);

    } catch (error) {
      next(error);
    }
  }

  /**
   * Admin: Add points to user (Admin only)
   * POST /api/points/admin/add
   */
  async adminAddPoints(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const adminUserId = getUserId(req);
      const { userId, amount, description, transactionType = 'bonus' } = req.body;

      // Validate request body
      if (!userId) {
        throw new ValidationError('User ID is required');
      }

      if (!amount || amount <= 0) {
        throw new ValidationError('Amount must be positive');
      }

      if (amount > POINTS_CONSTANTS.MAX_TASK_POINTS) {
        throw new ValidationError(`Amount cannot exceed ${POINTS_CONSTANTS.MAX_TASK_POINTS}`);
      }

      const transaction = await pointsService.processTransaction({
        userId,
        transactionType,
        amount,
        sourceType: POINTS_CONSTANTS.SOURCE_TYPES.ADMIN,
        description: description || `Admin adjustment by ${req.user?.email}`,
        ...(req.user?.organizationId && { organizationId: req.user.organizationId }),
        processedBy: adminUserId
      });

      // Serialize BigInt fields
      const serializedTransaction = {
        ...transaction,
        balanceBefore: transaction.balanceBefore ? Number(transaction.balanceBefore) : null,
        balanceAfter: transaction.balanceAfter ? Number(transaction.balanceAfter) : null
      };

      logger.info('Admin points adjustment', {
        adminUserId,
        targetUserId: userId,
        amount,
        transactionType,
        transactionId: transaction.id
      });

      sendSuccess(res, serializedTransaction, 'Points added successfully', 201);

    } catch (error) {
      next(error);
    }
  }

  /**
   * Admin: Deduct points from user (Admin only)
   * POST /api/points/admin/deduct
   */
  async adminDeductPoints(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const adminUserId = getUserId(req);
      const { userId, amount, description } = req.body;

      // Validate request body
      if (!userId) {
        throw new ValidationError('User ID is required');
      }

      if (!amount || amount <= 0) {
        throw new ValidationError('Amount must be positive');
      }

      const transaction = await pointsService.processTransaction({
        userId,
        transactionType: POINTS_CONSTANTS.TRANSACTION_TYPES.PENALTY,
        amount,
        sourceType: POINTS_CONSTANTS.SOURCE_TYPES.ADMIN,
        description: description || `Admin penalty by ${req.user?.email}`,
        ...(req.user?.organizationId && { organizationId: req.user.organizationId }),
        processedBy: adminUserId
      });

      // Serialize BigInt fields
      const serializedTransaction = {
        ...transaction,
        balanceBefore: transaction.balanceBefore ? Number(transaction.balanceBefore) : null,
        balanceAfter: transaction.balanceAfter ? Number(transaction.balanceAfter) : null
      };

      logger.info('Admin points deduction', {
        adminUserId,
        targetUserId: userId,
        amount,
        transactionId: transaction.id
      });

      sendSuccess(res, serializedTransaction, 'Points deducted successfully', 201);

    } catch (error) {
      next(error);
    }
  }

  /**
   * Get user balance by admin (Admin only)
   * GET /api/points/admin/balance/:userId
   */
  async adminGetUserBalance(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId } = req.params;
      const organizationId = req.user?.organizationId;

      if (!userId) {
        throw new ValidationError('User ID is required');
      }

      const balance = await pointsService.getUserPointsBalance(userId, organizationId);

      // Convert BigInt to numbers for JSON serialization
      const serializedBalance = {
        ...balance,
        totalPoints: Number(balance.totalPoints),
        availablePoints: Number(balance.availablePoints),
        spentPoints: Number(balance.spentPoints),  
        pendingPoints: Number(balance.pendingPoints)
      };

      sendSuccess(res, serializedBalance, 'User points balance retrieved successfully');

    } catch (error) {
      next(error);
    }
  }

  /**
   * Get available transaction types and source types
   * GET /api/points/types
   */
  async getTransactionTypes(_req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const types = {
        transactionTypes: Object.values(POINTS_CONSTANTS.TRANSACTION_TYPES),
        sourceTypes: Object.values(POINTS_CONSTANTS.SOURCE_TYPES),
        limits: {
          minDailyPoints: POINTS_CONSTANTS.MIN_DAILY_POINTS,
          maxDailyPoints: POINTS_CONSTANTS.MAX_DAILY_POINTS,
          minTaskPoints: POINTS_CONSTANTS.MIN_TASK_POINTS,
          maxTaskPoints: POINTS_CONSTANTS.MAX_TASK_POINTS
        }
      };

      sendSuccess(res, types, 'Transaction types retrieved successfully');

    } catch (error) {
      next(error);
    }
  }
}

// Export controller instance
export const pointsController = new PointsController();
export default pointsController;