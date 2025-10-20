import { PrismaClient } from '@prisma/client';
import { env } from '../config/env';
import { TOKEN_CONFIG } from '../config/token.config';
import { CreatePaymentIntentInput, PaymentIntentDTO, PaymentStatus } from '../types/payment.types';

const prisma = new PrismaClient();
const db = prisma as any;

function nowPlus(seconds: number): Date {
  return new Date(Date.now() + seconds * 1000);
}

function getCurrentChainId(): number {
  return env.NETWORK === 'amoy' ? env.TESTNET_CHAIN_ID : env.CHAIN_ID;
}

function getTreasuryAddress(): string {
  if (env.NETWORK === 'amoy' && env.TESTNET_TREASURY_ADDRESS) {
    return env.TESTNET_TREASURY_ADDRESS.toLowerCase();
  }
  return env.TREASURY_ADDRESS.toLowerCase();
}

export class PaymentsService {
  // ✅ NEW: Check if transaction already processed
  async isTransactionProcessed(txHash: string, chainId: number): Promise<boolean> {
    const processed = await db.processedTransaction.findFirst({
      where: { txHash, chainId }
    });
    return !!processed;
  }
  
  // ✅ NEW: Mark transaction as processed (idempotent)
  async markTransactionProcessed({
    txHash,
    blockNumber,
    blockHash, 
    chainId,
    logIndex,
    tokenAddress,
    fromAddress,
    toAddress,
    amount,
    paymentIntentId,
    metadata
  }: {
    txHash: string;
    blockNumber: bigint;
    blockHash: string;
    chainId: number;
    logIndex: number;
    tokenAddress: string;
    fromAddress: string;
    toAddress: string;
    amount: string;
    paymentIntentId?: string;
    metadata?: any;
  }): Promise<void> {
    try {
      await db.processedTransaction.create({
        data: {
          txHash,
          blockNumber,
          blockHash,
          chainId,
          logIndex,
          tokenAddress,
          fromAddress,
          toAddress,
          amount,
          paymentIntentId,
          metadata
        }
      });
    } catch (error: any) {
      // If unique constraint violation, transaction already processed (idempotent)
      if (error.code === 'P2002') {
        console.warn(`Transaction ${txHash} already processed, skipping...`);
        return;
      }
      throw error;
    }
  }

  async createIntent(input: CreatePaymentIntentInput): Promise<PaymentIntentDTO> {
    const decimals = TOKEN_CONFIG[input.tokenSymbol].decimals;

    // In real-world, call price oracle here. For draft: assume 1 USDT ~ 1 USD
    const quoteRate = 1; // 1 USDT per 1 USD

    const amountTokenHuman = (input.amountFiat / quoteRate).toFixed(decimals);
    const expiresAt = nowPlus(env.QUOTE_TTL_SECONDS);

    const record = await db.paymentIntent.create({
      data: {
        userId: input.userId ?? null,
        status: PaymentStatus.CREATED,
        amountFiat: input.amountFiat.toString(),
        currencyFiat: input.currencyFiat,
        tokenSymbol: input.tokenSymbol,
        chainId: input.chainId ?? getCurrentChainId(),
        amountToken: amountTokenHuman,
        fromAddress: input.fromAddress?.toLowerCase() ?? null,
        toAddress: getTreasuryAddress(),
        quoteRate: quoteRate.toString(),
        expiresAt,
        metadata: input.metadata ?? {},
      },
    });

    return {
      id: record.id,
      status: record.status as PaymentStatus,
      amountFiat: record.amountFiat,
      currencyFiat: record.currencyFiat,
      tokenSymbol: record.tokenSymbol,
      chainId: record.chainId,
      amountToken: record.amountToken,
      toAddress: record.toAddress,
      fromAddress: record.fromAddress ?? undefined,
      expiresAt: record.expiresAt.toISOString(),
    };
  }

  async getIntent(id: string): Promise<PaymentIntentDTO | null> {
    const r = await db.paymentIntent.findUnique({ where: { id } });
    if (!r) return null;
    return {
      id: r.id,
      status: r.status as PaymentStatus,
      amountFiat: r.amountFiat,
      currencyFiat: r.currencyFiat,
      tokenSymbol: r.tokenSymbol,
      chainId: r.chainId,
      amountToken: r.amountToken,
      toAddress: r.toAddress,
      fromAddress: r.fromAddress ?? undefined,
      expiresAt: r.expiresAt.toISOString(),
      metadata: r.metadata, // 🔧 FIX: Include metadata in response
    };
  }

  async attachPayerAddress(id: string, fromAddress: string): Promise<PaymentIntentDTO | null> {
    const r = await db.paymentIntent.update({
      where: { id },
      data: { fromAddress: fromAddress.toLowerCase() },
    });
    return {
      id: r.id,
      status: r.status as PaymentStatus,
      amountFiat: r.amountFiat,
      currencyFiat: r.currencyFiat,
      tokenSymbol: r.tokenSymbol,
      chainId: r.chainId,
      amountToken: r.amountToken,
      toAddress: r.toAddress,
      fromAddress: r.fromAddress ?? undefined,
      expiresAt: r.expiresAt.toISOString(),
    };
  }

  async markPending(id: string) {
    await db.paymentIntent.update({ where: { id }, data: { status: PaymentStatus.PENDING } });
  }

  // ✅ ENHANCED: Mark confirmed with full onchain data
  async markConfirmed(id: string, onchainData: {
    txHash: string;
    confirmations: number;
    blockNumber?: bigint;
    blockHash?: string;
    gasUsed?: bigint;
    gasPrice?: bigint;
    logIndex?: number;
    transactionIndex?: number;
    actualAmountReceived?: string;
    onchainMetadata?: any;
  }) {
    const updateData: any = {
      status: PaymentStatus.CONFIRMED,
      txHash: onchainData.txHash,
      confirmations: onchainData.confirmations,
      processedAt: new Date()
    };
    
    // ✅ Add onchain data if available
    if (onchainData.blockNumber) updateData.blockNumber = onchainData.blockNumber;
    if (onchainData.blockHash) updateData.blockHash = onchainData.blockHash;
    if (onchainData.gasUsed) updateData.gasUsed = onchainData.gasUsed;
    if (onchainData.gasPrice) updateData.gasPrice = onchainData.gasPrice;
    if (onchainData.logIndex !== undefined) updateData.logIndex = onchainData.logIndex;
    if (onchainData.transactionIndex !== undefined) updateData.transactionIndex = onchainData.transactionIndex;
    if (onchainData.actualAmountReceived) updateData.actualAmountReceived = onchainData.actualAmountReceived;
    if (onchainData.onchainMetadata) updateData.onchainMetadata = onchainData.onchainMetadata;
    
    await db.paymentIntent.update({
      where: { id },
      data: updateData,
    });
    
    await db.paymentEvent.create({
      data: { 
        paymentId: id, 
        type: 'CONFIRMED', 
        payload: { 
          ...onchainData,
          blockNumber: onchainData.blockNumber?.toString(),
          gasUsed: onchainData.gasUsed?.toString(),
          gasPrice: onchainData.gasPrice?.toString()
        } 
      },
    });
  }

  async expireOverdueIntents() {
    await db.paymentIntent.updateMany({
      where: { status: PaymentStatus.CREATED, expiresAt: { lt: new Date() } },
      data: { status: PaymentStatus.EXPIRED },
    });
  }
}

export const paymentsService = new PaymentsService();


