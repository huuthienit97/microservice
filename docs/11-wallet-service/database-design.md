# Database Design - Wallet Service

## 🗄️ Database Schema Overview

**Database Name**: `walletdb` (NeonDB PostgreSQL)
**Schema Version**: 1.0.0
**Tables**: 12 core tables + 3 audit tables

## 📊 Database Architecture

```mermaid
erDiagram
    WALLETS {
        string id PK
        string userId FK
        string organizationId FK
        string walletType
        string currency
        decimal balance
        decimal availableBalance
        decimal pendingBalance
        boolean isActive
        boolean isDefault
        json metadata
        datetime createdAt
        datetime updatedAt
    }
    
    WALLET_TRANSACTIONS {
        string id PK
        string walletId FK
        string relatedWalletId FK
        string transactionType
        decimal amount
        decimal balanceBefore
        decimal balanceAfter
        string currency
        string status
        string sourceType
        string sourceId
        string description
        json metadata
        string processedBy
        datetime processedAt
        datetime createdAt
    }
    
    PAYMENT_METHODS {
        string id PK
        string userId FK
        string methodType
        string provider
        json encryptedData
        boolean isActive
        boolean isDefault
        datetime expiresAt
        datetime createdAt
        datetime updatedAt
    }
    
    EXCHANGE_RATES {
        string id PK
        string fromCurrency
        string toCurrency
        decimal rate
        string provider
        datetime effectiveFrom
        datetime effectiveTo
        datetime createdAt
    }
    
    TRANSACTION_LIMITS {
        string id PK
        string userId FK
        string limitType
        decimal dailyLimit
        decimal monthlyLimit
        decimal perTransactionLimit
        string currency
        datetime effectiveFrom
        datetime effectiveTo
        datetime createdAt
    }
    
    WALLET_ADDRESSES {
        string id PK
        string walletId FK
        string addressType
        string address
        string network
        boolean isActive
        datetime createdAt
    }
    
    WALLETS ||--o{ WALLET_TRANSACTIONS : has
    WALLETS ||--o{ WALLET_ADDRESSES : has
    PAYMENT_METHODS ||--o{ WALLET_TRANSACTIONS : processes
    EXCHANGE_RATES ||--o{ WALLET_TRANSACTIONS : applies
    TRANSACTION_LIMITS ||--o{ WALLET_TRANSACTIONS : limits
```

## 🏦 Core Tables Specification

### 1. WALLETS Table
**Purpose**: Store user wallet information với multi-currency support

```sql
CREATE TABLE wallets (
    id VARCHAR(30) PRIMARY KEY DEFAULT generate_cuid(),
    user_id VARCHAR(30) NOT NULL,
    organization_id VARCHAR(30),
    wallet_type VARCHAR(20) NOT NULL, -- 'personal', 'organization', 'system'
    currency VARCHAR(10) NOT NULL DEFAULT 'USD',
    balance DECIMAL(15,4) NOT NULL DEFAULT 0.0000,
    available_balance DECIMAL(15,4) NOT NULL DEFAULT 0.0000,
    pending_balance DECIMAL(15,4) NOT NULL DEFAULT 0.0000,
    is_active BOOLEAN NOT NULL DEFAULT true,
    is_default BOOLEAN NOT NULL DEFAULT false,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    
    -- Indexes
    INDEX idx_wallets_user_id (user_id),
    INDEX idx_wallets_org_id (organization_id),
    INDEX idx_wallets_currency (currency),
    INDEX idx_wallets_active (is_active),
    UNIQUE KEY uk_user_currency_default (user_id, currency, is_default)
);
```

**Supported Currencies**:
- `USD` - US Dollar (Primary)
- `VND` - Vietnamese Dong  
- `EUR` - Euro
- `BTC` - Bitcoin
- `ETH` - Ethereum
- `POINTS` - P-Point Service integration

### 2. WALLET_TRANSACTIONS Table
**Purpose**: Comprehensive transaction logging với audit trail

```sql
CREATE TABLE wallet_transactions (
    id VARCHAR(30) PRIMARY KEY DEFAULT generate_cuid(),
    wallet_id VARCHAR(30) NOT NULL,
    related_wallet_id VARCHAR(30), -- For transfers
    transaction_type VARCHAR(20) NOT NULL,
    amount DECIMAL(15,4) NOT NULL,
    balance_before DECIMAL(15,4) NOT NULL,
    balance_after DECIMAL(15,4) NOT NULL,
    currency VARCHAR(10) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'pending',
    source_type VARCHAR(30) NOT NULL,
    source_id VARCHAR(50),
    description TEXT,
    metadata JSONB DEFAULT '{}',
    processed_by VARCHAR(30),
    processed_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW(),
    
    -- Indexes  
    INDEX idx_transactions_wallet (wallet_id),
    INDEX idx_transactions_type (transaction_type),
    INDEX idx_transactions_status (status),
    INDEX idx_transactions_date (created_at),
    INDEX idx_transactions_source (source_type, source_id),
    
    FOREIGN KEY (wallet_id) REFERENCES wallets(id) ON DELETE CASCADE
);
```

**Transaction Types**:
- `DEPOSIT` - Add funds to wallet
- `WITHDRAWAL` - Remove funds from wallet  
- `TRANSFER_OUT` - Send to another wallet
- `TRANSFER_IN` - Receive from another wallet
- `PURCHASE` - Buy products/services (NFTs, etc.)
- `REFUND` - Refund transactions
- `POINTS_CONVERSION` - Convert points to/from wallet
- `FEE` - Transaction fees
- `ADJUSTMENT` - Admin adjustments

**Source Types**:
- `STRIPE` - Stripe payment
- `PAYPAL` - PayPal payment
- `BANK_TRANSFER` - Bank transfers
- `WALLET_TRANSFER` - Internal transfers
- `PPOINT_SERVICE` - Point conversions
- `NFT_SERVICE` - NFT transactions
- `ADMIN` - Admin operations
- `SYSTEM` - System operations

### 3. PAYMENT_METHODS Table
**Purpose**: Store encrypted payment method information

```sql
CREATE TABLE payment_methods (
    id VARCHAR(30) PRIMARY KEY DEFAULT generate_cuid(),
    user_id VARCHAR(30) NOT NULL,
    method_type VARCHAR(20) NOT NULL,
    provider VARCHAR(30) NOT NULL,
    encrypted_data JSONB NOT NULL, -- Encrypted payment details
    is_active BOOLEAN NOT NULL DEFAULT true,
    is_default BOOLEAN NOT NULL DEFAULT false,
    expires_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    
    -- Indexes
    INDEX idx_payment_methods_user (user_id),
    INDEX idx_payment_methods_type (method_type),
    INDEX idx_payment_methods_provider (provider),
    
    UNIQUE KEY uk_user_default_type (user_id, method_type, is_default)
);
```

**Method Types**:
- `CREDIT_CARD` - Credit cards
- `DEBIT_CARD` - Debit cards  
- `PAYPAL` - PayPal accounts
- `BANK_ACCOUNT` - Bank accounts
- `CRYPTO_WALLET` - Cryptocurrency wallets

### 4. EXCHANGE_RATES Table
**Purpose**: Currency conversion rates với historical tracking

```sql
CREATE TABLE exchange_rates (
    id VARCHAR(30) PRIMARY KEY DEFAULT generate_cuid(),
    from_currency VARCHAR(10) NOT NULL,
    to_currency VARCHAR(10) NOT NULL,
    rate DECIMAL(12,6) NOT NULL,
    provider VARCHAR(30) NOT NULL DEFAULT 'SYSTEM',
    effective_from TIMESTAMP NOT NULL,
    effective_to TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW(),
    
    -- Indexes
    INDEX idx_rates_currencies (from_currency, to_currency),
    INDEX idx_rates_effective (effective_from, effective_to),
    UNIQUE KEY uk_rate_period (from_currency, to_currency, effective_from)
);
```

### 5. TRANSACTION_LIMITS Table
**Purpose**: User-based transaction limits và compliance

```sql
CREATE TABLE transaction_limits (
    id VARCHAR(30) PRIMARY KEY DEFAULT generate_cuid(),
    user_id VARCHAR(30) NOT NULL,
    limit_type VARCHAR(20) NOT NULL,
    daily_limit DECIMAL(15,4) NOT NULL DEFAULT 1000.0000,
    monthly_limit DECIMAL(15,4) NOT NULL DEFAULT 30000.0000,
    per_transaction_limit DECIMAL(15,4) NOT NULL DEFAULT 5000.0000,
    currency VARCHAR(10) NOT NULL DEFAULT 'USD',
    effective_from TIMESTAMP NOT NULL DEFAULT NOW(),
    effective_to TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW(),
    
    -- Indexes
    INDEX idx_limits_user (user_id),
    INDEX idx_limits_type (limit_type),
    INDEX idx_limits_effective (effective_from, effective_to),
    
    UNIQUE KEY uk_user_limit_type (user_id, limit_type, effective_from)
);
```

**Limit Types**:
- `BASIC` - Basic user limits ($1K daily)
- `VERIFIED` - Verified user limits ($10K daily)
- `PREMIUM` - Premium user limits ($50K daily)
- `ORGANIZATION` - Organization limits ($100K daily)

## 🔐 Security & Audit Tables

### 6. WALLET_AUDIT_LOGS
**Purpose**: Comprehensive audit trail for compliance

```sql
CREATE TABLE wallet_audit_logs (
    id VARCHAR(30) PRIMARY KEY DEFAULT generate_cuid(),
    user_id VARCHAR(30) NOT NULL,
    action VARCHAR(50) NOT NULL,
    resource_type VARCHAR(30) NOT NULL,
    resource_id VARCHAR(30) NOT NULL,
    old_values JSONB,
    new_values JSONB,
    ip_address INET,
    user_agent TEXT,
    performed_by VARCHAR(30),
    created_at TIMESTAMP DEFAULT NOW(),
    
    -- Indexes
    INDEX idx_audit_user (user_id),
    INDEX idx_audit_action (action),
    INDEX idx_audit_resource (resource_type, resource_id),
    INDEX idx_audit_date (created_at)
);
```

### 7. FRAUD_DETECTION_LOGS
**Purpose**: Track suspicious activities

```sql
CREATE TABLE fraud_detection_logs (
    id VARCHAR(30) PRIMARY KEY DEFAULT generate_cuid(),
    user_id VARCHAR(30) NOT NULL,
    transaction_id VARCHAR(30),
    risk_score DECIMAL(5,2) NOT NULL,
    risk_factors JSONB NOT NULL,
    action_taken VARCHAR(20) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'pending',
    reviewed_by VARCHAR(30),
    reviewed_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW(),
    
    -- Indexes
    INDEX idx_fraud_user (user_id),
    INDEX idx_fraud_score (risk_score),
    INDEX idx_fraud_status (status),
    INDEX idx_fraud_transaction (transaction_id)
);
```

## 🔗 Service Integration Tables

### 8. PPOINT_CONVERSIONS
**Purpose**: Track point-to-wallet conversions

```sql
CREATE TABLE ppoint_conversions (
    id VARCHAR(30) PRIMARY KEY DEFAULT generate_cuid(),
    user_id VARCHAR(30) NOT NULL,
    wallet_id VARCHAR(30) NOT NULL,
    transaction_id VARCHAR(30) NOT NULL,
    points_amount BIGINT NOT NULL,
    wallet_amount DECIMAL(15,4) NOT NULL,
    exchange_rate DECIMAL(8,4) NOT NULL,
    conversion_type VARCHAR(20) NOT NULL, -- 'POINTS_TO_CASH', 'CASH_TO_POINTS'
    status VARCHAR(20) NOT NULL DEFAULT 'pending',
    processed_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW(),
    
    -- Indexes
    INDEX idx_conversions_user (user_id),
    INDEX idx_conversions_wallet (wallet_id),
    INDEX idx_conversions_transaction (transaction_id),
    
    FOREIGN KEY (wallet_id) REFERENCES wallets(id) ON DELETE CASCADE,
    FOREIGN KEY (transaction_id) REFERENCES wallet_transactions(id) ON DELETE CASCADE
);
```

### 9. NFT_TRANSACTIONS
**Purpose**: Track NFT purchase transactions

```sql
CREATE TABLE nft_transactions (
    id VARCHAR(30) PRIMARY KEY DEFAULT generate_cuid(),
    user_id VARCHAR(30) NOT NULL,
    wallet_id VARCHAR(30) NOT NULL,
    transaction_id VARCHAR(30) NOT NULL,
    nft_id VARCHAR(30) NOT NULL,
    nft_contract_address VARCHAR(42),
    nft_token_id BIGINT,
    purchase_price DECIMAL(15,4) NOT NULL,
    currency VARCHAR(10) NOT NULL,
    seller_id VARCHAR(30),
    marketplace_fee DECIMAL(15,4) DEFAULT 0.0000,
    creator_royalty DECIMAL(15,4) DEFAULT 0.0000,
    status VARCHAR(20) NOT NULL DEFAULT 'pending',
    blockchain_tx_hash VARCHAR(66),
    created_at TIMESTAMP DEFAULT NOW(),
    
    -- Indexes
    INDEX idx_nft_tx_user (user_id),
    INDEX idx_nft_tx_wallet (wallet_id),
    INDEX idx_nft_tx_nft (nft_id),
    INDEX idx_nft_tx_status (status),
    
    FOREIGN KEY (wallet_id) REFERENCES wallets(id) ON DELETE CASCADE,
    FOREIGN KEY (transaction_id) REFERENCES wallet_transactions(id) ON DELETE CASCADE
);
```

## 📈 Performance Optimizations

### Database Indexes Strategy
```sql
-- Composite indexes for common queries
CREATE INDEX idx_transactions_user_date ON wallet_transactions(wallet_id, created_at DESC);
CREATE INDEX idx_transactions_status_date ON wallet_transactions(status, created_at DESC);
CREATE INDEX idx_wallets_user_active ON wallets(user_id, is_active);

-- Partial indexes for active records
CREATE INDEX idx_active_wallets ON wallets(user_id) WHERE is_active = true;
CREATE INDEX idx_pending_transactions ON wallet_transactions(created_at) WHERE status = 'pending';
```

### Database Partitioning
```sql
-- Partition wallet_transactions by month for better performance
CREATE TABLE wallet_transactions_2024_01 PARTITION OF wallet_transactions
FOR VALUES FROM ('2024-01-01') TO ('2024-02-01');
```

## 🔄 Data Migration Strategy

### Initial Data Seeding
```sql
-- Default exchange rates
INSERT INTO exchange_rates (from_currency, to_currency, rate, effective_from) VALUES
('USD', 'VND', 24500.00, NOW()),
('VND', 'USD', 0.0000408, NOW()),
('POINTS', 'USD', 0.01, NOW()),
('USD', 'POINTS', 100.00, NOW());

-- Default transaction limits
INSERT INTO transaction_limits (user_id, limit_type, daily_limit, monthly_limit, per_transaction_limit) 
SELECT user_id, 'BASIC', 1000.00, 30000.00, 1000.00 FROM user_profiles;
```

## 📊 Expected Database Metrics

| Metric | Month 1 | Month 6 | Month 12 |
|--------|---------|---------|----------|
| **Total Wallets** | 1,000 | 5,000 | 15,000 |
| **Daily Transactions** | 500 | 2,500 | 8,000 |
| **Database Size** | 100MB | 1GB | 5GB |
| **Query Performance** | <50ms | <100ms | <150ms |

## 🛡️ Security Considerations

### Data Encryption
- **Payment Methods**: AES-256 encryption for sensitive data
- **Audit Logs**: Encrypted storage of user activities
- **Database**: TDE (Transparent Data Encryption) enabled

### Compliance Requirements
- **PCI DSS**: Payment card data protection
- **GDPR**: User data privacy rights
- **SOX**: Financial audit trails
- **AML**: Anti-money laundering checks

---

**Database Version**: 1.0.0  
**Last Updated**: January 2024  
**Next Review**: March 2024