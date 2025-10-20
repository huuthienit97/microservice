// ✅ Payment Service Validation & Testing Utilities
// Validates duplicate prevention and onchain data integrity

import { PrismaClient } from '@prisma/client';
import { PaymentStatus } from '../types/payment.types';
import type pino from 'pino';

const prisma = new PrismaClient();

export interface ValidationResult {
  success: boolean;
  errors: string[];
  warnings: string[];
  stats: {
    totalPayments: number;
    duplicateTxHashes: number;
    missingOnchainData: number;
    unprocessedTransactions: number;
  };
}

export class PaymentValidator {
  constructor(private logger: pino.Logger) {}

  /**
   * ✅ Comprehensive validation of payment system integrity
   */
  async validatePaymentSystem(): Promise<ValidationResult> {
    const result: ValidationResult = {
      success: true,
      errors: [],
      warnings: [],
      stats: {
        totalPayments: 0,
        duplicateTxHashes: 0,
        missingOnchainData: 0,
        unprocessedTransactions: 0
      }
    };

    try {
      // 1. Check for duplicate txHash in PaymentIntent
      const duplicateTxHashes = await prisma.$queryRaw<Array<{txHash: string; count: bigint}>>`
        SELECT "txHash", COUNT(*) as count 
        FROM "PaymentIntent" 
        WHERE "txHash" IS NOT NULL 
        GROUP BY "txHash" 
        HAVING COUNT(*) > 1
      `;

      if (duplicateTxHashes.length > 0) {
        result.errors.push(`Found ${duplicateTxHashes.length} duplicate txHash in PaymentIntent table`);
        result.stats.duplicateTxHashes = duplicateTxHashes.length;
        result.success = false;
      }

      // 2. Check for confirmed payments without onchain data
      const missingOnchainData = await prisma.paymentIntent.count({
        where: {
          status: PaymentStatus.CONFIRMED,
          OR: [
            { blockNumber: null },
            { processedAt: null },
            { actualAmountReceived: null }
          ]
        }
      });

      if (missingOnchainData > 0) {
        result.warnings.push(`Found ${missingOnchainData} confirmed payments with missing onchain data`);
        result.stats.missingOnchainData = missingOnchainData;
      }

      // 3. Check for orphaned processed transactions
      const unprocessedTransactions = await prisma.processedTransaction.count({
        where: {
          paymentIntentId: null
        }
      });

      if (unprocessedTransactions > 0) {
        result.warnings.push(`Found ${unprocessedTransactions} processed transactions without matched payment intents`);
        result.stats.unprocessedTransactions = unprocessedTransactions;
      }

      // 4. Get overall stats
      result.stats.totalPayments = await prisma.paymentIntent.count();

      // 5. Check for potential race conditions
      const raceConditions = await this.checkRaceConditions();
      if (raceConditions.length > 0) {
        result.errors.push(...raceConditions);
        result.success = false;
      }

      this.logger.info({ result }, 'payment system validation completed');
      return result;

    } catch (error) {
      result.errors.push(`Validation failed: ${error}`);
      result.success = false;
      return result;
    }
  }

  /**
   * ✅ Check for potential race conditions in payment processing
   */
  private async checkRaceConditions(): Promise<string[]> {
    const errors: string[] = [];

    // Check for confirmed payments with same txHash but different onchain data
    const conflictingPayments = await prisma.$queryRaw<Array<{
      txHash: string;
      count: bigint;
      blockNumbers: string;
    }>>`
      SELECT 
        "txHash",
        COUNT(*) as count,
        STRING_AGG(DISTINCT "blockNumber"::text, ',') as blockNumbers
      FROM "PaymentIntent" 
      WHERE "txHash" IS NOT NULL 
        AND "status" = 'CONFIRMED'
        AND "blockNumber" IS NOT NULL
      GROUP BY "txHash" 
      HAVING COUNT(DISTINCT "blockNumber") > 1
    `;

    if (conflictingPayments.length > 0) {
      errors.push(`Found ${conflictingPayments.length} transactions with conflicting onchain data`);
    }

    return errors;
  }

  /**
   * ✅ Test duplicate prevention mechanism
   */
  async testDuplicatePrevention(txHash: string, chainId: number): Promise<boolean> {
    try {
      // Simulate processing same transaction twice
      const processedTransaction1 = await prisma.processedTransaction.create({
        data: {
          txHash,
          blockNumber: BigInt(12345),
          blockHash: '0xtest123',
          chainId,
          logIndex: 0,
          tokenAddress: '0xdac17f958d2ee523a2206206994597c13d831ec7', // USDT
          fromAddress: '0xtest1',
          toAddress: '0xtest2', 
          amount: '1000000', // 1 USDT
          metadata: { test: true }
        }
      });

      // Try to create duplicate - should fail
      try {
        await prisma.processedTransaction.create({
          data: {
            txHash,
            blockNumber: BigInt(12345),
            blockHash: '0xtest123',
            chainId,
            logIndex: 0,
            tokenAddress: '0xdac17f958d2ee523a2206206994597c13d831ec7',
            fromAddress: '0xtest1',
            toAddress: '0xtest2',
            amount: '1000000',
            metadata: { test: true }
          }
        });

        // If we reach here, duplicate prevention failed
        await prisma.processedTransaction.delete({ where: { id: processedTransaction1.id } });
        return false;

      } catch (error: any) {
        // Expected: should fail with unique constraint violation
        if (error.code === 'P2002') {
          await prisma.processedTransaction.delete({ where: { id: processedTransaction1.id } });
          return true; // Duplicate prevention working
        }
        throw error;
      }

    } catch (error) {
      this.logger.error({ error, txHash, chainId }, 'duplicate prevention test failed');
      return false;
    }
  }

  /**
   * ✅ Cleanup test data
   */
  async cleanupTestData(): Promise<void> {
    await prisma.processedTransaction.deleteMany({
      where: {
        metadata: {
          path: ['test'],
          equals: true
        }
      }
    });

    await prisma.paymentIntent.deleteMany({
      where: {
        metadata: {
          path: ['test'],
          equals: true
        }
      }
    });

    this.logger.info('test data cleanup completed');
  }

  /**
   * ✅ Generate system health report
   */
  async generateHealthReport(): Promise<{
    healthy: boolean;
    uptime: number;
    stats: {
      totalPayments: number;
      confirmedPayments: number;
      pendingPayments: number;
      failedPayments: number;
      processedTransactions: number;
      averageConfirmationTime: number;
    };
    lastProcessedBlock: number | null;
  }> {
    const [
      totalPayments,
      confirmedPayments,
      pendingPayments,
      failedPayments,
      processedTransactions,
      watcherState,
      avgConfirmationTime
    ] = await Promise.all([
      prisma.paymentIntent.count(),
      prisma.paymentIntent.count({ where: { status: PaymentStatus.CONFIRMED } }),
      prisma.paymentIntent.count({ where: { status: PaymentStatus.PENDING } }),
      prisma.paymentIntent.count({ where: { status: PaymentStatus.FAILED } }),
      prisma.processedTransaction.count(),
      prisma.watcherState.findFirst(),
      prisma.$queryRaw<Array<{ avg: number }>>`
        SELECT AVG(EXTRACT(EPOCH FROM ("processedAt" - "createdAt"))) as avg
        FROM "PaymentIntent" 
        WHERE "status" = 'CONFIRMED' 
          AND "processedAt" IS NOT NULL 
          AND "createdAt" > NOW() - INTERVAL '24 hours'
      `
    ]);

    const healthy = pendingPayments < 100 && failedPayments / Math.max(1, totalPayments) < 0.05;

    return {
      healthy,
      uptime: process.uptime(),
      stats: {
        totalPayments,
        confirmedPayments,
        pendingPayments,
        failedPayments,
        processedTransactions,
        averageConfirmationTime: avgConfirmationTime[0]?.avg || 0
      },
      lastProcessedBlock: watcherState?.lastProcessedBlock || null
    };
  }
}
