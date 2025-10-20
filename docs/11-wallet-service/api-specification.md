# API Specification - Wallet Service

## 🔗 Base URL
**Development**: `http://localhost:7015`  
**Production**: `https://api.wallet-service.com`

## 🔐 Authentication
All endpoints require JWT Bearer token từ Auth Service:
```http
Authorization: Bearer {jwt_token}
```

## 📊 API Overview

| Category | Endpoints | Description |
|----------|-----------|-------------|
| **Health & Info** | 3 | Service health, metrics, documentation |
| **Wallet Management** | 12 | Create, read, update wallet operations |
| **Transactions** | 18 | Transaction processing, history, management |
| **Payment Methods** | 10 | Payment method CRUD và validation |
| **Integrations** | 8 | Service integrations (PPoint, NFT, etc.) |
| **Admin & Analytics** | 7 | Admin operations và financial reporting |
| **Total** | **58 endpoints** | Complete wallet functionality |

## 🏥 Health & Information Endpoints

### GET /health
**Purpose**: Service health check
```http
GET /health
```

**Response**:
```json
{
  "success": true,
  "service": "wallet-service",
  "version": "1.0.0",
  "uptime": 86400,
  "database": "connected",
  "timestamp": "2024-01-15T10:30:00Z"
}
```

### GET /metrics
**Purpose**: Service performance metrics
```http
GET /metrics
Authorization: Bearer {token}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "totalWallets": 15000,
    "totalTransactions": 150000,
    "dailyVolume": 250000.50,
    "averageResponseTime": 85,
    "uptime": "99.9%"
  }
}
```

### GET /api-docs
**Purpose**: Interactive API documentation (Swagger UI)

## 💰 Wallet Management Endpoints

### GET /api/wallets
**Purpose**: Get user wallets với filtering
```http
GET /api/wallets?currency=USD&type=personal&includeInactive=false
Authorization: Bearer {token}
```

**Query Parameters**:
- `currency` (optional): Filter by currency
- `type` (optional): Filter by wallet type
- `includeInactive` (optional): Include inactive wallets

**Response**:
```json
{
  "success": true,
  "data": {
    "wallets": [
      {
        "id": "wallet_123",
        "userId": "user_456",
        "walletType": "personal",
        "currency": "USD",
        "balance": 1250.50,
        "availableBalance": 1200.50,
        "pendingBalance": 50.00,
        "isActive": true,
        "isDefault": true,
        "createdAt": "2024-01-01T00:00:00Z",
        "updatedAt": "2024-01-15T10:30:00Z"
      }
    ],
    "total": 3,
    "totalBalance": 2500.75
  }
}
```

### POST /api/wallets
**Purpose**: Create new wallet
```http
POST /api/wallets
Authorization: Bearer {token}
Content-Type: application/json

{
  "currency": "USD",
  "walletType": "personal",
  "setAsDefault": false,
  "metadata": {
    "description": "Personal USD Wallet"
  }
}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "wallet": {
      "id": "wallet_789",
      "userId": "user_456", 
      "walletType": "personal",
      "currency": "USD",
      "balance": 0.0000,
      "availableBalance": 0.0000,
      "pendingBalance": 0.0000,
      "isActive": true,
      "isDefault": false,
      "createdAt": "2024-01-15T10:30:00Z"
    }
  },
  "message": "Wallet created successfully"
}
```

### GET /api/wallets/:walletId
**Purpose**: Get specific wallet details
```http
GET /api/wallets/wallet_123
Authorization: Bearer {token}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "wallet": {
      "id": "wallet_123",
      "userId": "user_456",
      "walletType": "personal",
      "currency": "USD",
      "balance": 1250.50,
      "availableBalance": 1200.50,
      "pendingBalance": 50.00,
      "isActive": true,
      "isDefault": true,
      "metadata": {},
      "createdAt": "2024-01-01T00:00:00Z",
      "updatedAt": "2024-01-15T10:30:00Z",
      "recentTransactions": [
        {
          "id": "tx_123",
          "amount": 100.00,
          "transactionType": "DEPOSIT",
          "status": "completed",
          "createdAt": "2024-01-15T09:30:00Z"
        }
      ]
    }
  }
}
```

### PUT /api/wallets/:walletId
**Purpose**: Update wallet settings
```http
PUT /api/wallets/wallet_123
Authorization: Bearer {token}
Content-Type: application/json

{
  "isDefault": true,
  "metadata": {
    "description": "Updated description"
  }
}
```

### DELETE /api/wallets/:walletId
**Purpose**: Deactivate wallet (soft delete)
```http
DELETE /api/wallets/wallet_123
Authorization: Bearer {token}
```

**Response**:
```json
{
  "success": true,
  "message": "Wallet deactivated successfully. Remaining balance: $1250.50"
}
```

### GET /api/wallets/:walletId/balance
**Purpose**: Get real-time wallet balance
```http
GET /api/wallets/wallet_123/balance
Authorization: Bearer {token}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "balance": 1250.50,
    "availableBalance": 1200.50,
    "pendingBalance": 50.00,
    "currency": "USD",
    "lastUpdated": "2024-01-15T10:30:00Z"
  }
}
```

### POST /api/wallets/:walletId/freeze
**Purpose**: Freeze wallet for security
```http
POST /api/wallets/wallet_123/freeze
Authorization: Bearer {token}
Content-Type: application/json

{
  "reason": "Suspicious activity detected",
  "duration": 24
}
```

### POST /api/wallets/:walletId/unfreeze  
**Purpose**: Unfreeze wallet
```http
POST /api/wallets/wallet_123/unfreeze
Authorization: Bearer {token}
```

## 🔄 Transaction Endpoints

### GET /api/transactions
**Purpose**: Get transaction history với advanced filtering
```http
GET /api/transactions?walletId=wallet_123&type=DEPOSIT&status=completed&limit=20&offset=0&startDate=2024-01-01&endDate=2024-01-15
Authorization: Bearer {token}
```

**Query Parameters**:
- `walletId` (optional): Filter by wallet
- `type` (optional): Transaction type
- `status` (optional): Transaction status
- `limit` (optional, default: 20): Records per page
- `offset` (optional, default: 0): Pagination offset
- `startDate` (optional): Start date filter
- `endDate` (optional): End date filter

**Response**:
```json
{
  "success": true,
  "data": {
    "transactions": [
      {
        "id": "tx_123",
        "walletId": "wallet_123",
        "transactionType": "DEPOSIT",
        "amount": 100.00,
        "balanceBefore": 1150.50,
        "balanceAfter": 1250.50,
        "currency": "USD",
        "status": "completed",
        "sourceType": "STRIPE",
        "sourceId": "pi_123456",
        "description": "Credit card deposit",
        "metadata": {
          "paymentMethodId": "pm_123",
          "cardLast4": "4242"
        },
        "processedAt": "2024-01-15T10:30:00Z",
        "createdAt": "2024-01-15T10:29:00Z"
      }
    ],
    "pagination": {
      "total": 150,
      "limit": 20,
      "offset": 0,
      "hasMore": true
    },
    "summary": {
      "totalAmount": 15000.00,
      "depositCount": 45,
      "withdrawalCount": 25,
      "transferCount": 80
    }
  }
}
```

### POST /api/transactions/deposit
**Purpose**: Deposit funds to wallet
```http
POST /api/transactions/deposit
Authorization: Bearer {token}
Content-Type: application/json

{
  "walletId": "wallet_123",
  "amount": 100.00,
  "paymentMethodId": "pm_123",
  "description": "Monthly top-up",
  "metadata": {
    "source": "web_app"
  }
}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "transaction": {
      "id": "tx_456",
      "walletId": "wallet_123",
      "amount": 100.00,
      "status": "processing",
      "transactionType": "DEPOSIT",
      "estimatedCompletion": "2024-01-15T10:35:00Z"
    },
    "paymentIntent": {
      "id": "pi_789",
      "clientSecret": "pi_789_secret_123",
      "status": "requires_confirmation"
    }
  },
  "message": "Deposit initiated successfully"
}
```

### POST /api/transactions/withdraw
**Purpose**: Withdraw funds from wallet
```http
POST /api/transactions/withdraw
Authorization: Bearer {token}
Content-Type: application/json

{
  "walletId": "wallet_123",
  "amount": 50.00,
  "paymentMethodId": "pm_456",
  "description": "ATM withdrawal",
  "twoFactorCode": "123456"
}
```

### POST /api/transactions/transfer
**Purpose**: Transfer between wallets
```http
POST /api/transactions/transfer
Authorization: Bearer {token}
Content-Type: application/json

{
  "fromWalletId": "wallet_123",
  "toWalletId": "wallet_456",
  "amount": 25.00,
  "description": "Payment to friend",
  "exchangeRate": 1.0
}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "transferId": "transfer_789",
    "transactions": [
      {
        "id": "tx_out_123",
        "walletId": "wallet_123",
        "amount": -25.00,
        "transactionType": "TRANSFER_OUT"
      },
      {
        "id": "tx_in_456",
        "walletId": "wallet_456", 
        "amount": 25.00,
        "transactionType": "TRANSFER_IN"
      }
    ],
    "status": "completed"
  }
}
```

### GET /api/transactions/:transactionId
**Purpose**: Get specific transaction details
```http
GET /api/transactions/tx_123
Authorization: Bearer {token}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "transaction": {
      "id": "tx_123",
      "walletId": "wallet_123",
      "transactionType": "DEPOSIT",
      "amount": 100.00,
      "balanceBefore": 1150.50,
      "balanceAfter": 1250.50,
      "currency": "USD",
      "status": "completed",
      "sourceType": "STRIPE",
      "sourceId": "pi_123456",
      "description": "Credit card deposit",
      "metadata": {
        "paymentMethodId": "pm_123",
        "cardLast4": "4242",
        "receiptUrl": "https://stripe.com/receipt_123"
      },
      "processedBy": "system",
      "processedAt": "2024-01-15T10:30:00Z",
      "createdAt": "2024-01-15T10:29:00Z",
      "auditTrail": [
        {
          "action": "created",
          "timestamp": "2024-01-15T10:29:00Z"
        },
        {
          "action": "processing",
          "timestamp": "2024-01-15T10:29:30Z"
        },
        {
          "action": "completed",
          "timestamp": "2024-01-15T10:30:00Z"
        }
      ]
    }
  }
}
```

### POST /api/transactions/:transactionId/cancel
**Purpose**: Cancel pending transaction
```http
POST /api/transactions/tx_123/cancel
Authorization: Bearer {token}
Content-Type: application/json

{
  "reason": "User requested cancellation"
}
```

### POST /api/transactions/:transactionId/refund
**Purpose**: Process refund (Admin only)
```http
POST /api/transactions/tx_123/refund
Authorization: Bearer {token}
Content-Type: application/json

{
  "amount": 50.00,
  "reason": "Partial refund for service issue",
  "refundMethod": "original_payment_method"
}
```

### GET /api/transactions/export
**Purpose**: Export transaction history
```http
GET /api/transactions/export?format=csv&startDate=2024-01-01&endDate=2024-01-31
Authorization: Bearer {token}
```

**Response**: CSV file download

## 💳 Payment Methods Endpoints

### GET /api/payment-methods
**Purpose**: Get user payment methods
```http
GET /api/payment-methods?type=CREDIT_CARD&active=true
Authorization: Bearer {token}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "paymentMethods": [
      {
        "id": "pm_123",
        "methodType": "CREDIT_CARD",
        "provider": "STRIPE",
        "displayName": "Visa ****4242",
        "isDefault": true,
        "isActive": true,
        "expiresAt": "2027-12-31T23:59:59Z",
        "metadata": {
          "brand": "visa",
          "last4": "4242",
          "expMonth": 12,
          "expYear": 2027
        },
        "createdAt": "2024-01-01T00:00:00Z"
      }
    ],
    "total": 3
  }
}
```

### POST /api/payment-methods
**Purpose**: Add new payment method
```http
POST /api/payment-methods
Authorization: Bearer {token}
Content-Type: application/json

{
  "methodType": "CREDIT_CARD",
  "provider": "STRIPE",
  "stripePaymentMethodId": "pm_456",
  "setAsDefault": false
}
```

### PUT /api/payment-methods/:methodId
**Purpose**: Update payment method
```http
PUT /api/payment-methods/pm_123
Authorization: Bearer {token}
Content-Type: application/json

{
  "isDefault": true
}
```

### DELETE /api/payment-methods/:methodId
**Purpose**: Remove payment method
```http
DELETE /api/payment-methods/pm_123
Authorization: Bearer {token}
```

### POST /api/payment-methods/:methodId/verify
**Purpose**: Verify payment method
```http
POST /api/payment-methods/pm_123/verify
Authorization: Bearer {token}
Content-Type: application/json

{
  "verificationMethod": "micro_deposits"
}
```

## 🔗 Integration Endpoints

### POST /api/integrations/ppoint/convert
**Purpose**: Convert points to wallet balance
```http
POST /api/integrations/ppoint/convert
Authorization: Bearer {token}
Content-Type: application/json

{
  "walletId": "wallet_123",
  "points": 1000,
  "conversionType": "POINTS_TO_CASH"
}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "conversion": {
      "id": "conv_123",
      "walletId": "wallet_123",
      "pointsAmount": 1000,
      "walletAmount": 10.00,
      "exchangeRate": 0.01,
      "status": "completed"
    },
    "transaction": {
      "id": "tx_789",
      "amount": 10.00,
      "transactionType": "POINTS_CONVERSION"
    }
  }
}
```

### GET /api/integrations/ppoint/rates
**Purpose**: Get current point conversion rates
```http
GET /api/integrations/ppoint/rates
Authorization: Bearer {token}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "rates": {
      "pointsToCash": 0.01,
      "cashToPoints": 100.0,
      "minimumConversion": 100,
      "maximumConversion": 100000
    },
    "lastUpdated": "2024-01-15T10:30:00Z"
  }
}
```

### POST /api/integrations/nft/purchase
**Purpose**: Purchase NFT using wallet
```http
POST /api/integrations/nft/purchase
Authorization: Bearer {token}
Content-Type: application/json

{
  "walletId": "wallet_123",
  "nftId": "nft_456",
  "price": 100.00,
  "currency": "USD"
}
```

### GET /api/integrations/nft/transactions
**Purpose**: Get NFT purchase history
```http
GET /api/integrations/nft/transactions?limit=10
Authorization: Bearer {token}
```

## 🛠️ Admin & Analytics Endpoints

### GET /api/admin/wallets
**Purpose**: Admin wallet overview (Admin only)
```http
GET /api/admin/wallets?status=active&currency=USD&limit=50
Authorization: Bearer {admin_token}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "wallets": [
      {
        "id": "wallet_123",
        "userId": "user_456",
        "userName": "John Doe",
        "userEmail": "john@example.com",
        "walletType": "personal",
        "currency": "USD",
        "balance": 1250.50,
        "isActive": true,
        "riskScore": 0.1,
        "lastActivity": "2024-01-15T10:30:00Z"
      }
    ],
    "stats": {
      "totalWallets": 15000,
      "totalBalance": 2500000.00,
      "activeWallets": 12500
    }
  }
}
```

### POST /api/admin/transactions/:transactionId/adjust
**Purpose**: Admin transaction adjustment
```http
POST /api/admin/transactions/tx_123/adjust
Authorization: Bearer {admin_token}
Content-Type: application/json

{
  "adjustmentAmount": 10.00,
  "reason": "Customer service credit",
  "approvedBy": "admin_456"
}
```

### GET /api/admin/analytics/revenue
**Purpose**: Revenue analytics (Admin only)
```http
GET /api/admin/analytics/revenue?period=monthly&year=2024
Authorization: Bearer {admin_token}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "revenue": {
      "transactionFees": 5000.00,
      "exchangeFees": 1200.00,
      "premiumFeatures": 800.00,
      "total": 7000.00
    },
    "growth": {
      "monthOverMonth": 15.5,
      "yearOverYear": 45.2
    },
    "breakdown": [
      {
        "month": "2024-01",
        "revenue": 7000.00,
        "transactions": 15000
      }
    ]
  }
}
```

### GET /api/admin/fraud/alerts
**Purpose**: Fraud detection alerts (Admin only)
```http
GET /api/admin/fraud/alerts?status=pending&riskLevel=high
Authorization: Bearer {admin_token}
```

### POST /api/admin/users/:userId/limits
**Purpose**: Set user transaction limits (Admin only)
```http
POST /api/admin/users/user_123/limits
Authorization: Bearer {admin_token}
Content-Type: application/json

{
  "limitType": "VERIFIED",
  "dailyLimit": 10000.00,
  "monthlyLimit": 100000.00,
  "perTransactionLimit": 5000.00,
  "effectiveFrom": "2024-01-15T00:00:00Z"
}
```

## 🔄 Exchange & Currency Endpoints

### GET /api/exchange/rates
**Purpose**: Get current exchange rates
```http
GET /api/exchange/rates?from=USD&to=VND
Authorization: Bearer {token}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "rates": [
      {
        "from": "USD",
        "to": "VND", 
        "rate": 24500.00,
        "effectiveFrom": "2024-01-15T00:00:00Z",
        "provider": "EXCHANGE_API"
      }
    ]
  }
}
```

### POST /api/exchange/convert
**Purpose**: Convert between currencies
```http
POST /api/exchange/convert
Authorization: Bearer {token}
Content-Type: application/json

{
  "fromWalletId": "wallet_usd_123",
  "toWalletId": "wallet_vnd_456",
  "amount": 100.00,
  "exchangeRate": 24500.00
}
```

## 📝 Error Handling

### Standard Error Response Format
```json
{
  "success": false,
  "error": {
    "code": "INSUFFICIENT_BALANCE",
    "message": "Insufficient wallet balance for this transaction",
    "details": {
      "requestedAmount": 100.00,
      "availableBalance": 50.00,
      "currency": "USD"
    },
    "timestamp": "2024-01-15T10:30:00Z"
  }
}
```

### Common Error Codes
- `WALLET_NOT_FOUND` - Wallet doesn't exist
- `INSUFFICIENT_BALANCE` - Not enough funds
- `TRANSACTION_LIMIT_EXCEEDED` - Exceeds daily/monthly limits
- `PAYMENT_METHOD_INVALID` - Invalid payment method
- `FRAUD_DETECTED` - Suspicious activity detected
- `CURRENCY_NOT_SUPPORTED` - Unsupported currency
- `WALLET_FROZEN` - Wallet is temporarily frozen

## 🔒 Rate Limiting

| Endpoint Category | Rate Limit | Window |
|------------------|------------|---------|
| **Read Operations** | 1000 requests | 1 hour |
| **Write Operations** | 100 requests | 1 hour |
| **Admin Operations** | 500 requests | 1 hour |
| **High-Value Transactions** | 10 requests | 1 hour |

## 📚 SDK & Integration Examples

### JavaScript/Node.js Example
```javascript
const WalletAPI = require('@your-company/wallet-sdk');

const wallet = new WalletAPI({
  baseURL: 'http://localhost:7015',
  apiKey: 'your-api-key'
});

// Create wallet
const newWallet = await wallet.wallets.create({
  currency: 'USD',
  walletType: 'personal'
});

// Make deposit
const deposit = await wallet.transactions.deposit({
  walletId: newWallet.id,
  amount: 100.00,
  paymentMethodId: 'pm_123'
});
```

---

**API Version**: 1.0.0  
**Last Updated**: January 2024  
**Total Endpoints**: 58