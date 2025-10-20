import { PrismaClient } from '../../prisma/generated/client';
import { Decimal } from 'decimal.js';
import {
  Wallet,
  CreateWalletRequest,
  UpdateWalletRequest,
  WalletQueryFilters,
  WalletPortfolio,
  BalanceSummary,
  WalletType,
  Currency,
  PaginatedResponse,
  ApiResponse
} from '../types/wallet.types';
import { logger, loggerUtils } from '../utils/logger';
import { 
  ErrorFactory, 
  NotFoundError, 
  ConflictError, 
  ValidationError 
} from '../middleware/error.middleware';

/**
 * Wallet Service
 * Business logic for wallet management operations
 */
export class WalletService {
  private prisma: PrismaClient;

  constructor() {
    this.prisma = new PrismaClient();
  }

  // ===========================================
  // WALLET CRUD OPERATIONS
  // ===========================================

  /**
   * Create a new wallet
   */
  async createWallet(request: CreateWalletRequest): Promise<Wallet> {
    const startTime = Date.now();
    
    try {
      // Validate business rules
      await this.validateWalletCreation(request);

      // Handle default wallet logic
      const shouldSetAsDefault = request.isDefault || await this.isFirstWalletForCurrency(
        request.userId, 
        request.currency
      );

      // Create wallet in transaction
      const wallet = await this.prisma.$transaction(async (tx) => {
        // If setting as default, unset other default wallets for this currency
        if (shouldSetAsDefault) {
          await tx.wallet.updateMany({
            where: {
              userId: request.userId,
              currency: request.currency,
              isDefault: true
            },
            data: { isDefault: false }
          });
        }

        // Create the new wallet
        return await tx.wallet.create({
          data: {
            userId: request.userId,
            organizationId: request.organizationId || null,
            walletType: request.walletType,
            currency: request.currency,
            balance: new Decimal(0),
            availableBalance: new Decimal(0),
            pendingBalance: new Decimal(0),
            isActive: true,
            isDefault: shouldSetAsDefault,
            metadata: request.metadata || {}
          }
        });
      });

      // Log wallet creation
      loggerUtils.logWallet(
        wallet.id,
        'CREATE',
        request.userId,
        request.currency,
        0,
        0,
        0,
        { walletType: request.walletType, organizationId: request.organizationId }
      );

      logger.info('Wallet created successfully', {
        walletId: wallet.id,
        userId: request.userId,
        currency: request.currency,
        walletType: request.walletType,
        responseTime: Date.now() - startTime,
        category: 'WALLET_CREATION'
      });

      return this.mapWalletFromDb(wallet);

    } catch (error) {
      logger.error('Failed to create wallet', {
        request,
        error: error instanceof Error ? error.message : String(error),
        responseTime: Date.now() - startTime,
        category: 'WALLET_ERROR'
      });
      throw error;
    }
  }

  /**
   * Get wallet by ID
   */
  async getWallet(walletId: string, userId?: string): Promise<Wallet> {
    const startTime = Date.now();

    try {
      const wallet = await this.prisma.wallet.findFirst({
        where: {
          id: walletId,
          ...(userId && { userId }),
          isActive: true
        }
      });

      if (!wallet) {
        throw ErrorFactory.walletNotFound(walletId);
      }

      loggerUtils.logPerformance(
        '/wallet/get',
        'GET',
        Date.now() - startTime,
        200,
        userId
      );

      return this.mapWalletFromDb(wallet);

    } catch (error) {
      logger.error('Failed to get wallet', {
        walletId,
        userId,
        error: error instanceof Error ? error.message : String(error),
        responseTime: Date.now() - startTime,
        category: 'WALLET_ERROR'
      });
      throw error;
    }
  }

  /**
   * Get wallets with filtering and pagination
   */
  async getWallets(
    filters: WalletQueryFilters,
    page: number = 1,
    limit: number = 20,
    sortBy: string = 'createdAt',
    sortOrder: 'asc' | 'desc' = 'desc'
  ): Promise<PaginatedResponse<Wallet>> {
    const startTime = Date.now();
    const offset = (page - 1) * limit;

    try {
      // Build where clause
      const where: any = {
        isActive: true,
        ...(filters.userId && { userId: filters.userId }),
        ...(filters.organizationId && { organizationId: filters.organizationId }),
        ...(filters.walletType && { walletType: filters.walletType }),
        ...(filters.currency && { currency: filters.currency }),
        ...(filters.isDefault !== undefined && { isDefault: filters.isDefault })
      };

      // Execute queries in parallel
      const [wallets, total] = await Promise.all([
        this.prisma.wallet.findMany({
          where,
          skip: offset,
          take: limit,
          orderBy: { [sortBy]: sortOrder }
        }),
        this.prisma.wallet.count({ where })
      ]);

      const totalPages = Math.ceil(total / limit);

      loggerUtils.logPerformance(
        '/wallets/list',
        'GET',
        Date.now() - startTime,
        200,
        filters.userId,
        { resultCount: wallets.length, totalCount: total }
      );

      return {
        success: true,
        data: wallets.map((wallet: any) => this.mapWalletFromDb(wallet)),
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
      logger.error('Failed to get wallets', {
        filters,
        page,
        limit,
        error: error instanceof Error ? error.message : String(error),
        responseTime: Date.now() - startTime,
        category: 'WALLET_ERROR'
      });
      throw error;
    }
  }

  /**
   * Update wallet
   */
  async updateWallet(
    walletId: string, 
    request: UpdateWalletRequest, 
    userId?: string
  ): Promise<Wallet> {
    const startTime = Date.now();

    try {
      // Check if wallet exists and belongs to user
      const existingWallet = await this.getWallet(walletId, userId);

      // Handle default wallet logic
      const updates: any = { ...request };
      
      if (request.isDefault === true) {
        // Unset other default wallets for this currency
        await this.prisma.wallet.updateMany({
          where: {
            userId: existingWallet.userId,
            currency: existingWallet.currency,
            isDefault: true,
            id: { not: walletId }
          },
          data: { isDefault: false }
        });
      }

      // Update wallet
      const updatedWallet = await this.prisma.wallet.update({
        where: { id: walletId },
        data: {
          ...updates,
          updatedAt: new Date()
        }
      });

      // Log wallet update
      loggerUtils.logWallet(
        walletId,
        'UPDATE',
        existingWallet.userId,
        existingWallet.currency,
        undefined,
        undefined,
        undefined,
        { updates: request }
      );

      logger.info('Wallet updated successfully', {
        walletId,
        userId: existingWallet.userId,
        updates: request,
        responseTime: Date.now() - startTime,
        category: 'WALLET_UPDATE'
      });

      return this.mapWalletFromDb(updatedWallet);

    } catch (error) {
      logger.error('Failed to update wallet', {
        walletId,
        request,
        userId,
        error: error instanceof Error ? error.message : String(error),
        responseTime: Date.now() - startTime,
        category: 'WALLET_ERROR'
      });
      throw error;
    }
  }

  /**
   * Soft delete wallet (deactivate)
   */
  async deleteWallet(walletId: string, userId?: string): Promise<void> {
    const startTime = Date.now();

    try {
      // Check if wallet exists and belongs to user
      const existingWallet = await this.getWallet(walletId, userId);

      // Check if wallet has balance
      if (existingWallet.balance.gt(0)) {
        throw new ValidationError(
          'Cannot delete wallet with remaining balance',
          { balance: existingWallet.balance.toString(), currency: existingWallet.currency }
        );
      }

      // Soft delete (deactivate)
      await this.prisma.wallet.update({
        where: { id: walletId },
        data: {
          isActive: false,
          isDefault: false,
          updatedAt: new Date()
        }
      });

      // Log wallet deletion
      loggerUtils.logWallet(
        walletId,
        'DELETE',
        existingWallet.userId,
        existingWallet.currency,
        existingWallet.balance.toNumber(),
        existingWallet.availableBalance.toNumber(),
        existingWallet.pendingBalance.toNumber()
      );

      logger.info('Wallet deleted successfully', {
        walletId,
        userId: existingWallet.userId,
        responseTime: Date.now() - startTime,
        category: 'WALLET_DELETION'
      });

    } catch (error) {
      logger.error('Failed to delete wallet', {
        walletId,
        userId,
        error: error instanceof Error ? error.message : String(error),
        responseTime: Date.now() - startTime,
        category: 'WALLET_ERROR'
      });
      throw error;
    }
  }

  // ===========================================
  // BALANCE OPERATIONS
  // ===========================================

  /**
   * Get wallet balance summary
   */
  async getBalance(walletId: string, userId?: string): Promise<BalanceSummary> {
    const startTime = Date.now();

    try {
      const wallet = await this.getWallet(walletId, userId);

      loggerUtils.logPerformance(
        '/wallet/balance',
        'GET',
        Date.now() - startTime,
        200,
        userId
      );

      return {
        totalBalance: wallet.balance,
        availableBalance: wallet.availableBalance,
        pendingBalance: wallet.pendingBalance,
        currency: wallet.currency,
        lastUpdated: wallet.updatedAt
      };

    } catch (error) {
      logger.error('Failed to get balance', {
        walletId,
        userId,
        error: error instanceof Error ? error.message : String(error),
        responseTime: Date.now() - startTime,
        category: 'BALANCE_ERROR'
      });
      throw error;
    }
  }

  /**
   * Get user's wallet portfolio (all currencies)
   */
  async getPortfolio(userId: string, includeUsdValue: boolean = false): Promise<WalletPortfolio> {
    const startTime = Date.now();

    try {
      const wallets = await this.prisma.wallet.findMany({
        where: {
          userId,
          isActive: true
        },
        orderBy: [
          { isDefault: 'desc' },
          { currency: 'asc' }
        ]
      });

      const portfolio: WalletPortfolio = {
        userId,
        wallets: wallets.map((wallet: any) => ({
          walletId: wallet.id,
          currency: wallet.currency as Currency,
          balance: new Decimal(wallet.balance.toString()),
          availableBalance: new Decimal(wallet.availableBalance.toString()),
          pendingBalance: new Decimal(wallet.pendingBalance.toString()),
          ...(includeUsdValue && { usdEquivalent: new Decimal(0) }) // TODO: Calculate USD equivalent
        })),
        lastUpdated: new Date()
      };

      // TODO: Calculate total USD value if requested
      if (includeUsdValue) {
        portfolio.totalUsdValue = new Decimal(0);
      }

      loggerUtils.logPerformance(
        '/wallet/portfolio',
        'GET',
        Date.now() - startTime,
        200,
        userId,
        { walletsCount: wallets.length }
      );

      return portfolio;

    } catch (error) {
      logger.error('Failed to get portfolio', {
        userId,
        includeUsdValue,
        error: error instanceof Error ? error.message : String(error),
        responseTime: Date.now() - startTime,
        category: 'PORTFOLIO_ERROR'
      });
      throw error;
    }
  }

  // ===========================================
  // VALIDATION METHODS
  // ===========================================

  /**
   * Validate wallet creation business rules
   */
  private async validateWalletCreation(request: CreateWalletRequest): Promise<void> {
    // Check if user already has too many wallets
    const userWalletCount = await this.prisma.wallet.count({
      where: {
        userId: request.userId,
        isActive: true
      }
    });

    if (userWalletCount >= 50) { // Max 50 wallets per user
      throw new ValidationError(
        'Maximum number of wallets reached',
        { maxWallets: 50, currentCount: userWalletCount }
      );
    }

    // Check if user already has a wallet for this currency and type
    const existingWallet = await this.prisma.wallet.findFirst({
      where: {
        userId: request.userId,
        currency: request.currency,
        walletType: request.walletType,
        organizationId: request.organizationId || null,
        isActive: true
      }
    });

    if (existingWallet) {
      throw new ConflictError(
        'Wallet already exists for this currency and type',
        { 
          existingWalletId: existingWallet.id,
          currency: request.currency,
          walletType: request.walletType
        }
      );
    }
  }

  /**
   * Check if this is the first wallet for the currency
   */
  private async isFirstWalletForCurrency(userId: string, currency: Currency): Promise<boolean> {
    const count = await this.prisma.wallet.count({
      where: {
        userId,
        currency,
        isActive: true
      }
    });

    return count === 0;
  }

  // ===========================================
  // UTILITY METHODS
  // ===========================================

  /**
   * Map database wallet to domain wallet
   */
  private mapWalletFromDb(dbWallet: any): Wallet {
    return {
      id: dbWallet.id,
      userId: dbWallet.userId,
      organizationId: dbWallet.organizationId,
      walletType: dbWallet.walletType as WalletType,
      currency: dbWallet.currency as Currency,
      balance: new Decimal(dbWallet.balance.toString()),
      availableBalance: new Decimal(dbWallet.availableBalance.toString()),
      pendingBalance: new Decimal(dbWallet.pendingBalance.toString()),
      isActive: dbWallet.isActive,
      isDefault: dbWallet.isDefault,
      metadata: dbWallet.metadata || {},
      createdAt: dbWallet.createdAt,
      updatedAt: dbWallet.updatedAt
    };
  }

  /**
   * Cleanup resources
   */
  async disconnect(): Promise<void> {
    await this.prisma.$disconnect();
  }
}