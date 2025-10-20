import { ethers } from 'ethers';
import type pino from 'pino';
import { PrismaClient } from '@prisma/client';
import { env } from '../config/env';
import { ERC20_ABI_MIN, ERC20_TRANSFER_TOPIC, getPublicJsonRpcProvider } from '../utils/ethers.utils';
import { PaymentStatus } from '../types/payment.types';
import { paymentsService } from './payments.service';
import { PaymentErrorHandler, PaymentErrorCode } from '../utils/payment-error-handler';

const prisma = new PrismaClient();
const db = prisma as any;

export async function startWatcherIfEnabled(logger: pino.Logger) {
  // Always enabled for now; could be toggled by env later
  await new Watcher(logger).start();
}

class Watcher {
  private readonly logger: pino.Logger;
  private readonly provider = getPublicJsonRpcProvider();
  private readonly usdt: ethers.Contract | null;
  private readonly usdc: ethers.Contract | null;
  private readonly treasury: string;
  private readonly chainId: number = env.NETWORK === 'amoy' ? env.TESTNET_CHAIN_ID : env.CHAIN_ID;
  private readonly stateKey: string = `chain-${env.NETWORK === 'amoy' ? env.TESTNET_CHAIN_ID : env.CHAIN_ID}`;
  private timer?: NodeJS.Timeout;
  private readonly errorHandler: PaymentErrorHandler;
  private failedTicks: number = 0;
  private readonly maxFailedTicks: number = 10;

  constructor(logger: pino.Logger) {
    this.logger = logger.child({ module: 'watcher' });
    this.errorHandler = new PaymentErrorHandler(this.logger);

    const usdtAddress = env.NETWORK === 'amoy' && env.TESTNET_USDT_CONTRACT_ADDRESS ? env.TESTNET_USDT_CONTRACT_ADDRESS : env.USDT_CONTRACT_ADDRESS;
    this.usdt = usdtAddress && ethers.isAddress(usdtAddress)
      ? new ethers.Contract(usdtAddress, ERC20_ABI_MIN, this.provider)
      : null;

    const usdcAddress = env.NETWORK === 'amoy' ? env.TESTNET_USDC_CONTRACT_ADDRESS : env.USDC_CONTRACT_ADDRESS;
    this.usdc = usdcAddress && ethers.isAddress(usdcAddress)
      ? new ethers.Contract(usdcAddress, ERC20_ABI_MIN, this.provider)
      : null;

    const treasuryRaw = env.NETWORK === 'amoy' && env.TESTNET_TREASURY_ADDRESS ? env.TESTNET_TREASURY_ADDRESS : env.TREASURY_ADDRESS;
    if (!ethers.isAddress(treasuryRaw)) {
      throw new Error('Invalid treasury address for current NETWORK');
    }
    this.treasury = treasuryRaw;
  }

  async start() {
    await this.ensureState();
    
    // ✅ Enhanced error handling for initial tick
    try {
      await this.errorHandler.retryWithBackoff(
        () => this.tick(),
        3,
        2000,
        'initial-tick'
      );
    } catch (error) {
      this.logger.error({ error }, 'initial tick failed after retries');
    }
    
    // ✅ Timer with circuit breaker pattern
    this.timer = setInterval(() => this.safeTick(), env.POLL_INTERVAL_MS);
    this.logger.info('payment watcher started with enhanced error handling');
  }
  
  /**
   * ✅ Safe tick with circuit breaker pattern
   */
  private async safeTick() {
    try {
      await this.errorHandler.retryWithBackoff(
        () => this.tick(),
        2, // Fewer retries in timer to avoid blocking
        1000,
        'scheduled-tick'
      );
      
      // Reset failure counter on success
      this.failedTicks = 0;
      
    } catch (error) {
      this.failedTicks++;
      this.logger.error({ 
        error, 
        failedTicks: this.failedTicks,
        maxFailedTicks: this.maxFailedTicks 
      }, 'tick failed');
      
      // ✅ Circuit breaker: stop watcher if too many failures
      if (this.failedTicks >= this.maxFailedTicks) {
        this.logger.fatal('too many failed ticks, stopping watcher');
        this.stop();
        // Could emit alert/notification here
        process.exit(1); // Force restart by process manager
      }
    }
  }
  
  /**
   * Stop watcher gracefully
   */
  stop() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = undefined;
      this.logger.info('payment watcher stopped');
    }
  }

  async ensureState() {
    const last = await db.watcherState.findUnique({ where: { key: this.stateKey } });
    if (!last) {
      const currentBlock = await this.provider.getBlockNumber();
      const backfill = 1000; // scan a recent window to catch recent payments
      const start = Math.max(0, currentBlock - env.REQUIRED_CONFIRMATIONS - backfill);
      await db.watcherState.create({ data: { key: this.stateKey, lastProcessedBlock: start } });
    }
  }

  async tick() {
    const state = await db.watcherState.findUniqueOrThrow({ where: { key: this.stateKey } });
    const current = await this.provider.getBlockNumber();
    const target = current - env.REQUIRED_CONFIRMATIONS; // confirmations safety
    if (target <= state.lastProcessedBlock) return;

    const fromBlock = Math.max(0, state.lastProcessedBlock + 1);
    const toBlock = Math.min(fromBlock + 3_000, target); // chunked scan

    const toTopic = ethers.zeroPadValue(this.treasury, 32).toLowerCase();
    
    // ✅ Process USDT logs with enhanced error handling
    if (this.usdt) {
      try {
        const logs = await this.provider.getLogs({
          address: this.usdt.target as string,
          topics: [ERC20_TRANSFER_TOPIC, null, toTopic],
          fromBlock,
          toBlock,
        });

        this.logger.debug({ fromBlock, toBlock, count: logs.length, token: 'USDT' }, 'fetched logs');

        for (const log of logs) {
          try {
            // ✅ Wrap individual log processing in error handler
            await this.errorHandler.retryWithBackoff(
              () => this.processUSDTLog(log),
              2, // Quick retries for individual logs
              500,
              `usdt-log-${log.transactionHash}-${log.logIndex}`
            );
          } catch (error) {
            this.logger.error({ error, log }, 'failed to process USDT log after retries, skipping');
            continue; // Skip this log but continue with others
          }
        }
      } catch (error) {
        this.logger.error({ error, fromBlock, toBlock }, 'failed to fetch USDT logs');
        throw error; // Re-throw to trigger main retry logic
      }
    }

    // ✅ Process USDC logs with enhanced error handling
    if (this.usdc) {
      try {
        const logsUSDC = await this.provider.getLogs({
          address: this.usdc.target as string,
          topics: [ERC20_TRANSFER_TOPIC, null, toTopic],
          fromBlock,
          toBlock,
        });

        for (const log of logsUSDC) {
          try {
            // ✅ Wrap individual log processing in error handler
            await this.errorHandler.retryWithBackoff(
              () => this.processUSDCLog(log),
              2, // Quick retries for individual logs
              500,
              `usdc-log-${log.transactionHash}-${log.logIndex}`
            );
          } catch (error) {
            this.logger.error({ error, log }, 'failed to process USDC log after retries, skipping');
            continue; // Skip this log but continue with others
          }
        }
      } catch (error) {
        this.logger.error({ error, fromBlock, toBlock }, 'failed to fetch USDC logs');
        throw error; // Re-throw to trigger main retry logic
      }
    }

    // ✅ Update state only after successful processing
    await db.watcherState.update({ where: { key: this.stateKey }, data: { lastProcessedBlock: toBlock } });
  }
  
  /**
   * ✅ Extract USDT log processing to separate method for better error handling
   */
  private async processUSDTLog(log: any): Promise<void> {
    const parsed = this.usdt!.interface.parseLog({ topics: log.topics, data: log.data }) as any;
    if (!parsed || !parsed.args) return;
    
    const from = (parsed.args[0] as string).toLowerCase();
    const to = (parsed.args[1] as string).toLowerCase();
    const value: bigint = parsed.args[2] as bigint;

    // ✅ NEW: Check if transaction already processed (DUPLICATE PREVENTION)
    const isProcessed = await paymentsService.isTransactionProcessed(
      log.transactionHash,
      this.chainId
    );
    
    if (isProcessed) {
      this.logger.debug({ txHash: log.transactionHash }, 'transaction already processed, skipping');
      return;
    }

    // ✅ Get additional onchain data
    const receipt = await this.provider.getTransactionReceipt(log.transactionHash);
    const transaction = await this.provider.getTransaction(log.transactionHash);
    const block = await this.provider.getBlock(log.blockNumber);

    // ✅ Mark transaction as processed FIRST (prevents duplicates)
    await paymentsService.markTransactionProcessed({
      txHash: log.transactionHash,
      blockNumber: BigInt(log.blockNumber),
      blockHash: block?.hash || '',
      chainId: this.chainId,
      logIndex: log.logIndex,
      tokenAddress: this.usdt!.target as string,
      fromAddress: from,
      toAddress: to,
      amount: value.toString(),
      metadata: {
        gasUsed: receipt?.gasUsed?.toString(),
        gasPrice: transaction?.gasPrice?.toString(),
        transactionIndex: receipt?.transactionIndex,
        timestamp: block?.timestamp
      }
    });

    // Find an active intent that matches amount and optional fromAddress
    // We allow a small skew in BPS to avoid precision issues
    const intents = await db.paymentIntent.findMany({
      where: {
        status: { in: [PaymentStatus.CREATED, PaymentStatus.PENDING] },
        expiresAt: { gt: new Date() },
        toAddress: to,
        tokenSymbol: 'USDT',
        chainId: env.NETWORK === 'amoy' ? env.TESTNET_CHAIN_ID : env.CHAIN_ID,
        txHash: null, // ✅ Only match intents without txHash assigned
      },
      take: 50,
    });

    let matchedIntent: any = null;
    
    for (const intent of intents) {
      const expected = BigInt(Math.round(parseFloat(intent.amountToken) * 10 ** 6));
      const skew = (expected * BigInt(env.ALLOWED_SKEW_BPS)) / BigInt(10_000);
      const min = expected - skew;
      const max = expected + skew;

      const fromMatches = !intent.fromAddress || intent.fromAddress === from;
      const amountMatches = value >= min && value <= max;

      if (fromMatches && amountMatches) {
        matchedIntent = intent;
        break; // ✅ Take first match only
      }
    }

    if (matchedIntent) {
      await db.$transaction(async (tx: any) => {
        const reloaded = await tx.paymentIntent.findUnique({ where: { id: matchedIntent.id } });
        if (!reloaded || reloaded.status === PaymentStatus.CONFIRMED) return;

        // ✅ Use enhanced markConfirmed with full onchain data
        await paymentsService.markConfirmed(matchedIntent.id, {
          txHash: log.transactionHash,
          confirmations: env.REQUIRED_CONFIRMATIONS,
          blockNumber: BigInt(log.blockNumber),
          blockHash: block?.hash,
          gasUsed: receipt?.gasUsed,
          gasPrice: transaction?.gasPrice,
          logIndex: log.logIndex,
          transactionIndex: receipt?.transactionIndex,
          actualAmountReceived: value.toString(),
          onchainMetadata: {
            blockTimestamp: block?.timestamp,
            contractAddress: this.usdt!.target as string,
            eventSignature: 'Transfer(address,address,uint256)'
          }
        });
        
        // ✅ Update processed transaction with matched intent
        await tx.processedTransaction.update({
          where: {
            txHash_logIndex_chainId: {
              txHash: log.transactionHash,
              logIndex: log.logIndex,
              chainId: this.chainId
            }
          },
          data: { paymentIntentId: matchedIntent.id }
        });
      });

      this.logger.info({ 
        id: matchedIntent.id, 
        txHash: log.transactionHash,
        blockNumber: log.blockNumber,
        amount: value.toString()
      }, 'payment confirmed with full onchain data');
    } else {
      this.logger.warn({ 
        txHash: log.transactionHash,
        from, to, value: value.toString()
      }, 'no matching payment intent found for transaction');
    }
  }
  
  /**
   * ✅ Extract USDC log processing to separate method for better error handling
   */
  private async processUSDCLog(log: any): Promise<void> {
    const parsed = this.usdc!.interface.parseLog({ topics: log.topics, data: log.data }) as any;
    if (!parsed || !parsed.args) return;
    
    const from = (parsed.args[0] as string).toLowerCase();
    const to = (parsed.args[1] as string).toLowerCase();
    const value: bigint = parsed.args[2] as bigint;

    // ✅ NEW: Check if transaction already processed (DUPLICATE PREVENTION)
    const isProcessedUSDC = await paymentsService.isTransactionProcessed(
      log.transactionHash,
      this.chainId
    );
    
    if (isProcessedUSDC) {
      this.logger.debug({ txHash: log.transactionHash }, 'USDC transaction already processed, skipping');
      return;
    }

    // ✅ Get additional onchain data
    const receiptUSDC = await this.provider.getTransactionReceipt(log.transactionHash);
    const transactionUSDC = await this.provider.getTransaction(log.transactionHash);
    const blockUSDC = await this.provider.getBlock(log.blockNumber);

    // ✅ Mark transaction as processed FIRST (prevents duplicates)
    await paymentsService.markTransactionProcessed({
      txHash: log.transactionHash,
      blockNumber: BigInt(log.blockNumber),
      blockHash: blockUSDC?.hash || '',
      chainId: this.chainId,
      logIndex: log.logIndex,
      tokenAddress: this.usdc!.target as string,
      fromAddress: from,
      toAddress: to,
      amount: value.toString(),
      metadata: {
        gasUsed: receiptUSDC?.gasUsed?.toString(),
        gasPrice: transactionUSDC?.gasPrice?.toString(),
        transactionIndex: receiptUSDC?.transactionIndex,
        timestamp: blockUSDC?.timestamp
      }
    });

    const intents = await db.paymentIntent.findMany({
      where: {
        status: { in: [PaymentStatus.CREATED, PaymentStatus.PENDING] },
        expiresAt: { gt: new Date() },
        toAddress: to,
        tokenSymbol: 'USDC',
        chainId: env.NETWORK === 'amoy' ? env.TESTNET_CHAIN_ID : env.CHAIN_ID,
        txHash: null, // ✅ Only match intents without txHash assigned
      },
      take: 50,
    });

    let matchedIntentUSDC: any = null;
    
    for (const intent of intents) {
      const expected = BigInt(Math.round(parseFloat(intent.amountToken) * 10 ** 6));
      const skew = (expected * BigInt(env.ALLOWED_SKEW_BPS)) / BigInt(10_000);
      const min = expected - skew;
      const max = expected + skew;

      const fromMatches = !intent.fromAddress || intent.fromAddress === from;
      const amountMatches = value >= min && value <= max;

      if (fromMatches && amountMatches) {
        matchedIntentUSDC = intent;
        break; // ✅ Take first match only
      }
    }

    if (matchedIntentUSDC) {
      await db.$transaction(async (tx: any) => {
        const reloaded = await tx.paymentIntent.findUnique({ where: { id: matchedIntentUSDC.id } });
        if (!reloaded || reloaded.status === PaymentStatus.CONFIRMED) return;

        // ✅ Use enhanced markConfirmed with full onchain data
        await paymentsService.markConfirmed(matchedIntentUSDC.id, {
          txHash: log.transactionHash,
          confirmations: env.REQUIRED_CONFIRMATIONS,
          blockNumber: BigInt(log.blockNumber),
          blockHash: blockUSDC?.hash,
          gasUsed: receiptUSDC?.gasUsed,
          gasPrice: transactionUSDC?.gasPrice,
          logIndex: log.logIndex,
          transactionIndex: receiptUSDC?.transactionIndex,
          actualAmountReceived: value.toString(),
          onchainMetadata: {
            blockTimestamp: blockUSDC?.timestamp,
            contractAddress: this.usdc!.target as string,
            eventSignature: 'Transfer(address,address,uint256)'
          }
        });
        
        // ✅ Update processed transaction with matched intent
        await tx.processedTransaction.update({
          where: {
            txHash_logIndex_chainId: {
              txHash: log.transactionHash,
              logIndex: log.logIndex,
              chainId: this.chainId
            }
          },
          data: { paymentIntentId: matchedIntentUSDC.id }
        });
      });

      this.logger.info({ 
        id: matchedIntentUSDC.id, 
        txHash: log.transactionHash,
        blockNumber: log.blockNumber,
        amount: value.toString(),
        token: 'USDC'
      }, 'payment confirmed with full onchain data (USDC)');
    } else {
      this.logger.warn({ 
        txHash: log.transactionHash,
        from, to, value: value.toString(),
        token: 'USDC'
      }, 'no matching payment intent found for USDC transaction');
    }
  }
}
