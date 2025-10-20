import { PrismaClient } from '../../prisma/generated/client';
import { Decimal } from 'decimal.js';
import {
  WalletTransaction,
  CreateTransactionRequest,
  TransactionResult,
  TransactionType,
  TransactionStatus,
  SourceType,
  Currency,
  WalletType,
  TransactionHistoryQuery,
  PaginatedResponse
} from '../types/wallet.types';
import { logger, loggerUtils } from '../utils/logger';
import { 
  ErrorFactory, 
  InsufficientBalanceError,
  TransactionLimitExceededError,
  ValidationError,
  NotFoundError
} from '../middleware/error.middleware';
import { WalletService } from './wallet.service';

/**
 * Transaction Service
 * Core business logic for financial transactions
 */
export class TransactionService {
  private prisma: PrismaClient;
  protected walletService: WalletService;

  constructor() {
    this.prisma = new PrismaClient();
    this.walletService = new WalletService();
  }

  // ===========================================
  // TRANSACTION PROCESSING
  // ===========================================

  /**
   * Process a new transaction with atomic operations
   */
  async processTransaction(request: CreateTransactionRequest): Promise<TransactionResult> {
    const startTime = Date.now();
    
    try {
      // Validate transaction request
      await this.validateTransactionRequest(request);

      // Execute transaction atomically
      const result = await this.prisma.$transaction(async (tx) => {
        // Get current wallet state
        const wallet = await tx.wallet.findUnique({
          where: { id: request.walletId }
        });

        if (!wallet) {
          throw ErrorFactory.walletNotFound(request.walletId);
        }

        // Calculate new balances
        const balanceChanges = this.calculateBalanceChanges(
          request.transactionType,
          new Decimal(request.amount.toString()),
          {
            balance: new Decimal(wallet.balance.toString()),
            availableBalance: new Decimal(wallet.availableBalance.toString()),
            pendingBalance: new Decimal(wallet.pendingBalance.toString())
          }
        );

        // Validate sufficient balance for debits
        if (this.isDebitTransaction(request.transactionType)) {
          if (balanceChanges.newAvailableBalance.lt(0)) {
            throw new InsufficientBalanceError(
              new Decimal(request.amount.toString()).toNumber(),
              balanceChanges.currentAvailableBalance.toNumber(),
              request.currency
            );
          }
        }

        // Create transaction record
        const transaction = await tx.walletTransaction.create({
          data: {
            walletId: request.walletId,
            relatedWalletId: request.relatedWalletId || null,
            transactionType: request.transactionType,
            amount: new Decimal(request.amount.toString()),
            balanceBefore: balanceChanges.currentBalance,
            balanceAfter: balanceChanges.newBalance,
            currency: request.currency,
            status: TransactionStatus.PROCESSING,
            sourceType: request.sourceType,
            sourceId: request.sourceId || null,
            description: request.description || null,
            metadata: request.metadata || {},
            processedBy: request.processedBy || null,
            processedAt: new Date()
          }
        });

        // Update wallet balances
        const updatedWallet = await tx.wallet.update({
          where: { id: request.walletId },
          data: {
            balance: balanceChanges.newBalance,
            availableBalance: balanceChanges.newAvailableBalance,
            pendingBalance: balanceChanges.newPendingBalance,
            updatedAt: new Date()
          }
        });

        // Process related wallet if transfer
        if (request.relatedWalletId && this.isTransferTransaction(request.transactionType)) {
          await this.processRelatedWalletUpdate(
            tx,
            request.relatedWalletId,
            request.transactionType,
            new Decimal(request.amount.toString()),
            request.currency
          );
        }

        // Complete transaction
        const completedTransaction = await tx.walletTransaction.update({
          where: { id: transaction.id },
          data: {
            status: TransactionStatus.COMPLETED,
            processedAt: new Date()
          }
        });

        return {
          transaction: this.mapTransactionFromDb(completedTransaction),
          wallet: {
            ...updatedWallet,
            walletType: updatedWallet.walletType as WalletType,
            currency: updatedWallet.currency as Currency,
            metadata: (updatedWallet.metadata as Record<string, any>) || {},
            balance: new Decimal(updatedWallet.balance.toString()),
            availableBalance: new Decimal(updatedWallet.availableBalance.toString()),
            pendingBalance: new Decimal(updatedWallet.pendingBalance.toString())
          },
          success: true,
          balanceBefore: balanceChanges.currentBalance,
          balanceAfter: balanceChanges.newBalance
        };
      });

      // Log successful transaction
      loggerUtils.logTransaction(
        result.transaction.id,
        request.transactionType,
        new Decimal(request.amount.toString()).toNumber(),
        request.currency,
        'completed',
        result.wallet.userId,
        { 
          sourceType: request.sourceType,
          responseTime: Date.now() - startTime 
        }
      );

      logger.info('Transaction processed successfully', {
        transactionId: result.transaction.id,
        walletId: request.walletId,
        type: request.transactionType,
        amount: request.amount,
        currency: request.currency,
        responseTime: Date.now() - startTime,
        category: 'TRANSACTION_SUCCESS'
      });

      return result;

    } catch (error) {
      // Log failed transaction
      logger.error('Transaction processing failed', {
        request,
        error: error instanceof Error ? error.message : String(error),
        responseTime: Date.now() - startTime,
        category: 'TRANSACTION_ERROR'
      });

      // Create failed transaction record
      try {
        await this.createFailedTransactionRecord(request, error instanceof Error ? error.message : String(error));
      } catch (recordError) {
        logger.error('Failed to create failed transaction record', {
          error: recordError instanceof Error ? recordError.message : String(recordError),
          category: 'TRANSACTION_RECORD_ERROR'
        });
      }

      throw error;
    }
  }

  /**
   * Get transaction by ID
   */
  async getTransaction(transactionId: string, userId?: string): Promise<WalletTransaction> {
    const startTime = Date.now();

    try {
      const transaction = await this.prisma.walletTransaction.findFirst({
        where: {
          id: transactionId,
          ...(userId && {
            wallet: {
              userId
            }
          })
        },
        include: {
          wallet: true
        }
      });

      if (!transaction) {
        throw ErrorFactory.transactionNotFound(transactionId);
      }

      loggerUtils.logPerformance(
        '/transaction/get',
        'GET',
        Date.now() - startTime,
        200,
        userId
      );

      return this.mapTransactionFromDb(transaction);

    } catch (error) {
      logger.error('Failed to get transaction', {
        transactionId,
        userId,
        error: error instanceof Error ? error.message : String(error),
        responseTime: Date.now() - startTime,
        category: 'TRANSACTION_ERROR'
      });
      throw error;
    }
  }

  /**
   * Get transaction history with filtering and pagination
   */
  async getTransactionHistory(
    query: TransactionHistoryQuery,
    page: number = 1,
    limit: number = 20
  ): Promise<PaginatedResponse<WalletTransaction>> {
    const startTime = Date.now();
    const offset = (page - 1) * limit;

    try {
      // Build where clause
      const where: any = {};
      
      if (query.walletId) {
        where.walletId = query.walletId;
      }
      
      if (query.userId) {
        where.wallet = { userId: query.userId };
      }
      
      if (query.transactionType) {
        where.transactionType = query.transactionType;
      }
      
      if (query.status) {
        where.status = query.status;
      }
      
      if (query.currency) {
        where.currency = query.currency;
      }
      
      if (query.fromDate || query.toDate) {
        where.createdAt = {};
        if (query.fromDate) {
          where.createdAt.gte = query.fromDate;
        }
        if (query.toDate) {
          where.createdAt.lte = query.toDate;
        }
      }
      
      if (query.minAmount || query.maxAmount) {
        where.amount = {};
        if (query.minAmount) {
          where.amount.gte = new Decimal(query.minAmount.toString());
        }
        if (query.maxAmount) {
          where.amount.lte = new Decimal(query.maxAmount.toString());
        }
      }

      // Build order clause
      const orderBy: any = {};
      const sortBy = query.sortBy || 'createdAt';
      const sortOrder = query.sortOrder || 'desc';
      orderBy[sortBy] = sortOrder;

      // Execute queries in parallel
      const [transactions, total] = await Promise.all([
        this.prisma.walletTransaction.findMany({
          where,
          skip: offset,
          take: limit,
          orderBy,
          include: {
            wallet: {
              select: {
                userId: true,
                currency: true,
                walletType: true
              }
            }
          }
        }),
        this.prisma.walletTransaction.count({ where })
      ]);

      const totalPages = Math.ceil(total / limit);

      loggerUtils.logPerformance(
        '/transactions/history',
        'GET',
        Date.now() - startTime,
        200,
        query.userId,
        { resultCount: transactions.length, totalCount: total }
      );

      return {
        success: true,
        data: transactions.map((tx: any) => this.mapTransactionFromDb(tx)),
        pagination: {
          page,
          limit,
          total,
          totalPages,
          hasNext: page < totalPages,
          hasPrev: page > 1
        },
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      logger.error('Failed to get transaction history', {
        query,
        page,
        limit,
        error: error instanceof Error ? error.message : String(error),
        responseTime: Date.now() - startTime,
        category: 'TRANSACTION_ERROR'
      });
      throw error;
    }
  }

  // ===========================================
  // BALANCE OPERATIONS
  // ===========================================

  /**
   * Update wallet balance (admin only)
   */
  async adjustBalance(
    walletId: string,
    amount: Decimal,
    reason: string,
    adminId: string
  ): Promise<TransactionResult> {
    const startTime = Date.now();

    try {
      const transactionType = amount.gt(0) ? TransactionType.ADJUSTMENT : TransactionType.ADJUSTMENT;
      
      const adjustmentRequest: CreateTransactionRequest = {
        walletId,
        transactionType,
        amount: amount.abs(),
        currency: Currency.USD, // Will be updated with actual wallet currency
        sourceType: SourceType.ADMIN,
        description: `Admin balance adjustment: ${reason}`,
        processedBy: adminId,
        metadata: {
          isAdjustment: true,
          reason,
          adminId,
          originalAmount: amount.toString()
        }
      };

      // Get wallet to determine currency
      const wallet = await this.walletService.getWallet(walletId);
      adjustmentRequest.currency = wallet.currency;

      const result = await this.processTransaction(adjustmentRequest);

      logger.info('Balance adjustment completed', {
        walletId,
        amount: amount.toString(),
        reason,
        adminId,
        transactionId: result.transaction.id,
        responseTime: Date.now() - startTime,
        category: 'BALANCE_ADJUSTMENT'
      });

      return result;

    } catch (error) {
      logger.error('Balance adjustment failed', {
        walletId,
        amount: amount.toString(),
        reason,
        adminId,
        error: error instanceof Error ? error.message : String(error),
        responseTime: Date.now() - startTime,
        category: 'BALANCE_ADJUSTMENT_ERROR'
      });
      throw error;
    }
  }

  // ===========================================
  // VALIDATION METHODS
  // ===========================================

  /**
   * Validate transaction request
   */
  private async validateTransactionRequest(request: CreateTransactionRequest): Promise<void> {
    // Validate amount
    const amount = new Decimal(request.amount.toString());
    if (amount.lte(0)) {
      throw new ValidationError('Transaction amount must be positive');
    }

    // Validate wallet exists
    const wallet = await this.walletService.getWallet(request.walletId);
    if (!wallet.isActive) {
      throw new ValidationError('Cannot process transaction for inactive wallet');
    }

    // Validate currency matches wallet
    if (request.currency !== wallet.currency) {
      throw new ValidationError(
        `Currency mismatch. Wallet currency: ${wallet.currency}, Transaction currency: ${request.currency}`
      );
    }

    // Validate related wallet for transfers
    if (request.relatedWalletId) {
      const relatedWallet = await this.walletService.getWallet(request.relatedWalletId);
      if (!relatedWallet.isActive) {
        throw new ValidationError('Cannot transfer to inactive wallet');
      }
    }

    // TODO: Add transaction limit validation
    // TODO: Add fraud detection validation
  }

  /**
   * Calculate balance changes for transaction
   */
  private calculateBalanceChanges(
    transactionType: TransactionType,
    amount: Decimal,
    currentBalances: {
      balance: Decimal;
      availableBalance: Decimal;
      pendingBalance: Decimal;
    }
  ) {
    let newBalance = currentBalances.balance;
    let newAvailableBalance = currentBalances.availableBalance;
    let newPendingBalance = currentBalances.pendingBalance;

    switch (transactionType) {
      case TransactionType.DEPOSIT:
        newBalance = currentBalances.balance.add(amount);
        newAvailableBalance = currentBalances.availableBalance.add(amount);
        break;

      case TransactionType.WITHDRAWAL:
      case TransactionType.TRANSFER_OUT:
        newBalance = currentBalances.balance.sub(amount);
        newAvailableBalance = currentBalances.availableBalance.sub(amount);
        break;

      case TransactionType.TRANSFER_IN:
        newBalance = currentBalances.balance.add(amount);
        newAvailableBalance = currentBalances.availableBalance.add(amount);
        break;

      case TransactionType.PURCHASE:
        newBalance = currentBalances.balance.sub(amount);
        newAvailableBalance = currentBalances.availableBalance.sub(amount);
        break;

      case TransactionType.REFUND:
        newBalance = currentBalances.balance.add(amount);
        newAvailableBalance = currentBalances.availableBalance.add(amount);
        break;

      case TransactionType.FEE:
        newBalance = currentBalances.balance.sub(amount);
        newAvailableBalance = currentBalances.availableBalance.sub(amount);
        break;

      case TransactionType.ADJUSTMENT:
        // Amount can be positive or negative for adjustments
        newBalance = currentBalances.balance.add(amount);
        newAvailableBalance = currentBalances.availableBalance.add(amount);
        break;

      case TransactionType.POINTS_CONVERSION:
        // This will be handled by integration service
        newBalance = currentBalances.balance.add(amount);
        newAvailableBalance = currentBalances.availableBalance.add(amount);
        break;

      default:
        throw new ValidationError(`Unsupported transaction type: ${transactionType}`);
    }

    return {
      currentBalance: currentBalances.balance,
      currentAvailableBalance: currentBalances.availableBalance,
      currentPendingBalance: currentBalances.pendingBalance,
      newBalance,
      newAvailableBalance,
      newPendingBalance
    };
  }

  /**
   * Check if transaction is a debit (reduces balance)
   */
  private isDebitTransaction(transactionType: TransactionType): boolean {
    return [
      TransactionType.WITHDRAWAL,
      TransactionType.TRANSFER_OUT,
      TransactionType.PURCHASE,
      TransactionType.FEE
    ].includes(transactionType);
  }

  /**
   * Check if transaction is a transfer
   */
  private isTransferTransaction(transactionType: TransactionType): boolean {
    return [
      TransactionType.TRANSFER_OUT,
      TransactionType.TRANSFER_IN
    ].includes(transactionType);
  }

  /**
   * Process related wallet update for transfers
   */
  private async processRelatedWalletUpdate(
    tx: any,
    relatedWalletId: string,
    transactionType: TransactionType,
    amount: Decimal,
    currency: Currency
  ): Promise<void> {
    const relatedWallet = await tx.wallet.findUnique({
      where: { id: relatedWalletId }
    });

    if (!relatedWallet) {
      throw ErrorFactory.walletNotFound(relatedWalletId);
    }

    // Determine related transaction type
    let relatedTransactionType: TransactionType;
    if (transactionType === TransactionType.TRANSFER_OUT) {
      relatedTransactionType = TransactionType.TRANSFER_IN;
    } else {
      relatedTransactionType = TransactionType.TRANSFER_OUT;
    }

    // Calculate new balances for related wallet
    const currentBalances = {
      balance: new Decimal(relatedWallet.balance.toString()),
      availableBalance: new Decimal(relatedWallet.availableBalance.toString()),
      pendingBalance: new Decimal(relatedWallet.pendingBalance.toString())
    };

    const balanceChanges = this.calculateBalanceChanges(
      relatedTransactionType,
      amount,
      currentBalances
    );

    // Create related transaction record
    await tx.walletTransaction.create({
      data: {
        walletId: relatedWalletId,
        relatedWalletId: relatedWallet.id,
        transactionType: relatedTransactionType,
        amount,
        balanceBefore: balanceChanges.currentBalance,
        balanceAfter: balanceChanges.newBalance,
        currency,
        status: TransactionStatus.COMPLETED,
        sourceType: SourceType.WALLET_TRANSFER,
        description: `Transfer ${transactionType === TransactionType.TRANSFER_OUT ? 'received' : 'sent'}`,
        processedAt: new Date()
      }
    });

    // Update related wallet balances
    await tx.wallet.update({
      where: { id: relatedWalletId },
      data: {
        balance: balanceChanges.newBalance,
        availableBalance: balanceChanges.newAvailableBalance,
        pendingBalance: balanceChanges.newPendingBalance,
        updatedAt: new Date()
      }
    });
  }

  /**
   * Create failed transaction record for audit
   */
  private async createFailedTransactionRecord(
    request: CreateTransactionRequest,
    errorMessage: string
  ): Promise<void> {
    try {
      await this.prisma.walletTransaction.create({
        data: {
          walletId: request.walletId,
          relatedWalletId: request.relatedWalletId || null,
          transactionType: request.transactionType,
          amount: new Decimal(request.amount.toString()),
          balanceBefore: new Decimal(0), // Will be updated if we can get wallet
          balanceAfter: new Decimal(0),
          currency: request.currency,
          status: TransactionStatus.FAILED,
          sourceType: request.sourceType,
          sourceId: request.sourceId || null,
          description: `FAILED: ${request.description || ''} - ${errorMessage}`,
          metadata: {
            ...request.metadata,
            error: errorMessage,
            failedAt: new Date().toISOString()
          }
        }
      });
    } catch (error) {
      // Don't throw error here to avoid masking original error
      logger.error('Failed to create failed transaction record', {
        error: error instanceof Error ? error.message : String(error),
        originalRequest: request,
        category: 'TRANSACTION_AUDIT_ERROR'
      });
    }
  }

  // ===========================================
  // PUBLIC HELPER METHODS
  // ===========================================

  /**
   * Get wallet by ID (public helper for controllers)
   */
  async getWallet(walletId: string, userId?: string) {
    return this.walletService.getWallet(walletId, userId);
  }

  // ===========================================
  // UTILITY METHODS
  // ===========================================

  /**
   * Map database transaction to domain transaction
   */
  private mapTransactionFromDb(dbTransaction: any): WalletTransaction {
    return {
      id: dbTransaction.id,
      walletId: dbTransaction.walletId,
      relatedWalletId: dbTransaction.relatedWalletId,
      transactionType: dbTransaction.transactionType as TransactionType,
      amount: new Decimal(dbTransaction.amount.toString()),
      balanceBefore: new Decimal(dbTransaction.balanceBefore.toString()),
      balanceAfter: new Decimal(dbTransaction.balanceAfter.toString()),
      currency: dbTransaction.currency as Currency,
      status: dbTransaction.status as TransactionStatus,
      sourceType: dbTransaction.sourceType as SourceType,
      sourceId: dbTransaction.sourceId,
      description: dbTransaction.description,
      metadata: dbTransaction.metadata || {},
      processedBy: dbTransaction.processedBy,
      processedAt: dbTransaction.processedAt,
      createdAt: dbTransaction.createdAt
    };
  }

  /**
   * Cleanup resources
   */
  async disconnect(): Promise<void> {
    await this.prisma.$disconnect();
  }
}