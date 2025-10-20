# Payment Service - Blockchain Payment Processing

## Tổng quan

**Payment Service** là dịch vụ xử lý thanh toán cryptocurrency trong hệ thống microservice. Service cung cấp các tính năng payment intent creation, blockchain transaction monitoring, và automatic payment confirmation với support cho USDT và USDC trên Polygon network.

### Thông tin cơ bản

- **Port**: 7013
- **Database**: `paymentdb` (NeonDB PostgreSQL)
- **Status**: ✅ Production Ready
- **Blockchain**: Polygon Network
- **Tokens**: USDT, USDC
- **Version**: 0.1.0
- **Dependencies**:
  - Wallet Service (Payment processing)
  - Challenge Service (Entry fee payments)
  - NFT Service (NFT purchases)

## Tính năng chính

### 1. Payment Intent Management

- **Create Payment Intent**: Generate payment request với QR code
- **Payment Tracking**: Real-time payment status
- **Expiration**: Auto-expire after timeout
- **Quote Management**: Lock exchange rates
- **Multi-token Support**: USDT, USDC

### 2. Blockchain Monitoring

- **Transaction Watcher**: Monitor blockchain for payments
- **Block Scanning**: Scan new blocks for deposits
- **Confirmation Tracking**: Track block confirmations
- **Duplicate Prevention**: Prevent double-processing
- **Automatic Verification**: Verify amounts và addresses

### 3. Payment Confirmation

- **Auto-confirmation**: Automatic khi payment detected
- **Amount Matching**: Verify exact amounts
- **Address Verification**: Verify recipient address
- **Status Updates**: Real-time status tracking
- **Webhook Notifications**: Notify other services

### 4. Transaction Deduplication

- **Unique Transaction Tracking**: Prevent duplicate processing
- **Block Hash Verification**: Additional verification
- **Log Index Tracking**: Exact transaction identification
- **Idempotent Processing**: Safe re-processing

### 5. Event Logging

- **Payment Events**: Complete event trail
- **State Changes**: Track all status transitions
- **Error Logging**: Detailed error information
- **Audit Trail**: Full payment history

## API Endpoints

### Payment Intent Operations

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/api/payments/create` | Create payment intent | ✅ |
| GET | `/api/payments/:id` | Get payment status | ✅ |
| GET | `/api/payments/user` | List user payments | ✅ |
| POST | `/api/payments/:id/cancel` | Cancel payment | ✅ |
| POST | `/api/payments/:id/verify` | Manual verification | ✅ Admin |

### Quote Operations

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/api/quotes/create` | Get payment quote | ✅ |
| GET | `/api/quotes/rate/:token` | Get current rate | ❌ Public |

### Webhook Operations

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/webhooks/blockchain` | Blockchain event webhook | ❌ Internal |
| POST | `/webhooks/confirm` | Confirmation webhook | ❌ Internal |

### Admin Operations

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| GET | `/api/admin/payments` | List all payments | ✅ Admin |
| GET | `/api/admin/payments/pending` | Get pending payments | ✅ Admin |
| POST | `/api/admin/payments/:id/refund` | Process refund | ✅ Admin |

### Health Check

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/health` | Basic health check |
| GET | `/health/blockchain` | Blockchain connection check |

## Database Schema

Payment Service sử dụng **4 tables** trong database `paymentdb`:

### 1. PaymentIntent

```prisma
model PaymentIntent {
  id            String         @id @default(cuid())
  userId        String?
  status        PaymentStatus  @default(CREATED)
  amountFiat    Decimal        @db.Decimal(18, 2)
  currencyFiat  String         // "USD", "VND"
  tokenSymbol   String         // "USDT", "USDC"
  chainId       Int            // 137 for Polygon
  amountToken   String         // Human-readable amount
  fromAddress   String?        // Sender address
  toAddress     String         // Recipient address (our address)
  quoteRate     Decimal        @db.Decimal(30, 10)
  expiresAt     DateTime
  txHash        String?        @unique
  confirmations Int?           @default(0)
  
  // Enhanced blockchain data
  blockNumber   BigInt?
  blockHash     String?
  gasUsed       BigInt?
  gasPrice      BigInt?
  logIndex      Int?
  transactionIndex Int?
  actualAmountReceived String?
  onchainMetadata      Json?
  processedAt   DateTime?
  
  metadata      Json?
  createdAt     DateTime       @default(now())
  updatedAt     DateTime       @updatedAt
  
  events        PaymentEvent[]
}
```

**PaymentStatus Enum**:
- `CREATED`: Payment intent created
- `PENDING`: Waiting for blockchain confirmation
- `CONFIRMED`: Payment confirmed on blockchain
- `FAILED`: Payment failed
- `EXPIRED`: Payment intent expired
- `REFUNDED`: Payment refunded

### 2. PaymentEvent

```prisma
model PaymentEvent {
  id         String   @id @default(cuid())
  paymentId  String
  type       String   // "created", "pending", "confirmed", "failed"
  payload    Json?
  createdAt  DateTime @default(now())
  
  payment    PaymentIntent @relation(fields: [paymentId], references: [id], onDelete: Cascade)
}
```

### 3. WatcherState

```prisma
model WatcherState {
  key                String  @id  // "polygon_usdt", "polygon_usdc"
  lastProcessedBlock Int
  updatedAt          DateTime @updatedAt
}
```

### 4. ProcessedTransaction

```prisma
model ProcessedTransaction {
  id              String   @id @default(cuid())
  txHash          String   @unique
  blockNumber     BigInt
  blockHash       String
  chainId         Int
  logIndex        Int
  tokenAddress    String   // USDT/USDC contract
  fromAddress     String
  toAddress       String
  amount          String   // Raw blockchain amount
  paymentIntentId String?  // Matched payment intent
  processedAt     DateTime @default(now())
  metadata        Json?
  
  // Prevent duplicate processing
  @@unique([txHash, logIndex, chainId])
}
```

## Payment Flow

### 1. Create Payment Intent

```
POST /api/payments/create
{
  "amountFiat": 100,
  "currencyFiat": "USD",
  "tokenSymbol": "USDT",
  "chainId": 137
}

→ Get exchange rate
→ Calculate token amount
→ Generate payment address
→ Create payment intent
→ Generate QR code
→ Return payment details
```

**Response**:
```json
{
  "id": "payment-123",
  "amountFiat": 100,
  "amountToken": "100.0",
  "tokenSymbol": "USDT",
  "toAddress": "0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb",
  "qrCode": "data:image/png;base64,...",
  "expiresAt": "2024-01-15T12:30:00Z",
  "status": "CREATED"
}
```

### 2. User Makes Payment

User sends crypto từ wallet:
```
- Amount: 100 USDT
- To: 0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb
- Network: Polygon
```

### 3. Blockchain Watcher Detects

```typescript
// Watcher continuously scans blocks
for (const block of newBlocks) {
  for (const tx of block.transactions) {
    if (tx.to === OUR_ADDRESS && tx.token === USDT) {
      // Match với payment intent
      const intent = await findMatchingIntent(tx.amount, tx.to);
      if (intent) {
        await confirmPayment(intent.id, tx);
      }
    }
  }
}
```

### 4. Payment Confirmed

```
→ Update payment status to CONFIRMED
→ Record blockchain data
→ Create PaymentEvent
→ Webhook to calling service
→ Complete user action (qualify participant, purchase NFT, etc.)
```

## Blockchain Integration

### Polygon Network

**Network Details**:
- **Chain ID**: 137 (Mainnet), 80001 (Mumbai Testnet)
- **RPC**: https://polygon-rpc.com
- **Block Time**: ~2 seconds
- **Confirmations**: 5 blocks (~10 seconds)

**Token Contracts**:
- **USDT**: 0xc2132D05D31c914a87C6611C10748AEb04B58e8F
- **USDC**: 0x2791Bca1f2de4661ED88A30C99A7a9449Aa84174

### Transaction Watching

```typescript
// Watch for Transfer events
const filter = {
  address: [USDT_ADDRESS, USDC_ADDRESS],
  topics: [
    ethers.id("Transfer(address,address,uint256)"),
    null,
    ethers.hexZeroPad(OUR_ADDRESS, 32)
  ]
};

// Process events
provider.on(filter, async (log) => {
  const { from, to, value } = parseTransferEvent(log);
  await processIncomingPayment(from, to, value, log);
});
```

## Deduplication Strategy

### Prevent Double-processing

```typescript
// Check if already processed
const existing = await ProcessedTransaction.findUnique({
  where: {
    txHash_logIndex_chainId: {
      txHash: tx.hash,
      logIndex: log.logIndex,
      chainId: 137
    }
  }
});

if (existing) {
  return; // Skip, already processed
}

// Process and mark as processed
await processPayment(tx);
await ProcessedTransaction.create({
  txHash: tx.hash,
  logIndex: log.logIndex,
  chainId: 137,
  ...otherData
});
```

## QR Code Generation

### Payment QR Code

```typescript
import QRCode from 'qrcode';

// Generate payment URI
const paymentUri = `ethereum:${toAddress}?` +
  `token=${tokenAddress}&` +
  `uint256=${amountInWei}&` +
  `chainId=${chainId}`;

// Generate QR code
const qrCode = await QRCode.toDataURL(paymentUri);

// Return to client
return {
  qrCode,
  paymentUri,
  displayAmount: "100 USDT"
};
```

## Webhook Integration

### Payment Confirmed Webhook

```
POST {WEBHOOK_URL}
{
  "event": "payment.confirmed",
  "paymentId": "payment-123",
  "status": "CONFIRMED",
  "amount": 100,
  "currency": "USDT",
  "txHash": "0x...",
  "timestamp": "2024-01-15T12:00:00Z"
}
```

### Services Subscribe to Webhooks

- **Challenge Service**: Qualify participants
- **NFT Service**: Complete NFT purchase
- **Wallet Service**: Credit wallet balance

## Security Features

### 1. Address Verification

```typescript
// Verify payment goes to correct address
if (tx.to.toLowerCase() !== OUR_ADDRESS.toLowerCase()) {
  return; // Not for us
}
```

### 2. Amount Matching

```typescript
// Match exact amount (with tolerance)
const tolerance = 0.01; // 1%
const expectedAmount = parseFloat(intent.amountToken);
const actualAmount = parseFloat(tx.amount);

if (Math.abs(actualAmount - expectedAmount) / expectedAmount > tolerance) {
  await flagForManualReview();
}
```

### 3. Replay Attack Prevention

```typescript
// Unique constraint prevents re-processing
@@unique([txHash, logIndex, chainId])
```

## Configuration

### Environment Variables

```env
# Server
PORT=7013
NODE_ENV=development

# Database
DATABASE_URL=postgresql://user:pass@host/paymentdb?sslmode=require

# Blockchain
POLYGON_RPC_URL=https://polygon-rpc.com
POLYGON_CHAIN_ID=137
USDT_CONTRACT=0xc2132D05D31c914a87C6611C10748AEb04B58e8F
USDC_CONTRACT=0x2791Bca1f2de4661ED88A30C99A7a9449Aa84174
RECIPIENT_ADDRESS=0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb

# Watcher
WATCHER_ENABLED=true
WATCHER_POLL_INTERVAL=3000
CONFIRMATIONS_REQUIRED=5
START_BLOCK=latest

# Exchange
COINGECKO_API_URL=https://api.coingecko.com/api/v3
RATE_CACHE_TTL=60

# Payment
PAYMENT_EXPIRY_MINUTES=15
MIN_PAYMENT_AMOUNT=1
MAX_PAYMENT_AMOUNT=100000
```

## Development

```bash
# Start service
npm run dev

# Start watcher
npm run watcher

# Database
npm run prisma:generate
npm run prisma:migrate

# Tests
npm test
```

## Blockchain Watcher

### Watcher Process

```typescript
// Continuously scan new blocks
async function watchBlocks() {
  const lastBlock = await getLastProcessedBlock();
  const latestBlock = await provider.getBlockNumber();
  
  for (let blockNum = lastBlock + 1; blockNum <= latestBlock; blockNum++) {
    const block = await provider.getBlockWithTransactions(blockNum);
    
    for (const tx of block.transactions) {
      await processTransaction(tx);
    }
    
    await updateLastProcessedBlock(blockNum);
  }
}

// Run every 3 seconds
setInterval(watchBlocks, 3000);
```

## Error Handling

### Common Error Codes

| Code | HTTP Status | Description |
|------|-------------|-------------|
| `PAYMENT_NOT_FOUND` | 404 | Payment intent không tồn tại |
| `PAYMENT_EXPIRED` | 410 | Payment đã hết hạn |
| `INVALID_AMOUNT` | 400 | Số tiền không hợp lệ |
| `UNSUPPORTED_TOKEN` | 400 | Token không được hỗ trợ |
| `BLOCKCHAIN_ERROR` | 500 | Lỗi blockchain connection |
| `RATE_UNAVAILABLE` | 503 | Exchange rate không available |
| `ALREADY_CONFIRMED` | 409 | Payment đã được confirm |

## Best Practices

### 1. Payment Intent
- **Set reasonable expiry**: 15-30 minutes
- **Lock exchange rate**: Prevent rate changes
- **Generate unique address**: One-time use (optional)

### 2. Monitoring
- **Monitor watcher uptime**: Alert if stopped
- **Track confirmation times**: Measure performance
- **Log all events**: Complete audit trail

### 3. Error Handling
- **Retry failed blocks**: Auto-retry on errors
- **Manual review queue**: Flag ambiguous payments
- **Refund process**: Handle overpayments

## Related Documentation

- [Wallet Service Integration](./wallet-service.md)
- [Challenge Service Integration](./eggymon-challenge-service.md)
- [NFT Service Integration](./nft-service.md)

