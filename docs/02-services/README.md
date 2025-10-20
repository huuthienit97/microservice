# Service Documentation Index

## Tổng quan

Thư mục này chứa documentation chi tiết cho từng microservice trong hệ thống. Mỗi service có document riêng mô tả architecture, APIs, database schema, và integration points.

## Danh sách Services

### ✅ Production-Ready Services

| Service | Port | Database | Documentation | Status |
|---------|------|----------|---------------|--------|
| **Auth Service** | 7001 | `auth-services` | [auth-service.md](./auth-service.md) | ✅ Production |
| **User Service** | 7002 | `usersdb` | [user-service.md](./user-service.md) | ✅ Production |
| **Storage Service** | 7003 | `storagedb` | [storage-service.md](./storage-service.md) | ✅ Production |
| **Blog Service** | 7004 | `blogdb` | [blog-service.md](./blog-service.md) | ✅ Production |
| **P-Point Service** | 7009 | `ppointdb` | [ppoint-service.md](./ppoint-service.md) | ✅ Production |
| **NFT Service** | 7010 | `nftdb` | [nft-service.md](./nft-service.md) | ✅ Production |
| **Eggymon Challenge** | 7011 | `eggymondb` | [eggymon-challenge-service.md](./eggymon-challenge-service.md) | ✅ Production |
| **Payment Service** | 7013 | `paymentdb` | [payment-service.md](./payment-service.md) | ✅ Production |
| **Wallet Service** | 7015 | `walletdb` | [wallet-service.md](./wallet-service.md) | ✅ Production |

### 🎨 Frontend Application

| Application | Port | Documentation | Status |
|-------------|------|---------------|--------|
| **NextJS Client** | 3001 | [../16-client-application/](../16-client-application/README.md) | ✅ Production |

## Service Categories

### Core Services (Authentication & Users)

1. **[Auth Service](./auth-service.md)** - Authentication & Authorization
   - JWT authentication
   - Google OAuth integration
   - Email verification
   - Password management
   - Session management

2. **[User Service](./user-service.md)** - User Management & RBAC
   - User profiles
   - Organizations & Teams
   - Role-based access control
   - Permission management
   - Organization request workflow

### Content & Storage Services

3. **[Storage Service](./storage-service.md)** - File Management
   - File upload/download
   - Folder hierarchy
   - File sharing
   - Quota management
   - Preview generation

4. **[Blog Service](./blog-service.md)** - Content Management
   - Blog posts CRUD
   - Categories & Tags
   - Comments & Likes
   - Analytics & SEO
   - Media management

### Gamification Services

5. **[P-Point Service](./ppoint-service.md)** - Points & Rewards
   - Daily points system
   - Task management
   - Streak tracking
   - Point transactions
   - Point-to-wallet conversion

6. **[Eggymon Challenge Service](./eggymon-challenge-service.md)** - Contest Platform
   - Multi-round challenges
   - Participant management
   - Judge evaluation system
   - NFT rewards
   - Entry fee processing

### Blockchain & Finance Services

7. **[NFT Service](./nft-service.md)** - NFT Marketplace
   - NFT minting
   - Collection management
   - Marketplace listings
   - Auction system
   - Royalty distribution

8. **[Wallet Service](./wallet-service.md)** - Digital Wallet
   - Multi-currency wallets
   - Transaction management
   - Payment methods
   - Exchange rates
   - Fraud detection

9. **[Payment Service](./payment-service.md)** - Blockchain Payments
   - Crypto payment processing
   - Blockchain monitoring
   - USDT/USDC support
   - Automatic confirmation
   - Payment intents

## Service Communication Matrix

### Inter-service Dependencies

```
Auth Service
  ↓ Creates user profiles
User Service
  ↓ Provides user data
Storage Service ← Blog Service ← P-Point Service
  ↓ Stores media        ↓ Awards points    ↓ Converts points
NFT Service → Wallet Service ← Payment Service
  ↓ Rewards NFTs    ↓ Processes payments   ↓ Confirms payments
Challenge Service
```

### Communication Patterns

| From Service | To Service | Purpose |
|--------------|------------|---------|
| Auth → User | Profile creation, role assignment |
| Auth ← All Services | Token validation |
| User → All Services | Permission checking |
| Storage ← Blog | Media storage |
| Storage ← Challenge | Submission files |
| P-Point → Wallet | Point conversion |
| P-Point ← Challenge | Reward points |
| NFT ← Challenge | Mint reward NFTs |
| Wallet ← NFT | Process NFT payments |
| Payment → Wallet | Crypto deposits |
| Payment ← Challenge | Entry fee processing |

## Quick Access Links

### Service Documentation
- [Auth Service Details](./auth-service.md)
- [User Service Details](./user-service.md)
- [Storage Service Details](./storage-service.md)
- [Blog Service Details](./blog-service.md)
- [P-Point Service Details](./ppoint-service.md)
- [NFT Service Details](./nft-service.md)
- [Wallet Service Details](./wallet-service.md)
- [Challenge Service Details](./eggymon-challenge-service.md)
- [Payment Service Details](./payment-service.md)

### Extended Documentation
- [Auth Service Full Docs](../02-services/auth-service.md)
- [Storage Service Full Docs](../07-storage-service/)
- [Blog Service Full Docs](../08-blog-service/)
- [P-Point Service Full Docs](../09-ppoint-service/)
- [NFT Service Full Docs](../10-nft-service/)
- [Wallet Service Full Docs](../11-wallet-service/)
- [Challenge Service Full Docs](../14-eggymon-challenge-service/)

### Architecture & Implementation
- [Architecture Overview](../01-architecture/architecture-overview.md)
- [RBAC System](../03-rbac/advanced-rbac-system.md)
- [Organization Workflow](../06-organization-workflow/README.md)
- [Implementation Guide](../04-implementation/README.md)
- [Deployment Guide](../05-deployment/README.md)

## Port Mapping Reference

| Port | Service | Database | Status |
|------|---------|----------|--------|
| 3001 | NextJS Client | - | ✅ Running |
| 7001 | Auth Service | auth-services | ✅ Running |
| 7002 | User Service | usersdb | ✅ Running |
| 7003 | Storage Service | storagedb | ✅ Running |
| 7004 | Blog Service | blogdb | ✅ Running |
| 7009 | P-Point Service | ppointdb | ✅ Running |
| 7010 | NFT Service | nftdb | ✅ Running |
| 7011 | Eggymon Challenge | eggymondb | ✅ Running |
| 7013 | Payment Service | paymentdb | ✅ Running |
| 7015 | Wallet Service | walletdb | ✅ Running |

## Service Health Endpoints

```bash
# Quick health check all services
curl http://localhost:7001/health  # Auth
curl http://localhost:7002/health  # User
curl http://localhost:7003/health  # Storage
curl http://localhost:7004/health  # Blog
curl http://localhost:7009/health  # P-Point
curl http://localhost:7010/health  # NFT
curl http://localhost:7011/health  # Challenge
curl http://localhost:7013/health  # Payment
curl http://localhost:7015/health  # Wallet
```

## Swagger Documentation

| Service | Swagger UI |
|---------|------------|
| Auth | http://localhost:7001/api-docs |
| User | http://localhost:7002/api-docs |
| Storage | http://localhost:7003/api-docs |
| Blog | http://localhost:7004/api-docs |
| NFT | http://localhost:7010/api-docs |
| Challenge | http://localhost:7011/api-docs |
| Wallet | http://localhost:7015/api-docs |

## Technology Stack Summary

### Backend
- **Runtime**: Node.js 18+
- **Language**: TypeScript
- **Framework**: Express.js
- **Database**: NeonDB PostgreSQL
- **ORM**: Prisma
- **Authentication**: JWT + OAuth 2.0
- **Blockchain**: ethers.js (Polygon)

### Frontend
- **Framework**: Next.js 14
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **UI Components**: Headless UI, Lucide
- **Editor**: CKEditor 5
- **i18n**: next-intl

### DevOps
- **Package Manager**: npm workspaces
- **Linting**: ESLint + TypeScript
- **Logging**: Winston, Pino
- **API Docs**: Swagger/OpenAPI

## Common Patterns

### API Response Format

All services use consistent response format:

```json
{
  "success": true,
  "data": { ... },
  "message": "Optional message"
}
```

### Error Response Format

```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable message",
    "details": { ... }
  }
}
```

### Authentication Header

```
Authorization: Bearer <jwt-token>
```

### Service-to-Service Authentication

```
X-Service-Secret: <shared-secret>
```

## Getting Started

### 1. Read Service Docs
Start với service bạn cần:
- Authentication → [Auth Service](./auth-service.md)
- User Management → [User Service](./user-service.md)
- File Storage → [Storage Service](./storage-service.md)

### 2. Check API Specs
Mỗi service doc có complete API endpoint list với:
- Request/Response formats
- Authentication requirements
- Error codes

### 3. Review Database Schema
Understand data models và relationships.

### 4. Check Integration Points
See how services communicate với nhau.

## Related Documentation

- [Architecture Overview](../01-architecture/architecture-overview.md)
- [RBAC System](../03-rbac/README.md)
- [Implementation Guide](../04-implementation/README.md)
- [Deployment Guide](../05-deployment/README.md)
- [Client Application](../16-client-application/README.md)
