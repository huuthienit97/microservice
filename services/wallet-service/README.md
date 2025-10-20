# 💰 Wallet Service

**Digital Wallet & Payment System** - Microservice thứ 7 trong ecosystem

[![Node.js](https://img.shields.io/badge/Node.js-18+-green.svg)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0+-blue.svg)](https://www.typescriptlang.org/)
[![Express](https://img.shields.io/badge/Express-4.18+-orange.svg)](https://expressjs.com/)
[![Prisma](https://img.shields.io/badge/Prisma-5.0+-purple.svg)](https://www.prisma.io/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-NeonDB-blue.svg)](https://neon.tech/)

## 🚀 Overview

Wallet Service cung cấp comprehensive digital wallet solution với multi-currency support, payment gateway integration, và seamless service integrations.

### ✨ Key Features

- 💰 **Multi-Currency Support**: USD, VND, EUR, BTC, ETH, Points
- 🔒 **PCI DSS Compliant**: Bank-level security với AES-256 encryption
- ⚡ **Real-time Processing**: < 100ms response time, 99.99% uptime
- 🔗 **Service Integration**: Auth, User, PPoint, NFT Services
- 🌍 **Payment Gateways**: Stripe, PayPal, VNPay, Banking APIs
- 🛡️ **Fraud Detection**: ML-based risk scoring system
- 📊 **Analytics**: Comprehensive financial reporting

## 🏗️ Architecture

```
Wallet Service (Port 7015)
├── Multi-Currency Wallets
├── Transaction Engine
├── Payment Processing
├── Security Framework
├── Service Integrations
└── Admin Dashboard
```

### 🔗 Service Dependencies

| Service | Port | Purpose |
|---------|------|---------|
| **Auth Service** | 7001 | JWT authentication, MFA |
| **User Service** | 7002 | RBAC, organization management |
| **PPoint Service** | 7009 | Point-to-wallet conversion |
| **NFT Service** | 7010 | NFT purchase processing |
| **Storage Service** | 7003 | Receipt & document storage |

## 🚀 Quick Start

### Prerequisites

- Node.js 18+
- PostgreSQL (NeonDB)
- Redis (optional, for caching)

### Installation

```bash
# Navigate to service directory
cd services/wallet-service

# Install dependencies
npm install

# Copy environment configuration
cp .env.example .env

# Update .env with your database credentials
nano .env

# Generate Prisma client
npm run prisma:generate

# Run database migrations
npm run prisma:migrate

# Seed database with initial data
npm run prisma:seed

# Start development server
npm run dev
```

### 🐳 Docker Setup

```bash
# Build Docker image
npm run docker:build

# Run container
npm run docker:run

# Or use docker-compose (if available)
docker-compose up wallet-service
```

## 📊 API Documentation

### 🌐 Base URL
- **Development**: `http://localhost:7015`
- **Production**: `https://api.wallet-service.com`

### 📚 Interactive Documentation
- **Swagger UI**: `http://localhost:7015/api-docs`
- **Health Check**: `http://localhost:7015/health`
- **Service Info**: `http://localhost:7015/info`

### 🔐 Authentication

All API endpoints require JWT Bearer token:

```http
Authorization: Bearer {jwt_token}
```

### 📋 Main Endpoints

| Category | Endpoints | Description |
|----------|-----------|-------------|
| **Health** | 3 | Service monitoring |
| **Wallets** | 12 | Multi-currency wallet management |
| **Transactions** | 18 | Payment processing & history |
| **Payment Methods** | 10 | Payment method management |
| **Integrations** | 8 | Service integrations |
| **Admin** | 7 | Administrative operations |
| **Total** | **58 endpoints** | Complete functionality |

## 💳 Supported Currencies

### 💵 Fiat Currencies
- **USD** - US Dollar (Primary)
- **VND** - Vietnamese Dong
- **EUR** - Euro
- **GBP** - British Pound
- **JPY** - Japanese Yen

### ₿ Cryptocurrencies
- **BTC** - Bitcoin
- **ETH** - Ethereum
- **USDC** - USD Coin
- **USDT** - Tether

### 🎯 Points & Rewards
- **POINTS** - P-Point Service integration
- **REWARDS** - General reward points

## 🔄 Integration Examples

### Point Conversion
```typescript
// Convert points to wallet balance
POST /api/integrations/ppoint/convert
{
  "walletId": "wallet_123",
  "points": 1000,
  "conversionType": "POINTS_TO_CASH"
}
```

### NFT Purchase
```typescript
// Purchase NFT using wallet
POST /api/integrations/nft/purchase
{
  "walletId": "wallet_123",
  "nftId": "nft_456",
  "price": 100.00,
  "currency": "USD"
}
```

### Multi-Currency Transfer
```typescript
// Transfer between different currency wallets
POST /api/transactions/transfer
{
  "fromWalletId": "wallet_usd_123",
  "toWalletId": "wallet_vnd_456",
  "amount": 100.00,
  "exchangeRate": 24500.00
}
```

## 🛡️ Security Features

### 🔒 Data Protection
- **AES-256** encryption for sensitive data
- **TLS 1.3** for data in transit
- **PCI DSS Level 1** compliance
- **Key rotation** every 90 days

### 🚨 Fraud Detection
- **Real-time risk scoring** (0-100)
- **Behavioral pattern analysis**
- **Device fingerprinting**
- **Geolocation validation**
- **Velocity checks**

### 🛂 Multi-Factor Authentication
- **TOTP** authentication
- **SMS** verification
- **Biometric** support (mobile)
- **Hardware keys** (YubiKey)

## 📈 Performance Targets

| Metric | Target | Current |
|--------|--------|---------|
| **API Response Time** | < 100ms | TBD |
| **System Uptime** | 99.99% | TBD |
| **Transaction Throughput** | 1000 TPS | TBD |
| **Fraud Detection Accuracy** | > 95% | TBD |
| **Error Rate** | < 0.01% | TBD |

## 🧪 Testing

### Run Tests
```bash
# Unit tests
npm test

# Watch mode
npm run test:watch

# Coverage report
npm run test:coverage

# E2E tests
npm run test:e2e
```

### Test Coverage
- **Target**: 80% coverage
- **Branches**: 70%
- **Functions**: 70%
- **Lines**: 70%

## 📊 Database Schema

### Core Tables (12)
- `wallets` - Multi-currency user wallets
- `wallet_transactions` - Transaction history
- `payment_methods` - Encrypted payment storage
- `exchange_rates` - Currency conversion rates
- `transaction_limits` - User tier limits
- `wallet_audit_logs` - Security audit trails
- `fraud_detection_logs` - Suspicious activities
- `ppoint_conversions` - Point conversions
- `nft_transactions` - NFT purchases
- `wallet_addresses` - Crypto addresses
- `transaction_reservations` - Escrow system

### Relationships
```mermaid
erDiagram
    WALLETS ||--o{ WALLET_TRANSACTIONS : has
    WALLETS ||--o{ PAYMENT_METHODS : owns
    WALLET_TRANSACTIONS ||--o{ PPOINT_CONVERSIONS : includes
    WALLET_TRANSACTIONS ||--o{ NFT_TRANSACTIONS : includes
```

## 🔧 Development

### Project Structure
```
services/wallet-service/
├── src/
│   ├── config/           # Configuration files
│   ├── controllers/      # HTTP request handlers
│   ├── middleware/       # Express middleware
│   ├── routes/          # API routes
│   ├── services/        # Business logic
│   ├── types/           # TypeScript types
│   ├── utils/           # Utilities
│   └── validators/      # Input validation
├── prisma/              # Database schema & migrations
├── tests/               # Test files
└── docs/               # Additional documentation
```

### Available Scripts
```bash
npm run dev          # Start development server
npm run build        # Build for production
npm run start        # Start production server
npm test             # Run tests
npm run lint         # Run ESLint
npm run prisma:*     # Database operations
```

## 🚀 Deployment

### Environment Variables
```bash
# Required
DATABASE_URL=postgresql://...
JWT_SECRET=your_secret
STRIPE_SECRET_KEY=sk_...
PAYPAL_CLIENT_ID=...
ENCRYPTION_KEY=32_character_key

# Optional
REDIS_URL=redis://localhost:6379
LOG_LEVEL=info
RATE_LIMIT_MAX_REQUESTS=1000
```

### Production Checklist
- [ ] Environment variables configured
- [ ] Database migrations applied
- [ ] SSL certificates installed
- [ ] Monitoring setup
- [ ] Backup strategy implemented
- [ ] Security audit completed

## 📚 Documentation

- [Database Design](./docs/database-design.md)
- [API Specification](./docs/api-specification.md)
- [Security Framework](./docs/security-framework.md)
- [Integration Guide](./docs/integration-guide.md)
- [Implementation Plan](./docs/implementation-plan.md)

## 🤝 Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open Pull Request

### Code Standards
- TypeScript strict mode
- ESLint + Prettier
- 80%+ test coverage
- Security-first development

## 📞 Support

- **Documentation**: `/api-docs`
- **Health Check**: `/health`
- **Metrics**: `/metrics`
- **Issues**: GitHub Issues
- **Security**: security@company.com

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

**🏦 Wallet Service** - Powering the future of digital payments  
**Version**: 1.0.0 | **Port**: 7015 | **Status**: In Development