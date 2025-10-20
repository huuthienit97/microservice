-- CreateTable
CREATE TABLE "wallets" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "organization_id" TEXT,
    "wallet_type" VARCHAR(20) NOT NULL,
    "currency" VARCHAR(10) NOT NULL DEFAULT 'USD',
    "balance" DECIMAL(15,4) NOT NULL DEFAULT 0.0000,
    "available_balance" DECIMAL(15,4) NOT NULL DEFAULT 0.0000,
    "pending_balance" DECIMAL(15,4) NOT NULL DEFAULT 0.0000,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_default" BOOLEAN NOT NULL DEFAULT false,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "wallets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "wallet_transactions" (
    "id" TEXT NOT NULL,
    "wallet_id" TEXT NOT NULL,
    "related_wallet_id" TEXT,
    "transaction_type" VARCHAR(20) NOT NULL,
    "amount" DECIMAL(15,4) NOT NULL,
    "balance_before" DECIMAL(15,4) NOT NULL,
    "balance_after" DECIMAL(15,4) NOT NULL,
    "currency" VARCHAR(10) NOT NULL,
    "status" VARCHAR(20) NOT NULL DEFAULT 'pending',
    "source_type" VARCHAR(30) NOT NULL,
    "source_id" VARCHAR(50),
    "description" TEXT,
    "metadata" JSONB DEFAULT '{}',
    "processed_by" TEXT,
    "processed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "wallet_transactions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payment_methods" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "method_type" VARCHAR(20) NOT NULL,
    "provider" VARCHAR(30) NOT NULL,
    "encrypted_data" JSONB NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_default" BOOLEAN NOT NULL DEFAULT false,
    "expires_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "payment_methods_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "exchange_rates" (
    "id" TEXT NOT NULL,
    "from_currency" VARCHAR(10) NOT NULL,
    "to_currency" VARCHAR(10) NOT NULL,
    "rate" DECIMAL(12,6) NOT NULL,
    "provider" VARCHAR(30) NOT NULL DEFAULT 'SYSTEM',
    "effective_from" TIMESTAMP(3) NOT NULL,
    "effective_to" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "exchange_rates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "transaction_limits" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "limit_type" VARCHAR(20) NOT NULL,
    "daily_limit" DECIMAL(15,4) NOT NULL DEFAULT 1000.0000,
    "monthly_limit" DECIMAL(15,4) NOT NULL DEFAULT 30000.0000,
    "per_transaction_limit" DECIMAL(15,4) NOT NULL DEFAULT 5000.0000,
    "currency" VARCHAR(10) NOT NULL DEFAULT 'USD',
    "effective_from" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "effective_to" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "transaction_limits_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "wallet_addresses" (
    "id" TEXT NOT NULL,
    "wallet_id" TEXT NOT NULL,
    "address_type" VARCHAR(20) NOT NULL,
    "address" VARCHAR(100) NOT NULL,
    "network" VARCHAR(20) NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "wallet_addresses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "wallet_audit_logs" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "action" VARCHAR(50) NOT NULL,
    "resource_type" VARCHAR(30) NOT NULL,
    "resource_id" TEXT NOT NULL,
    "old_values" JSONB,
    "new_values" JSONB,
    "ip_address" INET,
    "user_agent" TEXT,
    "performed_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "wallet_audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "fraud_detection_logs" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "transaction_id" TEXT,
    "risk_score" DECIMAL(5,2) NOT NULL,
    "risk_factors" JSONB NOT NULL,
    "action_taken" VARCHAR(20) NOT NULL,
    "status" VARCHAR(20) NOT NULL DEFAULT 'pending',
    "reviewed_by" TEXT,
    "reviewed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "fraud_detection_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ppoint_conversions" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "wallet_id" TEXT NOT NULL,
    "transaction_id" TEXT NOT NULL,
    "points_amount" BIGINT NOT NULL,
    "wallet_amount" DECIMAL(15,4) NOT NULL,
    "exchange_rate" DECIMAL(8,4) NOT NULL,
    "conversion_type" VARCHAR(20) NOT NULL,
    "status" VARCHAR(20) NOT NULL DEFAULT 'pending',
    "processed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ppoint_conversions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "nft_transactions" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "wallet_id" TEXT NOT NULL,
    "transaction_id" TEXT NOT NULL,
    "nft_id" TEXT NOT NULL,
    "nft_contract_address" VARCHAR(42),
    "nft_token_id" BIGINT,
    "purchase_price" DECIMAL(15,4) NOT NULL,
    "currency" VARCHAR(10) NOT NULL,
    "seller_id" TEXT,
    "marketplace_fee" DECIMAL(15,4) NOT NULL DEFAULT 0.0000,
    "creator_royalty" DECIMAL(15,4) NOT NULL DEFAULT 0.0000,
    "status" VARCHAR(20) NOT NULL DEFAULT 'pending',
    "blockchain_tx_hash" VARCHAR(66),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "nft_transactions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "transaction_reservations" (
    "id" TEXT NOT NULL,
    "wallet_id" TEXT NOT NULL,
    "amount" DECIMAL(15,4) NOT NULL,
    "currency" VARCHAR(10) NOT NULL,
    "reason" TEXT NOT NULL,
    "status" VARCHAR(20) NOT NULL DEFAULT 'active',
    "expires_at" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "released_at" TIMESTAMP(3),

    CONSTRAINT "transaction_reservations_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "idx_wallets_user_id" ON "wallets"("user_id");

-- CreateIndex
CREATE INDEX "idx_wallets_org_id" ON "wallets"("organization_id");

-- CreateIndex
CREATE INDEX "idx_wallets_currency" ON "wallets"("currency");

-- CreateIndex
CREATE INDEX "idx_wallets_active" ON "wallets"("is_active");

-- CreateIndex
CREATE UNIQUE INDEX "uk_user_currency_default" ON "wallets"("user_id", "currency", "is_default");

-- CreateIndex
CREATE INDEX "idx_transactions_wallet" ON "wallet_transactions"("wallet_id");

-- CreateIndex
CREATE INDEX "idx_transactions_type" ON "wallet_transactions"("transaction_type");

-- CreateIndex
CREATE INDEX "idx_transactions_status" ON "wallet_transactions"("status");

-- CreateIndex
CREATE INDEX "idx_transactions_date" ON "wallet_transactions"("created_at");

-- CreateIndex
CREATE INDEX "idx_transactions_source" ON "wallet_transactions"("source_type", "source_id");

-- CreateIndex
CREATE INDEX "idx_payment_methods_user" ON "payment_methods"("user_id");

-- CreateIndex
CREATE INDEX "idx_payment_methods_type" ON "payment_methods"("method_type");

-- CreateIndex
CREATE INDEX "idx_payment_methods_provider" ON "payment_methods"("provider");

-- CreateIndex
CREATE UNIQUE INDEX "uk_user_default_type" ON "payment_methods"("user_id", "method_type", "is_default");

-- CreateIndex
CREATE INDEX "idx_rates_currencies" ON "exchange_rates"("from_currency", "to_currency");

-- CreateIndex
CREATE INDEX "idx_rates_effective" ON "exchange_rates"("effective_from", "effective_to");

-- CreateIndex
CREATE UNIQUE INDEX "uk_rate_period" ON "exchange_rates"("from_currency", "to_currency", "effective_from");

-- CreateIndex
CREATE INDEX "idx_limits_user" ON "transaction_limits"("user_id");

-- CreateIndex
CREATE INDEX "idx_limits_type" ON "transaction_limits"("limit_type");

-- CreateIndex
CREATE INDEX "idx_limits_effective" ON "transaction_limits"("effective_from", "effective_to");

-- CreateIndex
CREATE UNIQUE INDEX "uk_user_limit_type" ON "transaction_limits"("user_id", "limit_type", "effective_from");

-- CreateIndex
CREATE INDEX "idx_addresses_wallet" ON "wallet_addresses"("wallet_id");

-- CreateIndex
CREATE INDEX "idx_addresses_type" ON "wallet_addresses"("address_type");

-- CreateIndex
CREATE UNIQUE INDEX "uk_address_network" ON "wallet_addresses"("address", "network");

-- CreateIndex
CREATE INDEX "idx_audit_user" ON "wallet_audit_logs"("user_id");

-- CreateIndex
CREATE INDEX "idx_audit_action" ON "wallet_audit_logs"("action");

-- CreateIndex
CREATE INDEX "idx_audit_resource" ON "wallet_audit_logs"("resource_type", "resource_id");

-- CreateIndex
CREATE INDEX "idx_audit_date" ON "wallet_audit_logs"("created_at");

-- CreateIndex
CREATE INDEX "idx_fraud_user" ON "fraud_detection_logs"("user_id");

-- CreateIndex
CREATE INDEX "idx_fraud_score" ON "fraud_detection_logs"("risk_score");

-- CreateIndex
CREATE INDEX "idx_fraud_status" ON "fraud_detection_logs"("status");

-- CreateIndex
CREATE INDEX "idx_fraud_transaction" ON "fraud_detection_logs"("transaction_id");

-- CreateIndex
CREATE INDEX "idx_conversions_user" ON "ppoint_conversions"("user_id");

-- CreateIndex
CREATE INDEX "idx_conversions_wallet" ON "ppoint_conversions"("wallet_id");

-- CreateIndex
CREATE INDEX "idx_conversions_transaction" ON "ppoint_conversions"("transaction_id");

-- CreateIndex
CREATE INDEX "idx_nft_tx_user" ON "nft_transactions"("user_id");

-- CreateIndex
CREATE INDEX "idx_nft_tx_wallet" ON "nft_transactions"("wallet_id");

-- CreateIndex
CREATE INDEX "idx_nft_tx_nft" ON "nft_transactions"("nft_id");

-- CreateIndex
CREATE INDEX "idx_nft_tx_status" ON "nft_transactions"("status");

-- CreateIndex
CREATE INDEX "idx_reservations_wallet" ON "transaction_reservations"("wallet_id");

-- CreateIndex
CREATE INDEX "idx_reservations_status" ON "transaction_reservations"("status");

-- CreateIndex
CREATE INDEX "idx_reservations_expires" ON "transaction_reservations"("expires_at");

-- AddForeignKey
ALTER TABLE "wallet_transactions" ADD CONSTRAINT "wallet_transactions_wallet_id_fkey" FOREIGN KEY ("wallet_id") REFERENCES "wallets"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "wallet_transactions" ADD CONSTRAINT "wallet_transactions_related_wallet_id_fkey" FOREIGN KEY ("related_wallet_id") REFERENCES "wallets"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "wallet_addresses" ADD CONSTRAINT "wallet_addresses_wallet_id_fkey" FOREIGN KEY ("wallet_id") REFERENCES "wallets"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ppoint_conversions" ADD CONSTRAINT "ppoint_conversions_wallet_id_fkey" FOREIGN KEY ("wallet_id") REFERENCES "wallets"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ppoint_conversions" ADD CONSTRAINT "ppoint_conversions_transaction_id_fkey" FOREIGN KEY ("transaction_id") REFERENCES "wallet_transactions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "nft_transactions" ADD CONSTRAINT "nft_transactions_wallet_id_fkey" FOREIGN KEY ("wallet_id") REFERENCES "wallets"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "nft_transactions" ADD CONSTRAINT "nft_transactions_transaction_id_fkey" FOREIGN KEY ("transaction_id") REFERENCES "wallet_transactions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transaction_reservations" ADD CONSTRAINT "transaction_reservations_wallet_id_fkey" FOREIGN KEY ("wallet_id") REFERENCES "wallets"("id") ON DELETE CASCADE ON UPDATE CASCADE;
