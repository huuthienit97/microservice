# NFT Service (Port 7010) - NFT Marketplace & Auction System

## 🎯 Tổng quan hệ thống

**NFT Service** là microservice thứ 6 trong hệ thống, cung cấp đầy đủ chức năng NFT Marketplace, Auction system và NFT management trên Polygon blockchain.

## 📊 Thông tin cơ bản

| Thông tin | Chi tiết |
|-----------|----------|
| **Port** | 7010 |
| **Database** | nftdb (NeonDB PostgreSQL) |
| **Blockchain** | Polygon (Layer 2 Ethereum) |
| **Technology Stack** | Node.js, Express, TypeScript, Prisma, Web3.js, ethers.js |
| **Status** | 🚧 Planning Phase |

## 🏗️ Architecture Overview

```mermaid
graph TB
    subgraph "NFT Service (Port 7010)"
        A[NFT Management] --> B[Marketplace]
        A --> C[Auction System]
        A --> D[Collection Management]
        B --> E[Buy/Sell Operations]
        C --> F[Bidding System]
        D --> G[Royalty Management]
    end
    
    subgraph "Blockchain Integration"
        H[Polygon Network] --> I[Smart Contracts]
        I --> J[NFT Contract (ERC-721)]
        I --> K[Marketplace Contract]
        I --> L[Auction Contract]
    end
    
    subgraph "External Services"
        M[IPFS Storage] --> N[Metadata Storage]
        O[Storage Service] --> P[Image/Media Files]
    end
    
    A --> I
    E --> K
    F --> L
    N --> A
    P --> A
```

## 🎨 Core Features

### 1. NFT Management
- **Minting**: Tạo NFT từ digital assets
- **Metadata Management**: IPFS integration cho metadata
- **Collection Organization**: Nhóm NFTs theo collections
- **Royalty System**: Phân chia royalties cho creators

### 2. Marketplace System
- **Buy/Sell**: Mua bán NFT với fixed price
- **Offer System**: Đặt offer cho NFTs
- **Price Discovery**: Lịch sử giá và trending
- **Search & Filter**: Tìm kiếm NFT theo nhiều tiêu chí

### 3. Auction System
- **English Auction**: Đấu giá tăng dần
- **Dutch Auction**: Đấu giá giảm dần
- **Reserve Price**: Giá khởi điểm tối thiểu
- **Auto-bidding**: Tự động đấu giá

### 4. Advanced Features
- **Fractional Ownership**: Chia sở hữu NFT
- **Staking Rewards**: Stake NFT để nhận rewards
- **Creator Analytics**: Thống kê cho creators
- **Portfolio Management**: Quản lý danh mục NFT

## 💾 Database Schema

### Core Tables (15 bảng chính)
1. **nfts** - NFT information và metadata
2. **collections** - NFT collections
3. **marketplace_listings** - Marketplace listings
4. **auctions** - Auction sessions
5. **bids** - Auction bids
6. **offers** - Direct offers
7. **transactions** - Blockchain transactions
8. **royalties** - Royalty configurations
9. **favorites** - User favorites
10. **categories** - NFT categories
11. **attributes** - NFT traits/attributes
12. **marketplace_analytics** - Analytics data
13. **creator_earnings** - Creator revenue tracking
14. **nft_activities** - Activity logs
15. **staking_pools** - NFT staking pools

## 🔗 API Endpoints Overview

### NFT Operations (15 endpoints)
- CRUD operations cho NFTs
- Minting và metadata management
- Transfer và ownership tracking

### Marketplace (12 endpoints)
- Listing management
- Buy/sell operations
- Offer system

### Auction System (10 endpoints)
- Auction CRUD
- Bidding operations
- Auction resolution

### Analytics (8 endpoints)
- Market analytics
- Creator statistics
- Portfolio analytics

**Tổng cộng: 45+ API endpoints**

## 🔐 Security & Compliance

### Smart Contract Security
- **Reentrancy Protection**: Ngăn chặn reentrancy attacks
- **Access Control**: Role-based permissions
- **Pause Mechanism**: Emergency pause functionality
- **Upgrade Pattern**: Proxy pattern cho upgrades

### Data Security
- **Metadata Integrity**: IPFS hash verification
- **Transaction Verification**: Blockchain confirmation
- **Rate Limiting**: API rate limiting
- **RBAC Integration**: Role-based access control

## 🌐 Blockchain Integration

### Polygon Network
- **Network**: Polygon Mainnet (Chain ID: 137)
- **Testnet**: Mumbai (Chain ID: 80001)
- **RPC Endpoints**: Multiple providers (Alchemy, Infura)
- **Gas Optimization**: Efficient smart contracts

### Smart Contracts
```solidity
// Core contracts structure
contracts/
├── NFTCollection.sol      - ERC-721 implementation
├── Marketplace.sol        - Buy/sell operations
├── Auction.sol           - Auction system
├── Royalty.sol           - Royalty distribution
└── Staking.sol           - NFT staking
```

## 📱 Frontend Integration

### Web3 Components
- **Wallet Connection**: MetaMask, WalletConnect integration
- **NFT Gallery**: Display user NFTs
- **Marketplace UI**: Browse và purchase interface
- **Auction Interface**: Real-time bidding
- **Creator Dashboard**: Mint và manage NFTs

### React Components (25+ components)
```tsx
components/nft/
├── NFTCard.tsx           - NFT display card
├── NFTGallery.tsx        - Gallery view
├── MintForm.tsx          - NFT minting form
├── MarketplaceGrid.tsx   - Marketplace grid
├── AuctionCard.tsx       - Auction display
├── BiddingInterface.tsx  - Bidding UI
└── CreatorDashboard.tsx  - Creator tools
```

## 🚀 Implementation Roadmap

### Phase 1: Foundation (Tuần 1-2)
- Database schema setup
- Basic API structure
- Smart contract development
- IPFS integration

### Phase 2: Core Features (Tuần 3-5)
- NFT CRUD operations
- Minting functionality
- Basic marketplace
- Wallet integration

### Phase 3: Advanced Features (Tuần 6-8)
- Auction system
- Offer system
- Analytics dashboard
- Creator tools

### Phase 4: Optimization (Tuần 9-10)
- Performance optimization
- Security audit
- Frontend polish
- Production deployment

## 📈 Performance Targets

| Metric | Target |
|--------|--------|
| **API Response Time** | < 200ms (95th percentile) |
| **NFT Minting** | < 30 seconds |
| **Search Results** | < 100ms |
| **Image Loading** | < 2 seconds |
| **Blockchain Sync** | < 5 minutes delay |

## 🔧 Development Environment

### Prerequisites
- Node.js 18+
- PostgreSQL (NeonDB)
- Polygon RPC access
- IPFS node hoặc Pinata API
- MetaMask for testing

### Environment Variables
```env
# Database
DATABASE_URL="postgresql://..."

# Blockchain
POLYGON_RPC_URL="https://polygon-rpc.com"
PRIVATE_KEY="your-private-key"
CONTRACT_ADDRESS="0x..."

# IPFS
IPFS_API_URL="https://api.pinata.cloud"
PINATA_API_KEY="your-api-key"

# Service Integration
AUTH_SERVICE_URL="http://localhost:7001"
USER_SERVICE_URL="http://localhost:7002"
STORAGE_SERVICE_URL="http://localhost:7003"
```

## 📚 Documentation Files

1. **database-design.md** - Chi tiết database schema
2. **smart-contracts.md** - Smart contract specifications  
3. **api-specification.md** - API endpoint documentation
4. **blockchain-integration.md** - Polygon integration guide
5. **frontend-integration.md** - Frontend components guide
6. **implementation-plan.md** - Chi tiết implementation plan
7. **security-audit.md** - Security considerations
8. **SUMMARY.md** - Tổng kết và metrics

## 🎯 Success Metrics

### Technical Metrics
- **Service Uptime**: 99.9%
- **Transaction Success Rate**: 99.5%
- **API Error Rate**: < 0.1%
- **Smart Contract Gas Efficiency**: < 100K gas per transaction

### Business Metrics
- **NFT Trading Volume**: Target $100K+ monthly
- **Active Users**: 1000+ monthly active users
- **Creator Adoption**: 100+ active creators
- **Platform Fee Revenue**: 2.5% commission per transaction

---

*Tài liệu này sẽ được cập nhật liên tục trong quá trình development.*