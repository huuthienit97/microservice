/**
 * Points Management Service
 * 
 * Handles all points-related business logic including:
 * - Point balance management
 * - Transaction processing
 * - Points history
 * - Point transfers and adjustments
 */

import { PrismaClient } from '../../prisma/generated/client';
import { logger, loggerUtils, withPerformanceLogging } from '../utils/logger';
import { POINTS_CONSTANTS } from '../config';
import { ValidationError, NotFoundError, ConflictError, ErrorFactory } from '../middleware/error.middleware';

// Initialize Prisma client
const prisma = new PrismaClient();

/**
 * Points service interfaces
 */
export interface UserPointsBalance {
  id: string;
  userId: string;
  organizationId: string | null;
  totalPoints: bigint;
  availablePoints: bigint;
  spentPoints: bigint;
  pendingPoints: bigint;
  dailyStreak: number;
  lastDailyPoints: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface PointTransaction {
  id: string;
  userId: string;
  transactionType: string;
  amount: number;
  sourceType: string;
  sourceId: string | null;
  description: string | null;
  metadata: any;
  balanceBefore: bigint | null;
  balanceAfter: bigint | null;
  organizationId: string | null;
  processedBy: string | null;
  isReversible: boolean;
  createdAt: Date;
}

export interface CreateTransactionData {
  userId: string;
  transactionType: string;
  amount: number;
  sourceType: string;
  sourceId?: string;
  description?: string;
  metadata?: any;
  organizationId?: string;
  processedBy?: string;
  isReversible?: boolean;
}

export interface PointsTransferData {
  fromUserId: string;
  toUserId: string;
  amount: number;
  description?: string;
  organizationId?: string;
  processedBy: string;
}

export interface TransactionHistoryOptions {
  userId: string;
  organizationId?: string;
  transactionType?: string;
  sourceType?: string;
  startDate?: Date;
  endDate?: Date;
  limit?: number;
  offset?: number;
}

/**
 * Points Service Class
 */
export class PointsService {
  /**
   * Get user points balance
   */
  async getUserPointsBalance(userId: string, organizationId?: string): Promise<UserPointsBalance> {
    return withPerformanceLogging('get_user_points_balance', async () => {
      const userPoints = await prisma.userPoints.findFirst({
        where: {
          userId,
          organizationId: organizationId || null
        }
      });

      if (!userPoints) {
        // Create initial balance if not exists
        const newBalance = await this.createInitialBalance(userId, organizationId);
        loggerUtils.logPointsTransaction(userId, 'initial', 0, 'system', true);
        return newBalance;
      }

      return userPoints;
    }, { userId, organizationId });
  }

  /**
   * Create initial points balance for a user
   */
  async createInitialBalance(userId: string, organizationId?: string): Promise<UserPointsBalance> {
    return withPerformanceLogging('create_initial_balance', async () => {
      const existingBalance = await prisma.userPoints.findFirst({
        where: {
          userId,
          organizationId: organizationId || null
        }
      });

      if (existingBalance) {
        throw new ConflictError('User points balance already exists');
      }

      const initialBalance = await prisma.userPoints.create({
        data: {
          userId,
          organizationId: organizationId || null,
          totalPoints: 0n,
          availablePoints: 0n,
          spentPoints: 0n,
          pendingPoints: 0n,
          dailyStreak: 0
        }
      });

      logger.info('Initial points balance created', {
        userId,
        organizationId,
        balanceId: initialBalance.id
      });

      return initialBalance;
    }, { userId, organizationId });
  }

  /**
   * Process a point transaction
   */
  async processTransaction(data: CreateTransactionData): Promise<PointTransaction> {
    return withPerformanceLogging('process_transaction', async () => {
      // Validate transaction data
      this.validateTransactionData(data);

      // Use database transaction for atomicity
      return await prisma.$transaction(async (tx) => {
        // Get current balance
        const currentBalance = await tx.userPoints.findFirst({
          where: {
            userId: data.userId,
            organizationId: data.organizationId || null
          }
        });

        if (!currentBalance) {
          throw new NotFoundError(`User points balance for user ${data.userId}`);
        }

        const balanceBefore = currentBalance.availablePoints;
        let newAvailablePoints = balanceBefore;
        let newTotalPoints = currentBalance.totalPoints;
        let newSpentPoints = currentBalance.spentPoints;

        // Calculate new balances based on transaction type
        if (data.transactionType === POINTS_CONSTANTS.TRANSACTION_TYPES.EARNED ||
            data.transactionType === POINTS_CONSTANTS.TRANSACTION_TYPES.BONUS ||
            data.transactionType === POINTS_CONSTANTS.TRANSACTION_TYPES.DAILY) {
          // Earning points
          if (data.amount <= 0) {
            throw new ValidationError('Earning transaction amount must be positive');
          }
          newAvailablePoints += BigInt(data.amount);
          newTotalPoints += BigInt(data.amount);
        } else if (data.transactionType === POINTS_CONSTANTS.TRANSACTION_TYPES.SPENT) {
          // Spending points
          if (data.amount <= 0) {
            throw new ValidationError('Spending transaction amount must be positive');
          }
          if (currentBalance.availablePoints < BigInt(data.amount)) {
            throw ErrorFactory.insufficientPoints(data.amount, Number(currentBalance.availablePoints));
          }
          newAvailablePoints -= BigInt(data.amount);
          newSpentPoints += BigInt(data.amount);
        } else if (data.transactionType === POINTS_CONSTANTS.TRANSACTION_TYPES.PENALTY) {
          // Penalty (deduct points)
          if (data.amount <= 0) {
            throw new ValidationError('Penalty transaction amount must be positive');
          }
          const deductAmount = BigInt(data.amount);
          newAvailablePoints = newAvailablePoints > deductAmount ? newAvailablePoints - deductAmount : 0n;
          newTotalPoints = newTotalPoints > deductAmount ? newTotalPoints - deductAmount : 0n;
        }

        const balanceAfter = newAvailablePoints;

        // Create transaction record
        const transaction = await tx.pointTransactions.create({
          data: {
            userId: data.userId,
            transactionType: data.transactionType,
            amount: data.transactionType === POINTS_CONSTANTS.TRANSACTION_TYPES.SPENT ||
                   data.transactionType === POINTS_CONSTANTS.TRANSACTION_TYPES.PENALTY 
                   ? -data.amount : data.amount,
            sourceType: data.sourceType,
            sourceId: data.sourceId ?? null,
            description: data.description ?? null,
            metadata: data.metadata ?? null,
            balanceBefore,
            balanceAfter,
            organizationId: data.organizationId ?? null,
            processedBy: data.processedBy ?? null,
            isReversible: data.isReversible ?? true
          }
        });

        // Update user balance
        await tx.userPoints.update({
          where: {
            id: currentBalance.id
          },
          data: {
            totalPoints: newTotalPoints,
            availablePoints: newAvailablePoints,
            spentPoints: newSpentPoints,
            updatedAt: new Date()
          }
        });

        logger.info('Point transaction processed', {
          transactionId: transaction.id,
          userId: data.userId,
          type: data.transactionType,
          amount: data.amount,
          balanceBefore: Number(balanceBefore),
          balanceAfter: Number(balanceAfter)
        });

        loggerUtils.logPointsTransaction(
          data.userId,
          data.transactionType, 
          data.amount,
          data.sourceType,
          true
        );

        return transaction;
      });
    }, { 
      userId: data.userId, 
      transactionType: data.transactionType,
      amount: data.amount 
    });
  }

  /**
   * Get transaction history
   */
  async getTransactionHistory(options: TransactionHistoryOptions): Promise<{
    transactions: PointTransaction[];
    total: number;
    hasMore: boolean;
  }> {
    return withPerformanceLogging('get_transaction_history', async () => {
      const limit = Math.min(options.limit || 50, 100);
      const offset = options.offset || 0;

      const where: any = {
        userId: options.userId
      };

      if (options.organizationId) {
        where.organizationId = options.organizationId;
      }

      if (options.transactionType) {
        where.transactionType = options.transactionType;
      }

      if (options.sourceType) {
        where.sourceType = options.sourceType;
      }

      if (options.startDate || options.endDate) {
        where.createdAt = {};
        if (options.startDate) {
          where.createdAt.gte = options.startDate;
        }
        if (options.endDate) {
          where.createdAt.lte = options.endDate;
        }
      }

      const [transactions, total] = await Promise.all([
        prisma.pointTransactions.findMany({
          where,
          orderBy: {
            createdAt: 'desc'
          },
          take: limit + 1, // Get one extra to check if there are more
          skip: offset
        }),
        prisma.pointTransactions.count({ where })
      ]);

      const hasMore = transactions.length > limit;
      if (hasMore) {
        transactions.pop(); // Remove the extra transaction
      }

      return {
        transactions: transactions.slice(0, limit),
        total,
        hasMore
      };
    }, { userId: options.userId, limit: options.limit || 50, offset: options.offset || 0 });
  }

  /**
   * Transfer points between users
   */
  async transferPoints(data: PointsTransferData): Promise<{
    fromTransaction: PointTransaction;
    toTransaction: PointTransaction;
  }> {
    return withPerformanceLogging('transfer_points', async () => {
      if (data.amount <= 0) {
        throw new ValidationError('Transfer amount must be positive');
      }

      if (data.fromUserId === data.toUserId) {
        throw new ValidationError('Cannot transfer points to the same user');
      }

      // Process as two separate transactions
      const fromTransaction = await this.processTransaction({
        userId: data.fromUserId,
        transactionType: POINTS_CONSTANTS.TRANSACTION_TYPES.SPENT,
        amount: data.amount,
        sourceType: 'transfer',
        sourceId: `transfer_to_${data.toUserId}`,
        description: data.description || `Transfer to user ${data.toUserId}`,
        ...(data.organizationId && { organizationId: data.organizationId }),
        processedBy: data.processedBy,
        isReversible: true
      });

      const toTransaction = await this.processTransaction({
        userId: data.toUserId,
        transactionType: POINTS_CONSTANTS.TRANSACTION_TYPES.EARNED,
        amount: data.amount,
        sourceType: 'transfer',
        sourceId: `transfer_from_${data.fromUserId}`,
        description: data.description || `Transfer from user ${data.fromUserId}`,
        ...(data.organizationId && { organizationId: data.organizationId }),
        processedBy: data.processedBy,
        isReversible: true
      });

      logger.info('Points transfer completed', {
        fromUserId: data.fromUserId,
        toUserId: data.toUserId,
        amount: data.amount,
        fromTransactionId: fromTransaction.id,
        toTransactionId: toTransaction.id
      });

      return {
        fromTransaction,
        toTransaction
      };
    }, data);
  }

  /**
   * Get points summary for a user
   */
  async getPointsSummary(userId: string, organizationId?: string): Promise<{
    balance: UserPointsBalance;
    recentTransactions: PointTransaction[];
    monthlyEarned: number;
    monthlySpent: number;
  }> {
    return withPerformanceLogging('get_points_summary', async () => {
      const balance = await this.getUserPointsBalance(userId, organizationId);
      
      const startOfMonth = new Date();
      startOfMonth.setDate(1);
      startOfMonth.setHours(0, 0, 0, 0);

      const [recentTransactions, monthlyStats] = await Promise.all([
        this.getTransactionHistory({
          userId,
          ...(organizationId && { organizationId }),
          limit: 10
        }),
        prisma.pointTransactions.groupBy({
          by: ['transactionType'],
          where: {
            userId,
            organizationId: organizationId || null,
            createdAt: {
              gte: startOfMonth
            }
          },
          _sum: {
            amount: true
          }
        })
      ]);

      let monthlyEarned = 0;
      let monthlySpent = 0;

      monthlyStats.forEach(stat => {
        const amount = stat._sum.amount || 0;
        if (stat.transactionType === POINTS_CONSTANTS.TRANSACTION_TYPES.EARNED ||
            stat.transactionType === POINTS_CONSTANTS.TRANSACTION_TYPES.BONUS ||
            stat.transactionType === POINTS_CONSTANTS.TRANSACTION_TYPES.DAILY) {
          monthlyEarned += amount;
        } else if (stat.transactionType === POINTS_CONSTANTS.TRANSACTION_TYPES.SPENT) {
          monthlySpent += Math.abs(amount);
        }
      });

      return {
        balance,
        recentTransactions: recentTransactions.transactions,
        monthlyEarned,
        monthlySpent
      };
    }, { userId, organizationId });
  }

  /**
   * Validate transaction data
   */
  private validateTransactionData(data: CreateTransactionData): void {
    if (!data.userId) {
      throw new ValidationError('User ID is required');
    }

    if (!data.transactionType) {
      throw new ValidationError('Transaction type is required');
    }

    if (!Object.values(POINTS_CONSTANTS.TRANSACTION_TYPES).includes(data.transactionType as any)) {
      throw new ValidationError('Invalid transaction type');
    }

    if (!data.sourceType) {
      throw new ValidationError('Source type is required');
    }

    if (!Object.values(POINTS_CONSTANTS.SOURCE_TYPES).includes(data.sourceType as any)) {
      throw new ValidationError('Invalid source type');
    }

    if (data.amount === undefined || data.amount === null) {
      throw new ValidationError('Amount is required');
    }

    if (data.amount < POINTS_CONSTANTS.MIN_DAILY_POINTS || 
        data.amount > POINTS_CONSTANTS.MAX_TASK_POINTS) {
      throw new ValidationError(`Amount must be between ${POINTS_CONSTANTS.MIN_DAILY_POINTS} and ${POINTS_CONSTANTS.MAX_TASK_POINTS}`);
    }
  }
}

// Export singleton instance
export const pointsService = new PointsService();
export default pointsService;