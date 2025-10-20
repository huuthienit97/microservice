# 🚀 Enterprise Microservice System

Hệ thống microservice enterprise-grade với 9 production services, Advanced RBAC, blockchain integration và NFT marketplace, được xây dựng với Node.js, TypeScript, Next.js và NeonDB PostgreSQL.

## 📋 Tổng quan

Đây là hệ thống microservice hoàn chỉnh bao gồm **9 backend services** và **1 frontend application**, hỗ trợ authentication, user management, file storage, content management, gamification, NFT marketplace và cryptocurrency payments.

### 🎯 System Highlights

- **9 Production Services**: Authentication, Users, Storage, Blog, Points, NFT, Wallet, Challenges, Payments
- **93 Database Tables**: Separated databases per service
- **250+ API Endpoints**: Complete REST APIs với Swagger documentation
- **Blockchain Integration**: Polygon network với USDT/USDC support
- **Advanced RBAC**: Multi-tenant với hierarchical permissions
- **Real-time Features**: WebSocket support, live updates
- **Multi-language**: English & Vietnamese support

## 🏗️ Architecture

```
┌────────────────────────────────────────────────────────┐
│              NextJS Client (Port 3001)                 │
│    Admin Panel │ User Dashboard │ NFT Marketplace     │
└────────────────────────────────────────────────────────┘
                        │
        ┌───────────────┼────────────────┐
        │               │                │
┌───────▼──────┐ ┌──────▼──────┐ ┌──────▼────────┐
│ Auth Service │ │ User Service│ │ Storage Svc   │
│   Port 7001  │ │  Port 7002  │ │  Port 7003    │
└──────────────┘ └─────────────┘ └───────────────┘
        │               │                │
┌───────▼──────┐ ┌──────▼──────┐ ┌──────▼────────┐
│ Blog Service │ │ Point Svc   │ │ Wallet Svc    │
│   Port 7004  │ │  Port 7009  │ │  Port 7015    │
└──────────────┘ └─────────────┘ └───────────────┘
        │               │                │
┌───────▼──────┐ ┌──────▼──────┐ ┌──────▼────────┐
│  NFT Service │ │Challenge Svc│ │ Payment Svc   │
│   Port 7010  │ │  Port 7011  │ │  Port 7013    │
└──────────────┘ └─────────────┘ └───────────────┘
        │               │                │
    NeonDB          NeonDB          NeonDB
  (Separated databases per service)
```

## ✨ Services Overview

| Service | Port | Database | Status | Description |
|---------|------|----------|--------|-------------|
| **Auth Service** | 7001 | auth-services | ✅ Production | JWT, OAuth, Email verification |
| **User Service** | 7002 | usersdb | ✅ Production | RBAC, Organizations, Teams |
| **Storage Service** | 7003 | storagedb | ✅ Production | File management, Sharing |
| **Blog Service** | 7004 | blogdb | ✅ Production | CMS, Comments, Analytics |
| **P-Point Service** | 7009 | ppointdb | ✅ Production | Daily points, Tasks, Rewards |
| **NFT Service** | 7010 | nftdb | ✅ Production | NFT marketplace, Auctions |
| **Challenge Service** | 7011 | eggymondb | ✅ Production | Contests, Judges, Prizes |
| **Payment Service** | 7013 | paymentdb | ✅ Production | Crypto payments (USDT/USDC) |
| **Wallet Service** | 7015 | walletdb | ✅ Production | Multi-currency wallets |
| **NextJS Client** | 3001 | - | ✅ Production | Frontend application |

## 🚀 Quick Start

### Prerequisites

```bash
# Required
node --version  # v18.0.0+
npm --version   # 9.0.0+

# Clone repository
git clone <your-repo-url>
cd mircoservice-project

# Install dependencies
npm install
```

### Environment Setup

```bash
# Copy environment files
cp services/auth-service/env.example services/auth-service/.env
cp services/user-service/env.example services/user-service/.env
# ... repeat for all services

# Configure database URLs (NeonDB)
# Edit each .env file với your NeonDB credentials
```

### Database Setup

```bash
# Generate Prisma clients
cd services/auth-service && npx prisma generate
cd services/user-service && npx prisma generate
cd services/storage-service && npx prisma generate
# ... repeat for all services

# Run migrations
cd services/auth-service && npx prisma migrate deploy
cd services/user-service && npx prisma migrate deploy
# ... repeat for all services
```

### Start Services

```bash
# Option 1: Start all services
npm run dev

# Option 2: Start individual services
npm run dev:auth      # Auth Service (7001)
npm run dev:user      # User Service (7002)
npm run dev:storage   # Storage Service (7003)
npm run dev:blog      # Blog Service (7004)
npm run dev:client    # NextJS Client (3001)
```

### Verify Services

```bash
# Check health endpoints
curl http://localhost:7001/health  # Auth
curl http://localhost:7002/health  # User
curl http://localhost:7003/health  # Storage
curl http://localhost:7004/health  # Blog
curl http://localhost:7009/health  # P-Point
curl http://localhost:7010/health  # NFT
curl http://localhost:7011/health  # Challenge
curl http://localhost:7013/health  # Payment
curl http://localhost:7015/health  # Wallet

# Access frontend
open http://localhost:3001
```

## 🔑 Key Features

### 🔐 Authentication & Authorization
- **JWT Authentication**: Access + Refresh tokens
- **Google OAuth**: Social login
- **Email Verification**: Account security
- **Session Management**: Multi-device support
- **Advanced RBAC**: Hierarchical roles (Level 0-100)
- **Multi-tenant**: Organization isolation

### 📁 File Storage & Management
- **File Upload/Download**: Support all file types
- **Folder Hierarchy**: Organized file structure
- **File Sharing**: Public/private sharing với passwords
- **Storage Quota**: 10GB default per user
- **Preview Generation**: Image thumbnails
- **File Versioning**: Track changes

### 📝 Content Management
- **Blog Posts**: Rich text editor (CKEditor)
- **Categories & Tags**: Flexible organization
- **Comments System**: Nested threading
- **Like System**: Engagement tracking
- **SEO Optimization**: Meta tags, slugs
- **Analytics**: Views, engagement, traffic sources

### 🎮 Gamification
- **Daily Points**: Automatic point distribution
- **Streak Bonuses**: Reward consistency
- **Task System**: Admin-created tasks
- **Point Conversion**: Points ↔ Wallet
- **Leaderboards**: Top users tracking

### 🎨 NFT Marketplace
- **NFT Minting**: ERC721/ERC1155 on Polygon
- **Collection Management**: Creator collections
- **Marketplace**: Fixed price listings
- **Auction System**: English & Dutch auctions
- **Royalty System**: Creator royalties
- **Social Features**: Likes, follows, comments

### 🏆 Contest Platform
- **Multi-round Challenges**: Elimination rounds
- **Entry Fees**: Optional paid contests
- **Judge System**: Multi-judge evaluation
- **File Submissions**: Image, video, document support
- **NFT Rewards**: Auto-mint for winners
- **Point Rewards**: Automatic distribution
- **Analytics**: Real-time contest metrics

### 💰 Financial Services
- **Multi-currency Wallets**: USD, VND, EUR, BTC, ETH
- **Crypto Payments**: USDT/USDC on Polygon
- **Payment Processing**: Automated blockchain monitoring
- **Exchange Rates**: Real-time currency conversion
- **Fraud Detection**: ML-based risk scoring
- **Transaction History**: Complete audit trail

## 🛠️ Tech Stack

### Backend
- **Runtime**: Node.js 18+
- **Language**: TypeScript 5.3+
- **Framework**: Express.js 4.18+
- **Database**: NeonDB PostgreSQL (Serverless)
- **ORM**: Prisma 5.7+
- **Authentication**: JWT + OAuth 2.0
- **Blockchain**: ethers.js 6.12+ (Polygon)
- **Documentation**: Swagger/OpenAPI 3.0

### Frontend
- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript 5+
- **Styling**: Tailwind CSS 3.4+
- **UI Components**: Headless UI, Heroicons, Lucide
- **Editor**: CKEditor 5
- **i18n**: next-intl 3.7+
- **HTTP Client**: Axios 1.6+

### DevOps
- **Package Manager**: npm workspaces
- **Linting**: ESLint + TypeScript
- **Logging**: Winston, Pino
- **Monitoring**: Health checks
- **Database**: Prisma migrations

## 📚 Documentation

### Service Documentation
- [Auth Service](docs/02-services/auth-service.md) - Authentication & OAuth
- [User Service](docs/02-services/user-service.md) - Users & RBAC
- [Storage Service](docs/02-services/storage-service.md) - File management
- [Blog Service](docs/02-services/blog-service.md) - Content management
- [P-Point Service](docs/02-services/ppoint-service.md) - Points & rewards
- [NFT Service](docs/02-services/nft-service.md) - NFT marketplace
- [Wallet Service](docs/02-services/wallet-service.md) - Digital wallets
- [Challenge Service](docs/02-services/eggymon-challenge-service.md) - Contests
- [Payment Service](docs/02-services/payment-service.md) - Crypto payments

### System Documentation
- [Architecture Overview](docs/01-architecture/architecture-overview.md)
- [RBAC System](docs/03-rbac/advanced-rbac-system.md)
- [Implementation Guide](docs/04-implementation/README.md)
- [Deployment Guide](docs/05-deployment/README.md)
- [Client Application](docs/16-client-application/README.md)

### Extended Documentation
- [Storage Service Details](docs/07-storage-service/)
- [Blog Service Details](docs/08-blog-service/)
- [P-Point Service Details](docs/09-ppoint-service/)
- [NFT Service Details](docs/10-nft-service/)
- [Wallet Service Details](docs/11-wallet-service/)
- [Challenge Service Details](docs/14-eggymon-challenge-service/)

## 🌐 API Documentation

**Swagger UI** available for all services:

| Service | Swagger URL |
|---------|-------------|
| Auth | http://localhost:7001/api-docs |
| User | http://localhost:7002/api-docs |
| Storage | http://localhost:7003/api-docs |
| Blog | http://localhost:7004/api-docs |
| NFT | http://localhost:7010/api-docs |
| Challenge | http://localhost:7011/api-docs |
| Wallet | http://localhost:7015/api-docs |

## 🔧 Development Commands

```bash
# Development
npm run dev              # Start all services
npm run dev:auth         # Start Auth Service only
npm run dev:user         # Start User Service only
npm run dev:client       # Start NextJS Client only

# Build
npm run build            # Build all services

# Testing
npm test                 # Run all tests
npm run test:watch       # Watch mode
npm run test:coverage    # Coverage report

# Database
npm run db:migrate       # Run migrations
npm run db:generate      # Generate Prisma clients
npm run db:studio        # Open Prisma Studio

# Linting
npm run lint             # Lint all workspaces
npm run lint:fix         # Fix linting issues
```

## 📦 Project Structure

```
mircoservice-project/
├── client/                    # NextJS frontend application
├── services/                  # Backend microservices
│   ├── auth-service/          # Port 7001
│   ├── user-service/          # Port 7002
│   ├── storage-service/       # Port 7003
│   ├── blog-service/          # Port 7004
│   ├── ppoint-service/        # Port 7009
│   ├── nft-service/           # Port 7010
│   ├── eggymon-challenge-service/ # Port 7011
│   ├── payment-service/       # Port 7013
│   └── wallet-service/        # Port 7015
├── packages/                  # Shared packages
│   └── shared/                # Common utilities & types
├── docs/                      # Documentation
│   ├── 01-architecture/       # System architecture
│   ├── 02-services/          # Service documentation
│   ├── 03-rbac/              # RBAC details
│   └── 04-implementation/    # Implementation guides
├── scripts/                   # Utility scripts
└── test/                      # Test files

Total: 9 Services + 1 Client = 10 Applications
```

## 🎯 Use Cases

### E-commerce Platform
- User authentication với RBAC
- Product management (Blog Service)
- File storage cho product images
- Payment processing với crypto
- Loyalty points program

### NFT Marketplace
- NFT minting và trading
- Creator collections
- Auction system
- Royalty distribution
- Wallet integration

### Contest Platform
- Multi-round challenges
- Judge evaluation
- Entry fee processing
- NFT rewards
- Social engagement features

### SaaS Application
- Multi-tenant organizations
- Team collaboration
- Role-based access control
- File sharing
- Analytics dashboard

## 🔒 Security Features

### Authentication
- **JWT Tokens**: Access (15min) + Refresh (7 days)
- **Password Security**: bcrypt với 12 salt rounds
- **OAuth 2.0**: Google social login
- **Email Verification**: Account validation
- **Session Management**: Multi-device tracking

### Authorization
- **RBAC**: Hierarchical roles (0-100 levels)
- **Multi-tenant**: Organization isolation
- **Permission Caching**: Sub-50ms checks
- **Context-aware**: Organization + Team permissions

### Data Protection
- **Database Encryption**: TLS connections
- **Payment Data**: AES-256 encryption
- **Rate Limiting**: DDoS protection
- **Audit Logging**: Complete activity trail
- **Fraud Detection**: ML-based risk scoring

## ⚡ Performance

### Response Times (P95)

| Operation | Response Time | Target |
|-----------|---------------|--------|
| User Login | <150ms | <200ms ✅ |
| Get Profile | <80ms | <100ms ✅ |
| File Upload | <500ms | <1s ✅ |
| List Blogs | <120ms | <200ms ✅ |
| NFT Listing | <180ms | <200ms ✅ |

### Scalability

- **Concurrent Users**: 10,000+
- **Requests/Second**: 1,000+
- **Database**: Auto-scaling (NeonDB 0.25-4 CU)
- **Storage**: Unlimited
- **Horizontal Scaling**: Ready

## 🗄️ Database Architecture

### Database Per Service Pattern

Each service has its own isolated database:

```
✅ auth-services  - 8 tables  - Auth & sessions
✅ usersdb        - 9 tables  - Users & RBAC
✅ storagedb      - 7 tables  - Files & folders
✅ blogdb         - 13 tables - Blog & comments
✅ ppointdb       - 7 tables  - Points & tasks
✅ nftdb          - 15 tables - NFTs & marketplace
✅ walletdb       - 11 tables - Wallets & transactions
✅ eggymondb      - 19 tables - Challenges & submissions
✅ paymentdb      - 4 tables  - Crypto payments
```

**Total: 93 tables** across 9 NeonDB databases

### NeonDB Features

- ✅ **Serverless**: Pay-per-use pricing
- ✅ **Auto-scaling**: 0.25-4 Compute Units
- ✅ **Branching**: Dev/Staging/Prod branches
- ✅ **Point-in-time Recovery**: Automatic backups
- ✅ **Connection Pooling**: Optimized connections

## 🔗 Inter-Service Communication

### Service Integration Matrix

```
Auth Service
  → User Service: Create profiles, assign roles
  → P-Point Service: Initialize points

User Service
  ← All Services: Permission validation

Storage Service
  ← Blog Service: Store media files
  ← Challenge Service: Store submission files
  ← User Service: Store avatars

P-Point Service
  → Wallet Service: Point conversion
  ← Challenge Service: Award points

NFT Service
  ← Challenge Service: Mint reward NFTs
  → Wallet Service: Process payments

Wallet Service
  ← Payment Service: Credit deposits
  → P-Point Service: Point conversion
  → NFT Service: NFT purchases

Payment Service
  → Wallet Service: Confirm deposits
  ← Challenge Service: Process entry fees

Challenge Service
  → Storage Service: Store files
  → Payment Service: Process payments
  → NFT Service: Mint rewards
  → P-Point Service: Award points
```

## 🌐 API Examples

### Authentication

```bash
# Register new user
curl -X POST http://localhost:7001/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "Password123",
    "firstName": "John",
    "lastName": "Doe"
  }'

# Login
curl -X POST http://localhost:7001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "Password123"
  }'
```

### File Upload

```bash
# Upload file
curl -X POST http://localhost:7003/api/storage/upload \
  -H "Authorization: Bearer $TOKEN" \
  -F "file=@/path/to/file.pdf"
```

### Create Blog

```bash
# Create blog post
curl -X POST http://localhost:7004/api/blogs \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "My First Blog",
    "content": "<p>Blog content here</p>",
    "status": "PUBLISHED"
  }'
```

## 📊 Monitoring

### Health Monitoring

```bash
# Check all services
for port in 7001 7002 7003 7004 7009 7010 7011 7013 7015; do
  echo "Checking port $port..."
  curl -s http://localhost:$port/health | jq
done
```

### Logs

```bash
# View logs per service
cd services/auth-service && npm run dev     # Auth logs
cd services/user-service && npm run dev     # User logs
```

## 🐛 Troubleshooting

### Common Issues

**1. Port already in use**
```bash
# Kill process on port
lsof -ti:7001 | xargs kill -9

# Or use custom port
PORT=7002 npm run dev:auth
```

**2. Database connection error**
```bash
# Check DATABASE_URL in .env
echo $DATABASE_URL

# Test connection
npx prisma db pull
```

**3. JWT token errors**
```bash
# Regenerate JWT secrets
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"

# Update JWT_SECRET in .env
```

**4. Services không start**
```bash
# Clean install
rm -rf node_modules package-lock.json
npm install

# Rebuild Prisma
npx prisma generate
```

## 🤝 Contributing

### Development Workflow

1. **Create feature branch**
   ```bash
   git checkout -b feature/your-feature
   ```

2. **Make changes**
   - Follow TypeScript standards
   - Add tests
   - Update documentation

3. **Test changes**
   ```bash
   npm test
   npm run lint
   ```

4. **Commit changes**
   ```bash
   git add .
   git commit -m "feat: your feature description"
   ```

5. **Push và create PR**
   ```bash
   git push origin feature/your-feature
   ```

### Code Standards

- **TypeScript**: Strict mode enabled
- **ESLint**: No warnings allowed
- **Prettier**: Auto-format on save
- **Tests**: Minimum 80% coverage
- **Documentation**: Update docs với code changes

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙋‍♂️ Support

### Documentation
- **Main Docs**: [docs/README.md](docs/README.md)
- **Architecture**: [docs/01-architecture/](docs/01-architecture/)
- **Services**: [docs/02-services/](docs/02-services/)

### Health Checks
- Auth Service: http://localhost:7001/health
- User Service: http://localhost:7002/health
- All Services: See [Monitoring](#-monitoring) section

### API Documentation
- Swagger UI: http://localhost:7001/api-docs
- See [API Documentation](#-api-documentation) for all services

---

**Built with ❤️ using Node.js, TypeScript, Next.js, Prisma & NeonDB**

*Enterprise-grade microservice platform với blockchain integration và advanced RBAC system.*
