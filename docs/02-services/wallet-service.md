# Wallet Service - Digital Wallet & Payment Processing

## Tổng quan

**Wallet Service** là dịch vụ quản lý ví điện tử và xử lý thanh toán trong hệ thống microservice. Service cung cấp các tính năng multi-currency wallet, transaction management, point conversion và payment method integration.

### Thông tin cơ bản

- **Port**: 7015
- **Database**: `walletdb` (NeonDB PostgreSQL)
- **Status**: ✅ Production Ready
- **Version**: 1.0.0
- **Dependencies**:
  - Auth Service (Authentication)
  - User Service (User profiles)
  - P-Point Service (Point conversion)
  - NFT Service (NFT purchases)
  - Payment Service (Crypto payments)

## Tính năng chính

### 1. Wallet Management

- **Multi-currency Wallets**: USD, VND, EUR, BTC, ETH, MATIC
- **Wallet Types**: Personal, Organization, System
- **Default Wallet**: Per currency per user
- **Balance Tracking**: Total, Available, Pending
- **Wallet Metadata**: Custom JSON data

### 2. Transaction Management

- **Transaction Types**: Deposit, Withdrawal, Transfer, Payment
- **Source Tracking**: Task, Purchase, Exchange, Admin
- **Transaction History**: Complete audit trail
- **Balance Before/After**: Track balance changes
- **Reversible Transactions**: Rollback capability
- **Transaction Status**: Pending, Completed, Failed, Reversed

### 3. Payment Methods

- **Credit/Debit Cards**: Encrypted storage
- **Bank Accounts**: ACH transfers
- **Crypto Wallets**: Bitcoin, Ethereum addresses
- **Payment Gateways**: Stripe, PayPal integration
- **Default Methods**: Per payment type

### 4. Exchange & Conversion

- **Currency Exchange**: Real-time rates
- **Point-to-Wallet**: Convert P-Points to currency
- **Wallet-to-Point**: Convert currency to points
- **Exchange Rate Tracking**: Historical rates
- **Multi-provider**: Multiple rate providers

### 5. Security Features

- **Encrypted Data**: AES-256 encryption
- **Transaction Limits**: Daily, monthly, per-transaction
- **Fraud Detection**: ML-based risk scoring
- **Audit Logging**: Complete activity trail
- **2FA Support**: Optional two-factor auth
- **IP Restrictions**: Whitelist IPs

## API Endpoints

### Wallet Operations

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| GET | `/api/wallets` | List user wallets | ✅ |
| GET | `/api/wallets/:id` | Get wallet details | ✅ |
| POST | `/api/wallets` | Create wallet | ✅ |
| PUT | `/api/wallets/:id` | Update wallet | ✅ |
| DELETE | `/api/wallets/:id` | Delete wallet | ✅ |
| GET | `/api/wallets/default/:currency` | Get default wallet | ✅ |
| POST | `/api/wallets/:id/set-default` | Set as default | ✅ |

### Transaction Operations

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/api/transactions/deposit` | Deposit funds | ✅ |
| POST | `/api/transactions/withdraw` | Withdraw funds | ✅ |
| POST | `/api/transactions/transfer` | Transfer between wallets | ✅ |
| GET | `/api/transactions` | List transactions | ✅ |
| GET | `/api/transactions/:id` | Get transaction detail | ✅ |
| POST | `/api/transactions/:id/reverse` | Reverse transaction (Admin) | ✅ Admin |

### Payment Methods

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| GET | `/api/payment-methods` | List payment methods | ✅ |
| GET | `/api/payment-methods/:id` | Get method details | ✅ |
| POST | `/api/payment-methods` | Add payment method | ✅ |
| PUT | `/api/payment-methods/:id` | Update method | ✅ |
| DELETE | `/api/payment-methods/:id` | Remove method | ✅ |
| POST | `/api/payment-methods/:id/set-default` | Set as default | ✅ |

### Exchange Operations

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| GET | `/api/exchange/rates` | Get exchange rates | ✅ |
| GET | `/api/exchange/rates/:from/:to` | Get specific rate | ✅ |
| POST | `/api/exchange/convert` | Convert currency | ✅ |
| POST | `/api/exchange/estimate` | Estimate conversion | ✅ |

### Point Conversion

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/api/conversions/points-to-wallet` | Convert points to wallet | ✅ |
| POST | `/api/conversions/wallet-to-points` | Convert wallet to points | ✅ |
| GET | `/api/conversions` | List conversions | ✅ |
| GET | `/api/conversions/:id` | Get conversion detail | ✅ |

### NFT Integration

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/api/nft/purchase` | Purchase NFT with wallet | ✅ |
| GET | `/api/nft/transactions` | List NFT transactions | ✅ |

### Transaction Limits

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| GET | `/api/limits` | Get user limits | ✅ |
| PUT | `/api/limits` | Update limits (Admin) | ✅ Admin |

### Crypto Wallet Addresses

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| GET | `/api/crypto/addresses` | List crypto addresses | ✅ |
| POST | `/api/crypto/addresses` | Add crypto address | ✅ |
| DELETE | `/api/crypto/addresses/:id` | Remove address | ✅ |

### Analytics

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| GET | `/api/analytics/balance` | Balance over time | ✅ |
| GET | `/api/analytics/transactions` | Transaction analytics | ✅ |
| GET | `/api/analytics/spending` | Spending patterns | ✅ |

### Audit & Security

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| GET | `/api/audit/logs` | Get audit logs | ✅ |
| GET | `/api/fraud/logs` | Get fraud logs (Admin) | ✅ Admin |

### Health Check

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/health` | Basic health check |
| GET | `/health/detailed` | Detailed health metrics |

## Database Schema

Wallet Service sử dụng **12 tables** trong database `walletdb`:

### 1. Wallet

```prisma
model Wallet {
  id               String   @id @default(cuid())
  userId           String
  organizationId   String?
  walletType       String   // "personal", "organization", "system"
  currency         String   // "USD", "VND", "BTC", "ETH"
  balance          Decimal  @default(0) @db.Decimal(15, 4)
  availableBalance Decimal  @default(0) @db.Decimal(15, 4)
  pendingBalance   Decimal  @default(0) @db.Decimal(15, 4)
  isActive         Boolean  @default(true)
  isDefault        Boolean  @default(false)
  metadata         Json     @default("{}")
  createdAt        DateTime @default(now())
  updatedAt        DateTime @updatedAt
  
  // Relations
  transactions        WalletTransaction[] @relation("WalletTransactions")
  relatedTransactions WalletTransaction[] @relation("RelatedWalletTransactions")
  addresses           WalletAddress[]
  ppointConversions   PPointConversion[]
  nftTransactions     NFTTransaction[]
  reservations        TransactionReservation[]
}
```

### 2. WalletTransaction

```prisma
model WalletTransaction {
  id              String    @id @default(cuid())
  walletId        String
  relatedWalletId String?
  transactionType String    // "deposit", "withdrawal", "transfer", "payment"
  amount          Decimal   @db.Decimal(15, 4)
  balanceBefore   Decimal   @db.Decimal(15, 4)
  balanceAfter    Decimal   @db.Decimal(15, 4)
  currency        String
  status          String    @default("pending")
  sourceType      String    // "task", "nft", "exchange", "admin"
  sourceId        String?
  description     String?   @db.Text
  metadata        Json?     @default("{}")
  processedBy     String?
  processedAt     DateTime?
  createdAt       DateTime  @default(now())
  
  // Relations
  wallet        Wallet  @relation("WalletTransactions", fields: [walletId], references: [id])
  relatedWallet Wallet? @relation("RelatedWalletTransactions", fields: [relatedWalletId], references: [id])
  ppointConversions PPointConversion[]
  nftTransactions   NFTTransaction[]
}
```

### 3. PaymentMethod

```prisma
model PaymentMethod {
  id            String    @id @default(cuid())
  userId        String
  methodType    String    // "card", "bank", "crypto", "gateway"
  provider      String    // "stripe", "paypal", "coinbase"
  encryptedData Json      // AES-256 encrypted
  isActive      Boolean   @default(true)
  isDefault     Boolean   @default(false)
  expiresAt     DateTime?
  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt
}
```

### 4. ExchangeRate

```prisma
model ExchangeRate {
  id            String    @id @default(cuid())
  fromCurrency  String
  toCurrency    String
  rate          Decimal   @db.Decimal(12, 6)
  provider      String    @default("SYSTEM")
  effectiveFrom DateTime
  effectiveTo   DateTime?
  createdAt     DateTime  @default(now())
}
```

### 5. TransactionLimit

```prisma
model TransactionLimit {
  id                  String    @id @default(cuid())
  userId              String
  limitType           String
  dailyLimit          Decimal   @default(1000) @db.Decimal(15, 4)
  monthlyLimit        Decimal   @default(30000) @db.Decimal(15, 4)
  perTransactionLimit Decimal   @default(5000) @db.Decimal(15, 4)
  currency            String    @default("USD")
  effectiveFrom       DateTime  @default(now())
  effectiveTo         DateTime?
  createdAt           DateTime  @default(now())
}
```

### 6. WalletAddress

```prisma
model WalletAddress {
  id          String   @id @default(cuid())
  walletId    String
  addressType String   // "BTC", "ETH", "MATIC"
  address     String
  network     String
  isActive    Boolean  @default(true)
  createdAt   DateTime @default(now())
  
  wallet Wallet @relation(fields: [walletId], references: [id])
}
```

### 7. PPointConversion

```prisma
model PPointConversion {
  id            String          @id @default(cuid())
  userId        String
  walletId      String
  transactionId String
  pointsAmount  BigInt
  walletAmount  Decimal         @db.Decimal(15, 4)
  exchangeRate  Decimal         @db.Decimal(8, 4)
  conversionType String         // "points_to_wallet", "wallet_to_points"
  status        String          @default("pending")
  processedAt   DateTime?
  createdAt     DateTime        @default(now())
  
  wallet      Wallet            @relation(fields: [walletId], references: [id])
  transaction WalletTransaction @relation(fields: [transactionId], references: [id])
}
```

### 8. NFTTransaction

```prisma
model NFTTransaction {
  id                  String            @id @default(cuid())
  userId              String
  walletId            String
  transactionId       String
  nftId               String
  nftContractAddress  String?
  nftTokenId          BigInt?
  purchasePrice       Decimal           @db.Decimal(15, 4)
  currency            String
  sellerId            String?
  marketplaceFee      Decimal           @default(0) @db.Decimal(15, 4)
  creatorRoyalty      Decimal           @default(0) @db.Decimal(15, 4)
  status              String            @default("pending")
  blockchainTxHash    String?
  createdAt           DateTime          @default(now())
  
  wallet      Wallet            @relation(fields: [walletId], references: [id])
  transaction WalletTransaction @relation(fields: [transactionId], references: [id])
}
```

### 9. TransactionReservation

```prisma
model TransactionReservation {
  id        String    @id @default(cuid())
  walletId  String
  amount    Decimal   @db.Decimal(15, 4)
  currency  String
  reason    String    @db.Text
  status    String    @default("active")
  expiresAt DateTime
  createdAt DateTime  @default(now())
  releasedAt DateTime?
  
  wallet Wallet @relation(fields: [walletId], references: [id])
}
```

### 10. WalletAuditLog

```prisma
model WalletAuditLog {
  id           String   @id @default(cuid())
  userId       String
  action       String
  resourceType String
  resourceId   String
  oldValues    Json?
  newValues    Json?
  ipAddress    String?  @db.Inet
  userAgent    String?  @db.Text
  performedBy  String?
  createdAt    DateTime @default(now())
}
```

### 11. FraudDetectionLog

```prisma
model FraudDetectionLog {
  id            String    @id @default(cuid())
  userId        String
  transactionId String?
  riskScore     Decimal   @db.Decimal(5, 2)
  riskFactors   Json
  actionTaken   String    // "allow", "block", "review"
  status        String    @default("pending")
  reviewedBy    String?
  reviewedAt    DateTime?
  createdAt     DateTime  @default(now())
}
```

## Transaction Flow

### Deposit Flow

```
1. POST /api/transactions/deposit
   { walletId, amount, paymentMethodId }
   
2. Validate payment method
3. Process payment via gateway
4. Create transaction record (pending)
5. Update wallet balance
6. Mark transaction as completed
7. Send notification
```

### Transfer Flow

```
1. POST /api/transactions/transfer
   { fromWalletId, toWalletId, amount }
   
2. Check sufficient balance
3. Create reservation on fromWallet
4. Create transaction records (2)
5. Deduct from sender
6. Add to recipient
7. Release reservation
8. Complete transaction
```

### Point Conversion Flow

```
1. POST /api/conversions/points-to-wallet
   { pointsAmount, walletId }
   
2. Get exchange rate (1000 points = $10)
3. Call P-Point Service to deduct points
4. Calculate wallet amount
5. Create conversion record
6. Create wallet transaction
7. Update wallet balance
8. Mark conversion as completed
```

## Security Features

### 1. Payment Data Encryption

```typescript
// Encrypt payment method data
const encryptedData = await encrypt({
  cardNumber: "4111111111111111",
  cvv: "123",
  expiryDate: "12/25"
}, AES_256_KEY);

// Store only encrypted data
await savePaymentMethod({ encryptedData });
```

### 2. Transaction Limits

```typescript
// Check limits before transaction
const limits = await getTransactionLimits(userId);

if (amount > limits.perTransactionLimit) {
  throw new Error("Exceeds per-transaction limit");
}

if (dailyTotal + amount > limits.dailyLimit) {
  throw new Error("Exceeds daily limit");
}
```

### 3. Fraud Detection

```typescript
// Calculate risk score
const riskFactors = {
  unusualAmount: amount > averageAmount * 3,
  newPaymentMethod: methodAge < 24h,
  unusualLocation: ipCountry !== userCountry,
  velocityCheck: transactionsToday > 10
};

const riskScore = calculateRiskScore(riskFactors);

if (riskScore > 70) {
  await blockTransaction();
  await notifyFraudTeam();
}
```

## Integration với Services khác

### P-Point Service Integration

```typescript
// Points to Wallet
POST /api/conversions/points-to-wallet
→ Call P-Point Service: deduct points
→ Add to wallet
→ Create conversion record

// Wallet to Points  
POST /api/conversions/wallet-to-points
→ Deduct from wallet
→ Call P-Point Service: add points
→ Create conversion record
```

### NFT Service Integration

```typescript
// Purchase NFT
POST /api/nft/purchase
{
  nftId: "nft-123",
  walletId: "wallet-456",
  price: 100
}
→ Reserve funds
→ Call NFT Service: transfer ownership
→ Transfer payment to seller
→ Distribute fees & royalties
→ Complete transaction
```

## Exchange Rate Management

### Rate Providers

**Primary Provider**: CoinGecko API
**Fallback**: Internal rates

```typescript
// Get latest rate
const rate = await getExchangeRate("USD", "VND");
// Returns: { rate: 24000, provider: "coingecko" }

// Convert amount
const converted = amount * rate;
```

### Rate Caching

- **Cache Duration**: 5 minutes
- **Auto-refresh**: Background job every minute
- **Fallback**: Use last known rate if API fails

## Configuration

### Environment Variables

```env
# Server
PORT=7015
NODE_ENV=development

# Database
DATABASE_URL=postgresql://user:pass@host/walletdb?sslmode=require

# Services
AUTH_SERVICE_URL=http://localhost:7001
PPOINT_SERVICE_URL=http://localhost:7009
NFT_SERVICE_URL=http://localhost:7010

# Encryption
ENCRYPTION_KEY=your-aes-256-key
ENCRYPTION_IV=your-iv

# Payment Gateways
STRIPE_SECRET_KEY=sk_test_...
STRIPE_PUBLISHABLE_KEY=pk_test_...
PAYPAL_CLIENT_ID=...
PAYPAL_SECRET=...

# Exchange Rates
EXCHANGE_RATE_PROVIDER=coingecko
COINGECKO_API_KEY=...
EXCHANGE_RATE_CACHE_TTL=300

# Limits
DEFAULT_DAILY_LIMIT=1000
DEFAULT_MONTHLY_LIMIT=30000
DEFAULT_PER_TRANSACTION_LIMIT=5000

# Fraud Detection
ENABLE_FRAUD_DETECTION=true
HIGH_RISK_THRESHOLD=70
```

## Development

```bash
# Start service
npm run dev

# Database
npm run db:migrate
npm run db:generate
npm run db:studio

# Tests
npm test
npm run test:watch
```

## Error Handling

### Common Error Codes

| Code | HTTP Status | Description |
|------|-------------|-------------|
| `WALLET_NOT_FOUND` | 404 | Wallet không tồn tại |
| `INSUFFICIENT_BALANCE` | 400 | Số dư không đủ |
| `INVALID_CURRENCY` | 400 | Currency không hợp lệ |
| `LIMIT_EXCEEDED` | 429 | Vượt giới hạn |
| `PAYMENT_METHOD_EXPIRED` | 400 | Payment method hết hạn |
| `FRAUD_DETECTED` | 403 | Phát hiện gian lận |
| `TRANSACTION_FAILED` | 500 | Transaction thất bại |
| `CONVERSION_FAILED` | 500 | Conversion thất bại |

## Best Practices

### 1. Balance Management
- **Atomic updates**: Use database transactions
- **Reservation system**: Lock funds before transfer
- **Reconciliation**: Daily balance verification

### 2. Security
- **Encrypt sensitive data**: Payment methods
- **Monitor suspicious activity**: Fraud detection
- **Audit everything**: Complete audit trail
- **Regular security audits**: Quarterly reviews

### 3. Performance
- **Cache exchange rates**: Reduce API calls
- **Index queries**: Optimize database
- **Async processing**: Background jobs

## Related Documentation

- [Wallet Service Details](../11-wallet-service/README.md)
- [P-Point Service Integration](./ppoint-service.md)
- [NFT Service Integration](./nft-service.md)
- [Payment Service Integration](./payment-service.md)

