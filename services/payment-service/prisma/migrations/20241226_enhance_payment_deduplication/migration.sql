-- ✅ Enhanced Payment Service Migration: Duplicate Prevention & Onchain Data Storage
-- Migration date: 2024-12-26
-- Description: Add comprehensive onchain data storage and transaction deduplication

-- Step 1: Add new columns to PaymentIntent table
ALTER TABLE "PaymentIntent" 
ADD COLUMN "blockNumber" BIGINT,
ADD COLUMN "blockHash" VARCHAR(66),
ADD COLUMN "gasUsed" BIGINT,
ADD COLUMN "gasPrice" BIGINT, 
ADD COLUMN "logIndex" INTEGER,
ADD COLUMN "transactionIndex" INTEGER,
ADD COLUMN "actualAmountReceived" TEXT,
ADD COLUMN "onchainMetadata" JSONB,
ADD COLUMN "processedAt" TIMESTAMP(3);

-- Step 2: Create new ProcessedTransaction table for deduplication
CREATE TABLE "ProcessedTransaction" (
    "id" TEXT NOT NULL,
    "txHash" TEXT NOT NULL,
    "blockNumber" BIGINT NOT NULL,
    "blockHash" TEXT NOT NULL,
    "chainId" INTEGER NOT NULL,
    "logIndex" INTEGER NOT NULL,
    "tokenAddress" TEXT NOT NULL,
    "fromAddress" TEXT NOT NULL,
    "toAddress" TEXT NOT NULL,
    "amount" TEXT NOT NULL,
    "paymentIntentId" TEXT,
    "processedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "metadata" JSONB,

    CONSTRAINT "ProcessedTransaction_pkey" PRIMARY KEY ("id")
);

-- Step 3: Add indexes for efficient queries
CREATE INDEX "PaymentIntent_txHash_status_idx" ON "PaymentIntent"("txHash", "status");
CREATE INDEX "PaymentIntent_chainId_blockNumber_idx" ON "PaymentIntent"("chainId", "blockNumber");
CREATE INDEX "PaymentIntent_status_expiresAt_idx" ON "PaymentIntent"("status", "expiresAt");

CREATE UNIQUE INDEX "ProcessedTransaction_txHash_key" ON "ProcessedTransaction"("txHash");
CREATE UNIQUE INDEX "ProcessedTransaction_txHash_logIndex_chainId_key" ON "ProcessedTransaction"("txHash", "logIndex", "chainId");
CREATE INDEX "ProcessedTransaction_blockNumber_chainId_idx" ON "ProcessedTransaction"("blockNumber", "chainId");
CREATE INDEX "ProcessedTransaction_txHash_chainId_idx" ON "ProcessedTransaction"("txHash", "chainId");

-- Step 4: Add comments for documentation
COMMENT ON TABLE "ProcessedTransaction" IS 'Tracks all blockchain transactions processed by the payment watcher to prevent duplicates';
COMMENT ON COLUMN "PaymentIntent"."blockNumber" IS 'Block number where payment transaction was mined';
COMMENT ON COLUMN "PaymentIntent"."actualAmountReceived" IS 'Actual amount received from blockchain (may differ from expected due to precision)';
COMMENT ON COLUMN "PaymentIntent"."processedAt" IS 'Timestamp when payment was processed by watcher service';
COMMENT ON COLUMN "ProcessedTransaction"."logIndex" IS 'Index of the transfer event log within the transaction';

-- Step 5: Create function to cleanup old processed transactions (optional, for maintenance)
CREATE OR REPLACE FUNCTION cleanup_old_processed_transactions(days_old INTEGER DEFAULT 90)
RETURNS INTEGER AS $$
DECLARE
    deleted_count INTEGER;
BEGIN
    DELETE FROM "ProcessedTransaction" 
    WHERE "processedAt" < NOW() - INTERVAL '1 day' * days_old
    AND "paymentIntentId" IS NULL; -- Only cleanup unmatched transactions
    
    GET DIAGNOSTICS deleted_count = ROW_COUNT;
    RETURN deleted_count;
END;
$$ LANGUAGE plpgsql;

-- Step 6: Add trigger to automatically cleanup old entries (runs weekly)
-- Note: This is optional and should be reviewed based on requirements
-- CREATE EXTENSION IF NOT EXISTS pg_cron;
-- SELECT cron.schedule('cleanup-old-transactions', '0 2 * * 0', 'SELECT cleanup_old_processed_transactions(90);');
