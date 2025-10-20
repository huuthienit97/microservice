# Implementation Plan - NFT Service (10 Tuần)

## 🎯 Overview

**Project Duration**: 10 tuần (70 ngày làm việc)  
**Team Size**: 3-4 developers  
**Methodology**: Agile/Scrum với 2-week sprints  
**Deliverable**: Production-ready NFT Marketplace & Auction System

## 📊 Resource Allocation

### Team Structure
- **Lead Developer** (1): Architecture, smart contracts, complex features
- **Backend Developer** (1): API development, database, blockchain integration  
- **Frontend Developer** (1): React components, Web3 integration, UI/UX
- **DevOps/QA** (1): Testing, deployment, monitoring

### Technology Stack
- **Backend**: Node.js, Express, TypeScript, Prisma
- **Database**: NeonDB PostgreSQL
- **Blockchain**: Polygon, Solidity, ethers.js, Web3.js
- **Storage**: IPFS (Pinata), Local storage service integration
- **Frontend**: React, Next.js, TailwindCSS, Web3Modal
- **Testing**: Jest, Supertest, Hardhat
- **Documentation**: Swagger/OpenAPI 3.0

## 🏗️ Architecture Phases

### Phase 1: Foundation & Infrastructure (Tuần 1-2)
**Focus**: Setup cơ bản, database, smart contracts foundation

### Phase 2: Core NFT Features (Tuần 3-4)  
**Focus**: NFT CRUD, minting, metadata management

### Phase 3: Marketplace System (Tuần 5-6)
**Focus**: Buy/sell operations, listing management

### Phase 4: Auction & Advanced Features (Tuần 7-8)
**Focus**: Auction system, offers, analytics

### Phase 5: Integration & Optimization (Tuần 9-10)
**Focus**: Frontend integration, performance, production deployment

---

## 📅 Detailed Weekly Plan

## 🚀 Tuần 1: Project Setup & Smart Contract Foundation

### Objectives
- Thiết lập development environment hoàn chỉnh
- Database schema implementation
- Smart contract skeleton development
- CI/CD pipeline setup

### Deliverables

#### Backend Setup
- [ ] **Project Structure** (Day 1)
  ```
  services/nft-service/
  ├── src/
  │   ├── config/          - Configuration files
  │   ├── controllers/     - API controllers
  │   ├── middleware/      - Auth, validation, error handling
  │   ├── routes/          - API routes
  │   ├── services/        - Business logic
  │   ├── utils/           - Helper functions
  │   └── types/           - TypeScript interfaces
  ├── prisma/
  │   ├── schema.prisma    - Database schema
  │   ├── migrations/      - Database migrations
  │   └── seed.ts          - Test data seeding
  ├── contracts/           - Smart contracts
  ├── tests/               - Test suites
  └── docs/                - API documentation
  ```

- [ ] **Environment Configuration** (Day 1)
  ```env
  # Database
  DATABASE_URL="postgresql://..."
  
  # Blockchain
  POLYGON_RPC_URL="https://polygon-rpc.com"
  MUMBAI_RPC_URL="https://rpc-mumbai.matic.today"
  DEPLOYER_PRIVATE_KEY="..."
  
  # IPFS
  PINATA_API_KEY="..."
  PINATA_SECRET_KEY="..."
  IPFS_GATEWAY="https://gateway.pinata.cloud"
  
  # Service Integration
  AUTH_SERVICE_URL="http://localhost:7001"
  USER_SERVICE_URL="http://localhost:7002"
  STORAGE_SERVICE_URL="http://localhost:7003"
  
  # Application
  PORT=7010
  NODE_ENV=development
  JWT_SECRET="..."
  ```

#### Database Implementation
- [ ] **NeonDB Database Creation** (Day 2)
  - Tạo database `nftdb` trên NeonDB
  - Setup connection pooling và optimization
  - Configure read replicas (if needed)

- [ ] **Prisma Schema Implementation** (Day 2-3)
  ```prisma
  // Core models
  model NFT {
    id              String    @id @default(cuid())
    tokenId         BigInt
    contractAddress String
    name            String
    description     String?
    image           String
    metadataUri     String
    // ... additional fields
  }
  
  model Collection {
    id          String @id @default(cuid())
    name        String
    symbol      String
    description String?
    // ... additional fields
  }
  
  // 15 models total (as per database design)
  ```

- [ ] **Database Migration & Seeding** (Day 3)
  ```bash
  npx prisma migrate dev --name init
  npx prisma db seed
  ```

#### Smart Contract Development
- [ ] **Hardhat Setup** (Day 2)
  ```javascript
  // hardhat.config.js
  module.exports = {
    solidity: "0.8.19",
    networks: {
      polygon: {
        url: process.env.POLYGON_RPC_URL,
        accounts: [process.env.DEPLOYER_PRIVATE_KEY]
      },
      mumbai: {
        url: process.env.MUMBAI_RPC_URL,
        accounts: [process.env.DEPLOYER_PRIVATE_KEY]
      }
    }
  };
  ```

- [ ] **NFTCollection.sol v1** (Day 3-4)
  - Basic ERC-721 implementation
  - Minting functionality
  - Metadata management
  - Access control (OpenZeppelin)

- [ ] **Contract Testing** (Day 4-5)
  ```javascript
  describe("NFTCollection", () => {
    it("should mint NFT correctly");
    it("should set metadata URI");
    it("should handle royalties");
  });
  ```

#### API Foundation
- [ ] **Express Server Setup** (Day 4)
  - Basic server configuration
  - Middleware setup (cors, helmet, compression)
  - Error handling middleware
  - Health check endpoint

- [ ] **Authentication Integration** (Day 5)
  - Auth service client integration
  - JWT validation middleware
  - Role-based access control

### Week 1 Success Criteria
- ✅ Database `nftdb` operational với full schema
- ✅ Smart contract compiles và deploys to Mumbai testnet  
- ✅ API server chạy trên port 7010
- ✅ Health check `/health` returns success
- ✅ Authentication middleware hoạt động với auth-service

---

## 🎨 Tuần 2: Core Infrastructure & Basic NFT Operations

### Objectives
- Complete smart contract deployment
- Implement basic NFT CRUD operations
- IPFS integration for metadata
- Basic API endpoints operational

### Deliverables

#### Smart Contract Completion
- [ ] **Deploy to Mumbai Testnet** (Day 6)
  ```bash
  npx hardhat run scripts/deploy.js --network mumbai
  # Record contract addresses
  ```

- [ ] **Contract Verification** (Day 6)
  ```bash
  npx hardhat verify --network mumbai CONTRACT_ADDRESS
  ```

- [ ] **Marketplace.sol v1** (Day 7-8)
  - Basic listing functionality
  - Fixed price sales
  - Platform fee structure
  - Integration với NFTCollection

- [ ] **Smart Contract Integration Layer** (Day 8)
  ```typescript
  // src/services/blockchain.service.ts
  export class BlockchainService {
    async mintNFT(tokenData: MintTokenData): Promise<string>;
    async createListing(listingData: ListingData): Promise<string>;
    async buyNFT(tokenId: string, price: string): Promise<string>;
  }
  ```

#### IPFS Integration
- [ ] **Pinata Service Setup** (Day 6)
  ```typescript
  // src/services/ipfs.service.ts
  export class IPFSService {
    async uploadMetadata(metadata: NFTMetadata): Promise<string>;
    async uploadImage(imageBuffer: Buffer): Promise<string>;
    async getMetadata(hash: string): Promise<NFTMetadata>;
  }
  ```

- [ ] **Metadata Standards** (Day 6)
  ```json
  {
    "name": "NFT Name",
    "description": "NFT Description", 
    "image": "ipfs://QmHash...",
    "attributes": [
      {
        "trait_type": "Background",
        "value": "Blue"
      }
    ],
    "external_url": "https://marketplace.com/nft/..."
  }
  ```

#### Core API Implementation
- [ ] **NFT Controller v1** (Day 7-8)
  ```typescript
  // GET /api/v1/nfts
  async getAllNFTs(req: Request, res: Response);
  
  // GET /api/v1/nfts/:id  
  async getNFTById(req: Request, res: Response);
  
  // POST /api/v1/nfts (mint)
  async createNFT(req: Request, res: Response);
  
  // PUT /api/v1/nfts/:id
  async updateNFT(req: Request, res: Response);
  ```

- [ ] **Collection Controller v1** (Day 9)
  ```typescript
  // Basic collection CRUD operations
  async getAllCollections(req: Request, res: Response);
  async getCollectionById(req: Request, res: Response);
  async createCollection(req: Request, res: Response);
  ```

- [ ] **Validation Middleware** (Day 9)
  ```typescript
  // src/middleware/validation.middleware.ts
  export const validateNFTCreation = (req: Request, res: Response, next: NextFunction);
  export const validateCollectionCreation = (req: Request, res: Response, next: NextFunction);
  ```

#### Testing & Documentation
- [ ] **API Testing Setup** (Day 10)
  ```javascript
  // tests/api/nft.test.js
  describe("NFT API", () => {
    describe("POST /api/v1/nfts", () => {
      it("should create NFT successfully");
      it("should validate required fields");
    });
  });
  ```

- [ ] **Swagger Documentation v1** (Day 10)
  - Basic API documentation
  - Request/response schemas
  - Authentication requirements

### Week 2 Success Criteria
- ✅ Smart contracts deployed and verified on Mumbai
- ✅ IPFS integration working (upload/retrieve metadata)
- ✅ Basic NFT CRUD APIs functional
- ✅ Database operations optimized with proper indexing
- ✅ API documentation available at `/api-docs`

---

## 🛒 Tuần 3: Marketplace Foundation

### Objectives
- Implement marketplace listing functionality
- Buy/sell operations
- Payment processing integration
- Storage service integration for NFT images

### Deliverables

#### Marketplace Core Features
- [ ] **Listing Management** (Day 11-12)
  ```typescript
  // src/controllers/marketplace.controller.ts
  async createListing(req: Request, res: Response);
  async updateListing(req: Request, res: Response);
  async cancelListing(req: Request, res: Response);
  async getAllListings(req: Request, res: Response);
  ```

- [ ] **Purchase System** (Day 12-13)
  ```typescript
  // Purchase flow implementation
  async buyNFT(req: Request, res: Response) {
    // 1. Validate listing
    // 2. Check payment
    // 3. Execute blockchain transaction
    // 4. Update database
    // 5. Distribute payments (seller, platform, royalties)
  }
  ```

- [ ] **Payment Processing** (Day 13)
  - Polygon MATIC integration
  - Transaction validation
  - Fee calculation (platform fees, royalties)
  - Payment distribution logic

#### Storage Integration
- [ ] **Storage Service Client** (Day 11)
  ```typescript
  // src/services/storage-service.client.ts
  export class StorageServiceClient {
    async uploadNFTImage(imageData: Buffer, nftId: string): Promise<string>;
    async generateThumbnail(imageUrl: string): Promise<string>;
    async deleteNFTAssets(nftId: string): Promise<void>;
  }
  ```

- [ ] **Image Processing Pipeline** (Day 12)
  - Original image storage
  - Thumbnail generation (150px, 300px, 600px)
  - Optimization for web delivery
  - CDN integration

#### Advanced NFT Features
- [ ] **NFT Attributes System** (Day 14)
  ```typescript
  // Attribute management
  interface NFTAttribute {
    traitType: string;
    value: string;
    displayType?: 'string' | 'number' | 'boost_percentage';
    rarity?: number;
  }
  ```

- [ ] **Rarity Calculation** (Day 14-15)
  ```typescript
  // src/services/rarity.service.ts
  export class RarityService {
    async calculateRarityScore(nftId: string): Promise<number>;
    async updateCollectionRarity(collectionId: string): Promise<void>;
  }
  ```

### Week 3 Success Criteria
- ✅ Marketplace listing system operational
- ✅ Buy/sell transactions working end-to-end
- ✅ Payment processing với proper fee distribution
- ✅ Image storage and thumbnail generation working
- ✅ NFT attribute system implemented

---

## 🎯 Tuần 4: Auction System & Advanced Features

### Objectives
- Implement English auction system
- Bidding mechanism with escrow
- Auto-extension and reserve prices
- Real-time auction updates

### Deliverables

#### Auction System Core
- [ ] **Auction Contract Deployment** (Day 16)
  ```solidity
  // contracts/Auction.sol
  contract Auction {
    function createAuction(
      address nftContract,
      uint256 tokenId,
      uint256 startingPrice,
      uint256 reservePrice,
      uint256 duration
    ) external returns (uint256 auctionId);
    
    function placeBid(uint256 auctionId) external payable;
    function endAuction(uint256 auctionId) external;
  }
  ```

- [ ] **Auction Controller** (Day 16-17)
  ```typescript
  // src/controllers/auction.controller.ts
  async createAuction(req: Request, res: Response);
  async placeBid(req: Request, res: Response);
  async getAuctionDetails(req: Request, res: Response);
  async endAuction(req: Request, res: Response);
  ```

- [ ] **Bidding System** (Day 17-18)
  - Bid validation (minimum increment)
  - Escrow management
  - Auto-bidding functionality
  - Bid refund system

#### Real-time Features
- [ ] **WebSocket Integration** (Day 18)
  ```typescript
  // src/services/websocket.service.ts
  export class WebSocketService {
    broadcastBidUpdate(auctionId: string, bidData: BidData): void;
    broadcastAuctionEnd(auctionId: string): void;
  }
  ```

- [ ] **Auction Scheduler** (Day 19)
  ```typescript
  // src/jobs/auction.scheduler.ts
  export class AuctionScheduler {
    scheduleAuctionEnd(auctionId: string, endTime: Date): void;
    handleAutoExtension(auctionId: string): void;
    processAuctionConclusion(auctionId: string): void;
  }
  ```

#### Advanced Marketplace Features
- [ ] **Offer System** (Day 19-20)
  ```typescript
  // src/controllers/offer.controller.ts
  async makeOffer(req: Request, res: Response);
  async acceptOffer(req: Request, res: Response);
  async rejectOffer(req: Request, res: Response);
  async counterOffer(req: Request, res: Response);
  ```

- [ ] **Favorites & Watchlist** (Day 20)
  - User favorites system
  - Auction watchlist
  - Price alert notifications

### Week 4 Success Criteria
- ✅ English auction system fully operational
- ✅ Real-time bidding với WebSocket updates
- ✅ Offer/counter-offer system working
- ✅ Auction scheduling và auto-extension
- ✅ Bid escrow and refund system tested

---

## 📊 Tuần 5: Analytics & User Portfolio

### Objectives
- Implement analytics system
- User portfolio management
- Price tracking and history
- Search and filtering system

### Deliverables

#### Analytics System
- [ ] **Analytics Data Collection** (Day 21)
  ```typescript
  // src/services/analytics.service.ts
  export class AnalyticsService {
    async trackNFTView(nftId: string, userId?: string): Promise<void>;
    async trackSale(saleData: SaleData): Promise<void>;
    async generateMarketStats(period: string): Promise<MarketStats>;
  }
  ```

- [ ] **Market Analytics API** (Day 21-22)
  ```typescript
  // Market overview, volume tracking, price trends
  async getMarketOverview(req: Request, res: Response);
  async getCollectionAnalytics(req: Request, res: Response);
  async getPriceHistory(req: Request, res: Response);
  ```

- [ ] **Daily Analytics Aggregation** (Day 22)
  ```typescript
  // src/jobs/analytics.job.ts
  export class AnalyticsJob {
    async aggregateDailyStats(): Promise<void>;
    async updateCollectionFloorPrices(): Promise<void>;
    async calculateTrendingCollections(): Promise<void>;
  }
  ```

#### Search & Discovery
- [ ] **Advanced Search System** (Day 23)
  ```typescript
  // src/services/search.service.ts
  export class SearchService {
    async searchNFTs(query: SearchQuery): Promise<SearchResults>;
    async getFilterOptions(): Promise<FilterOptions>;
    async getTrendingNFTs(category?: string): Promise<NFT[]>;
  }
  ```

- [ ] **Recommendation Engine** (Day 24)
  ```typescript
  // Basic recommendation system
  async getRecommendedNFTs(userId: string): Promise<NFT[]>;
  async getSimilarNFTs(nftId: string): Promise<NFT[]>;
  ```

#### User Portfolio
- [ ] **Portfolio Management** (Day 24-25)
  ```typescript
  // src/controllers/portfolio.controller.ts
  async getUserPortfolio(req: Request, res: Response);
  async getPortfolioValue(req: Request, res: Response);
  async getPortfolioPerformance(req: Request, res: Response);
  ```

- [ ] **Activity Tracking** (Day 25)
  ```typescript
  // User activity logging and retrieval
  async logUserActivity(activity: UserActivity): Promise<void>;
  async getUserActivities(userId: string): Promise<UserActivity[]>;
  ```

### Week 5 Success Criteria
- ✅ Analytics system collecting and presenting data
- ✅ Advanced search với multiple filters
- ✅ User portfolio management complete
- ✅ Activity tracking and history
- ✅ Basic recommendation system operational

---

## 🔐 Tuần 6: Security & Admin Features

### Objectives
- Implement security measures
- Admin panel functionality
- Content moderation system
- Performance optimization

### Deliverables

#### Security Implementation
- [ ] **Rate Limiting** (Day 26)
  ```typescript
  // src/middleware/rate-limit.middleware.ts
  export const createRateLimit = (windowMs: number, max: number) => {
    return rateLimit({
      windowMs,
      max,
      message: { error: 'Too many requests' }
    });
  };
  ```

- [ ] **Input Validation & Sanitization** (Day 26)
  ```typescript
  // Comprehensive input validation
  export const validateAndSanitize = {
    nftCreation: [
      body('name').isLength({ min: 1, max: 255 }).escape(),
      body('description').optional().isLength({ max: 2000 }).escape()
    ]
  };
  ```

- [ ] **RBAC Integration** (Day 27)
  ```typescript
  // Role-based access control integration
  export const requirePermission = (permission: string) => {
    return async (req: Request, res: Response, next: NextFunction) => {
      // Check user permissions via user-service
    };
  };
  ```

#### Admin Features
- [ ] **Admin Dashboard APIs** (Day 27-28)
  ```typescript
  // src/controllers/admin.controller.ts
  async getPlatformStats(req: Request, res: Response);
  async moderateContent(req: Request, res: Response);
  async manageUsers(req: Request, res: Response);
  async configureSystem(req: Request, res: Response);
  ```

- [ ] **Content Moderation** (Day 28)
  ```typescript
  // Content reporting and moderation system
  async reportContent(req: Request, res: Response);
  async reviewReport(req: Request, res: Response);
  async hideContent(req: Request, res: Response);
  ```

#### Performance Optimization
- [ ] **Database Query Optimization** (Day 29)
  ```sql
  -- Create optimized indexes
  CREATE INDEX idx_nfts_owner_status ON nfts(owner_id, status);
  CREATE INDEX idx_listings_status_price ON marketplace_listings(status, price);
  CREATE INDEX idx_auctions_end_time ON auctions(end_time) WHERE status = 'active';
  ```

- [ ] **Caching Implementation** (Day 29-30)
  ```typescript
  // src/services/cache.service.ts
  export class CacheService {
    async cacheNFTData(nftId: string, data: any, ttl: number): Promise<void>;
    async getCachedNFTData(nftId: string): Promise<any>;
    async invalidateCache(pattern: string): Promise<void>;
  }
  ```

### Week 6 Success Criteria
- ✅ Security measures implemented (rate limiting, validation)
- ✅ Admin panel APIs functional
- ✅ Content moderation system working
- ✅ Database performance optimized
- ✅ Caching system operational

---

## 🌐 Tuần 7: Frontend Integration Planning

### Objectives
- Plan frontend Web3 integration
- Design React components architecture
- Wallet connection implementation
- UI/UX component library

### Deliverables

#### Web3 Frontend Architecture
- [ ] **Component Architecture Design** (Day 31)
  ```tsx
  // Component structure planning
  components/nft/
  ├── NFTCard.tsx              - Individual NFT display
  ├── NFTGallery.tsx           - Grid view of NFTs
  ├── NFTDetails.tsx           - Detailed NFT view
  ├── MintForm.tsx             - NFT creation form
  └── TransferModal.tsx        - Transfer NFT modal
  
  components/marketplace/
  ├── MarketplaceGrid.tsx      - Marketplace overview
  ├── ListingCard.tsx          - Individual listing
  ├── BuyModal.tsx             - Purchase confirmation
  └── ListingForm.tsx          - Create listing form
  
  components/auction/
  ├── AuctionCard.tsx          - Auction display
  ├── BiddingInterface.tsx     - Bidding UI
  ├── AuctionTimer.tsx         - Countdown timer
  └── BidHistory.tsx           - Bid history display
  ```

- [ ] **Web3 Integration Layer** (Day 31-32)
  ```typescript
  // lib/web3/
  export class Web3Service {
    async connectWallet(): Promise<string>;
    async switchToPolygon(): Promise<void>;
    async mintNFT(contractAddress: string, tokenData: any): Promise<string>;
    async buyNFT(contractAddress: string, tokenId: string, price: string): Promise<string>;
  }
  ```

#### Wallet Integration
- [ ] **Multi-Wallet Support** (Day 32)
  ```typescript
  // Wallet connectors
  const walletConnectors = {
    metamask: new MetaMaskConnector(),
    walletconnect: new WalletConnectConnector(),
    coinbase: new CoinbaseWalletConnector()
  };
  ```

- [ ] **Transaction Management** (Day 33)
  ```typescript
  // Transaction state management
  interface TransactionState {
    status: 'idle' | 'pending' | 'success' | 'error';
    hash?: string;
    error?: string;
  }
  ```

#### UI Component Development
- [ ] **Design System Setup** (Day 33-34)
  ```tsx
  // components/ui/
  export const Button = ({ variant, size, children, ...props }) => {
    // Styled button component
  };
  
  export const Card = ({ children, className }) => {
    // Card container component
  };
  
  export const Modal = ({ isOpen, onClose, children }) => {
    // Modal component
  };
  ```

- [ ] **NFT Display Components** (Day 34-35)
  ```tsx
  // NFT display components
  export const NFTCard = ({ nft, showPrice, showOwner }) => {
    return (
      <Card>
        <img src={nft.image} alt={nft.name} />
        <h3>{nft.name}</h3>
        {showPrice && <p>{nft.price} MATIC</p>}
        {showOwner && <p>Owner: {nft.owner.username}</p>}
      </Card>
    );
  };
  ```

### Week 7 Success Criteria
- ✅ Frontend architecture designed và documented
- ✅ Web3 integration layer planned
- ✅ Wallet connection components ready
- ✅ Basic UI component library created
- ✅ Component specifications documented

---

## 🎨 Tuần 8: Frontend Development & Web3 Integration

### Objectives
- Implement core frontend components
- Complete Web3 wallet integration
- NFT minting and trading interfaces
- Real-time auction interface

### Deliverables

#### Core Frontend Implementation
- [ ] **Wallet Connection Flow** (Day 36)
  ```tsx
  // components/wallet/WalletConnector.tsx
  export const WalletConnector = () => {
    const [isConnecting, setIsConnecting] = useState(false);
    const [account, setAccount] = useState<string | null>(null);
    
    const connectWallet = async (walletType: WalletType) => {
      // Wallet connection logic
    };
    
    return (
      <div className="wallet-connector">
        {/* Wallet selection UI */}
      </div>
    );
  };
  ```

- [ ] **NFT Gallery Interface** (Day 36-37)
  ```tsx
  // pages/nfts/index.tsx
  export const NFTGallery = () => {
    const [nfts, setNfts] = useState<NFT[]>([]);
    const [filters, setFilters] = useState<FilterState>({});
    
    return (
      <div className="nft-gallery">
        <FilterSidebar />
        <NFTGrid nfts={nfts} />
        <Pagination />
      </div>
    );
  };
  ```

#### NFT Operations Interface
- [ ] **Minting Interface** (Day 37-38)
  ```tsx
  // components/nft/MintForm.tsx
  export const MintForm = () => {
    const [formData, setFormData] = useState<MintFormData>({});
    const [uploading, setUploading] = useState(false);
    
    const handleMint = async () => {
      // 1. Upload image to IPFS
      // 2. Create metadata
      // 3. Call smart contract
      // 4. Update UI
    };
    
    return (
      <form onSubmit={handleMint}>
        {/* Minting form UI */}
      </form>
    );
  };
  ```

- [ ] **Trading Interface** (Day 38-39)
  ```tsx
  // components/marketplace/BuyModal.tsx
  export const BuyModal = ({ nft, listing, onClose }) => {
    const [isProcessing, setIsProcessing] = useState(false);
    
    const handlePurchase = async () => {
      // Purchase transaction logic
    };
    
    return (
      <Modal isOpen onClose={onClose}>
        {/* Purchase confirmation UI */}
      </Modal>
    );
  };
  ```

#### Auction Interface
- [ ] **Real-time Auction UI** (Day 39-40)
  ```tsx
  // components/auction/AuctionInterface.tsx
  export const AuctionInterface = ({ auctionId }) => {
    const [auction, setAuction] = useState<Auction | null>(null);
    const [bidAmount, setBidAmount] = useState('');
    
    useEffect(() => {
      // WebSocket connection for real-time updates
      const ws = new WebSocket(`ws://localhost:7010/auctions/${auctionId}`);
      ws.onmessage = (event) => {
        const update = JSON.parse(event.data);
        setAuction(prev => ({ ...prev, ...update }));
      };
    }, [auctionId]);
    
    return (
      <div className="auction-interface">
        <AuctionTimer endTime={auction?.endTime} />
        <BidHistory bids={auction?.bids} />
        <BiddingForm onSubmit={handleBid} />
      </div>
    );
  };
  ```

### Week 8 Success Criteria
- ✅ Wallet connection working với MetaMask
- ✅ NFT gallery hiển thị properly
- ✅ Minting interface functional
- ✅ Buy/sell operations working via UI
- ✅ Real-time auction interface operational

---

## 🔄 Tuần 9: Integration Testing & Performance

### Objectives
- End-to-end testing của toàn bộ hệ thống
- Performance optimization
- Security testing
- Bug fixes và improvements

### Deliverables

#### Comprehensive Testing
- [ ] **Integration Test Suite** (Day 41-42)
  ```javascript
  // tests/integration/nft-flow.test.js
  describe('Complete NFT Flow', () => {
    it('should create, list, and sell NFT successfully', async () => {
      // 1. Create collection
      // 2. Mint NFT
      // 3. List on marketplace
      // 4. Purchase NFT
      // 5. Verify ownership transfer
    });
  });
  ```

- [ ] **Auction Integration Tests** (Day 42)
  ```javascript
  describe('Auction System', () => {
    it('should handle complete auction cycle', async () => {
      // 1. Create auction
      // 2. Place multiple bids
      // 3. Handle auto-extension
      // 4. End auction
      // 5. Transfer NFT to winner
    });
  });
  ```

#### Performance Optimization
- [ ] **API Response Time Optimization** (Day 43)
  ```typescript
  // Performance monitoring
  const performanceMonitor = (req: Request, res: Response, next: NextFunction) => {
    const start = Date.now();
    res.on('finish', () => {
      const duration = Date.now() - start;
      console.log(`${req.method} ${req.path} - ${duration}ms`);
    });
    next();
  };
  ```

- [ ] **Database Query Optimization** (Day 43-44)
  ```sql
  -- Query performance analysis
  EXPLAIN ANALYZE SELECT * FROM nfts 
  WHERE status = 'active' 
  AND current_price BETWEEN 1.0 AND 10.0
  ORDER BY created_at DESC;
  ```

- [ ] **Frontend Performance** (Day 44)
  ```tsx
  // Implement lazy loading, pagination, memoization
  const NFTGallery = React.memo(() => {
    const [nfts, setNfts] = useState<NFT[]>([]);
    
    // Implement virtual scrolling for large lists
    return (
      <VirtualizedList
        items={nfts}
        renderItem={({ item }) => <NFTCard nft={item} />}
      />
    );
  });
  ```

#### Security Testing
- [ ] **Smart Contract Security Audit** (Day 45)
  ```bash
  # Run security analysis tools
  npx slither contracts/
  npx mythril analyze contracts/NFTCollection.sol
  ```

- [ ] **API Security Testing** (Day 45)
  ```javascript
  // Test for common vulnerabilities
  describe('Security Tests', () => {
    it('should prevent SQL injection');
    it('should validate JWT tokens properly');
    it('should rate limit requests');
    it('should sanitize input data');
  });
  ```

### Week 9 Success Criteria
- ✅ Complete test suite với 90%+ coverage
- ✅ API response times < 200ms (95th percentile)
- ✅ Frontend performance optimized
- ✅ Security vulnerabilities addressed
- ✅ System handling 1000+ concurrent users

---

## 🚀 Tuần 10: Production Deployment & Documentation

### Objectives
- Production environment setup
- Deployment automation
- Documentation completion
- Performance monitoring
- Go-live preparation

### Deliverables

#### Production Deployment
- [ ] **Smart Contract Mainnet Deployment** (Day 46)
  ```bash
  # Deploy to Polygon Mainnet
  npx hardhat run scripts/deploy.js --network polygon
  npx hardhat verify --network polygon CONTRACT_ADDRESS
  ```

- [ ] **Environment Configuration** (Day 46-47)
  ```env
  # Production environment variables
  NODE_ENV=production
  DATABASE_URL="postgresql://prod_db_url"
  POLYGON_RPC_URL="https://polygon-mainnet.g.alchemy.com/v2/..."
  REDIS_URL="redis://prod_redis_url"
  ```

- [ ] **CI/CD Pipeline** (Day 47)
  ```yaml
  # .github/workflows/deploy.yml
  name: Deploy NFT Service
  on:
    push:
      branches: [main]
  jobs:
    deploy:
      runs-on: ubuntu-latest
      steps:
        - uses: actions/checkout@v2
        - name: Deploy to production
          run: |
            npm run build
            npm run deploy
  ```

#### Monitoring & Logging
- [ ] **Application Monitoring** (Day 48)
  ```typescript
  // src/monitoring/metrics.ts
  export const metrics = {
    nftMints: new Counter('nft_mints_total'),
    salesVolume: new Gauge('sales_volume_matic'),
    apiResponseTime: new Histogram('api_response_time_seconds')
  };
  ```

- [ ] **Error Tracking** (Day 48)
  ```typescript
  // Error monitoring với Sentry hoặc similar
  import * as Sentry from '@sentry/node';
  
  Sentry.init({
    dsn: process.env.SENTRY_DSN,
    environment: process.env.NODE_ENV
  });
  ```

#### Documentation Completion
- [ ] **API Documentation Finalization** (Day 49)
  - Complete Swagger/OpenAPI specs
  - Example requests và responses
  - Authentication guide
  - Rate limiting documentation

- [ ] **Developer Documentation** (Day 49)
  ```markdown
  # NFT Service Developer Guide
  
  ## Getting Started
  ## API Reference  
  ## Smart Contract Integration
  ## Deployment Guide
  ## Troubleshooting
  ```

- [ ] **User Documentation** (Day 50)
  ```markdown
  # NFT Marketplace User Guide
  
  ## Creating Your First NFT
  ## Buying and Selling
  ## Auction Participation
  ## Managing Your Portfolio
  ```

#### Final Testing & Launch
- [ ] **Load Testing** (Day 50)
  ```javascript
  // Load testing với Artillery hoặc k6
  import http from 'k6/http';
  
  export default function() {
    http.get('http://localhost:7010/api/v1/nfts');
  }
  
  export let options = {
    vus: 100, // 100 virtual users
    duration: '30s'
  };
  ```

### Week 10 Success Criteria
- ✅ Production deployment successful
- ✅ Smart contracts deployed to Polygon Mainnet
- ✅ Monitoring và logging operational
- ✅ Documentation complete và accessible
- ✅ Load testing passed (target: 1000 concurrent users)
- ✅ Service ready for public launch

---

## 📊 Success Metrics & KPIs

### Technical Metrics
- **API Performance**: 95th percentile response time < 200ms
- **Uptime**: 99.9% service availability
- **Transaction Success Rate**: 99.5% blockchain transactions successful
- **Database Performance**: Query response time < 50ms average

### Business Metrics
- **NFT Creation**: Support 1000+ NFTs minted daily
- **Transaction Volume**: Handle $10,000+ daily trading volume
- **User Growth**: Support 10,000+ registered users
- **Gas Efficiency**: Average minting cost < $0.50

### Quality Metrics
- **Test Coverage**: 90%+ code coverage
- **Security**: Zero critical vulnerabilities
- **Documentation**: 100% API endpoints documented
- **Performance**: Core user flows < 3 seconds end-to-end

## 🔧 Risk Mitigation

### Technical Risks
- **Smart Contract Bugs**: Comprehensive testing and audits
- **Blockchain Congestion**: Multiple RPC providers, retry logic
- **IPFS Reliability**: Backup storage solutions, multiple gateways
- **Database Performance**: Read replicas, query optimization

### Business Risks
- **Regulatory Changes**: Legal compliance monitoring
- **Market Volatility**: Flexible pricing models
- **Competition**: Focus on unique features and user experience
- **Security Breaches**: Multi-layer security approach

## 💰 Budget Estimation

### Development Costs (10 weeks)
- **Team Salaries**: $60,000 (4 developers × 10 weeks)
- **Infrastructure**: $2,000 (databases, hosting, services)
- **Third-party Services**: $1,000 (IPFS, monitoring, analytics)
- **Security Audits**: $5,000 (smart contract audit)
- **Contingency**: $6,800 (10% buffer)

**Total Estimated Budget**: $74,800

### Ongoing Monthly Costs
- **Infrastructure**: $500/month
- **Third-party Services**: $200/month
- **Monitoring & Analytics**: $100/month
- **Support & Maintenance**: $2,000/month

---

*Implementation plan này có thể được điều chỉnh based on team capacity và requirements changes during development.*