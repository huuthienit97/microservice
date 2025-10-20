# NFT Service - NFT Marketplace & Digital Assets

## Tổng quan

**NFT Service** là dịch vụ quản lý NFT marketplace trong hệ thống microservice. Service cung cấp các tính năng minting, trading, auction, collection management và NFT analytics với blockchain integration.

### Thông tin cơ bản

- **Port**: 7010
- **Database**: `nftdb` (NeonDB PostgreSQL)
- **Status**: ✅ Production Ready
- **Blockchain**: Polygon (ERC721/ERC1155)
- **Version**: 1.0.0
- **Dependencies**:
  - Auth Service (Authentication)
  - User Service (User profiles)
  - Storage Service (NFT media)
  - Wallet Service (Payment processing)

## Tính năng chính

### 1. NFT Management

- **NFT Minting**: Create NFTs with metadata
- **NFT Transfer**: Transfer ownership
- **NFT Burning**: Burn (destroy) NFTs
- **Metadata Management**: IPFS storage
- **Media Support**: Images, videos, audio, 3D models
- **Token Standards**: ERC721, ERC1155
- **Blockchain**: Polygon network

### 2. Collection Management

- **Create Collections**: NFT collections/series
- **Collection Verification**: Verified badge
- **Royalty Settings**: Creator royalties
- **Collection Stats**: Floor price, volume
- **Collection Media**: Banner, logo
- **Max Supply**: Limited editions

### 3. Marketplace

- **Fixed Price Listings**: Direct sales
- **Auction System**: English & Dutch auctions
- **Offer System**: Make/accept offers
- **Bundle Sales**: Multiple NFTs
- **Price History**: Transaction history
- **Marketplace Fees**: Platform fees

### 4. Social Features

- **Like NFTs**: Like/favorite system
- **View Tracking**: View counts
- **Follow Artists**: Follow creators
- **Activity Feed**: User activities
- **Comments**: NFT discussions

### 5. Analytics & Insights

- **Collection Analytics**: Volume, sales, trends
- **NFT Analytics**: Price history, views
- **User Analytics**: Portfolio value
- **Market Trends**: Top collections, trending

## API Endpoints

### NFT Operations

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/api/nfts` | Mint NFT | ✅ |
| GET | `/api/nfts` | List NFTs | ❌ Public |
| GET | `/api/nfts/:id` | Get NFT details | ❌ Public |
| PUT | `/api/nfts/:id` | Update NFT | ✅ Owner |
| DELETE | `/api/nfts/:id` | Burn NFT | ✅ Owner |
| POST | `/api/nfts/:id/transfer` | Transfer NFT | ✅ Owner |
| GET | `/api/nfts/owned/:userId` | Get user NFTs | ❌ Public |
| GET | `/api/nfts/created/:userId` | Get created NFTs | ❌ Public |

### Collection Operations

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/api/collections` | Create collection | ✅ |
| GET | `/api/collections` | List collections | ❌ Public |
| GET | `/api/collections/:id` | Get collection | ❌ Public |
| PUT | `/api/collections/:id` | Update collection | ✅ Owner |
| DELETE | `/api/collections/:id` | Delete collection | ✅ Owner |
| GET | `/api/collections/:id/nfts` | Get collection NFTs | ❌ Public |
| POST | `/api/collections/:id/verify` | Request verification | ✅ Owner |

### Marketplace Listings

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/api/marketplace/list` | List NFT for sale | ✅ Owner |
| PUT | `/api/marketplace/:id` | Update listing | ✅ Owner |
| DELETE | `/api/marketplace/:id` | Cancel listing | ✅ Owner |
| POST | `/api/marketplace/:id/buy` | Buy NFT | ✅ |
| GET | `/api/marketplace` | Browse marketplace | ❌ Public |
| GET | `/api/marketplace/:id` | Get listing details | ❌ Public |

### Auction Operations

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/api/auctions` | Create auction | ✅ Owner |
| GET | `/api/auctions` | List auctions | ❌ Public |
| GET | `/api/auctions/:id` | Get auction details | ❌ Public |
| POST | `/api/auctions/:id/bid` | Place bid | ✅ |
| POST | `/api/auctions/:id/finalize` | Finalize auction | ✅ Owner |
| DELETE | `/api/auctions/:id` | Cancel auction | ✅ Owner |

### Offer Operations

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/api/offers` | Make offer | ✅ |
| GET | `/api/offers` | Get offers | ✅ |
| PUT | `/api/offers/:id/accept` | Accept offer | ✅ Owner |
| PUT | `/api/offers/:id/reject` | Reject offer | ✅ Owner |
| DELETE | `/api/offers/:id` | Cancel offer | ✅ Offerer |

### Social Features

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/api/nfts/:id/like` | Like NFT | ✅ |
| DELETE | `/api/nfts/:id/like` | Unlike NFT | ✅ |
| POST | `/api/nfts/:id/view` | Track view | ❌ Public |
| POST | `/api/users/:id/follow` | Follow user | ✅ |
| DELETE | `/api/users/:id/follow` | Unfollow user | ✅ |

### Analytics

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| GET | `/api/analytics/nft/:id` | NFT analytics | ❌ Public |
| GET | `/api/analytics/collection/:id` | Collection analytics | ❌ Public |
| GET | `/api/analytics/user/:id` | User analytics | ❌ Public |
| GET | `/api/analytics/trending` | Trending NFTs | ❌ Public |

### Categories

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| GET | `/api/categories` | List categories | ❌ Public |
| GET | `/api/categories/:id/nfts` | Get category NFTs | ❌ Public |

## Database Schema

NFT Service sử dụng **15 tables** trong database `nftdb`:

### 1. Collection

```prisma
model Collection {
  id                String    @id @default(cuid())
  name              String
  description       String?
  symbol            String
  contractAddress   String?   @unique
  creatorId         String
  ownerId           String
  imageUrl          String?
  bannerUrl         String?
  websiteUrl        String?
  maxSupply         Int?
  mintPrice         Decimal?  @db.Decimal(18, 8)
  royaltyPercentage Decimal   @default(0) @db.Decimal(5, 2)
  isPublic          Boolean   @default(true)
  isVerified        Boolean   @default(false)
  totalVolume       Decimal   @default(0) @db.Decimal(18, 8)
  floorPrice        Decimal?  @db.Decimal(18, 8)
  itemCount         Int       @default(0)
  ownerCount        Int       @default(0)
  createdAt         DateTime  @default(now())
  updatedAt         DateTime  @updatedAt
  
  nfts              Nft[]
  royalties         Royalty[]
}
```

### 2. Nft

```prisma
model Nft {
  id                  String               @id @default(cuid())
  tokenId             BigInt
  contractAddress     String
  collectionId        String?
  ownerId             String
  creatorId           String
  name                String
  description         String?
  mediaType           String
  imageUrl            String
  mediaUrl            String
  animationUrl        String?
  fileSize            BigInt?
  fileFormat          String?
  duration            Int?
  dimensions          String?
  metadataUri         String
  metadataHash        String?
  mediaIpfsHash       String?
  blockchain          String               @default("polygon")
  tokenStandard       String               @default("ERC721")
  mintTransactionHash String?
  blockNumber         BigInt?
  currentPrice        Decimal?             @db.Decimal(18, 8)
  lastSalePrice       Decimal?             @db.Decimal(18, 8)
  isForSale           Boolean              @default(false)
  isAuctionActive     Boolean              @default(false)
  isExplicit          Boolean              @default(false)
  isFlagged           Boolean              @default(false)
  moderationStatus    String               @default("pending")
  createdAt           DateTime             @default(now())
  updatedAt           DateTime             @updatedAt
  lastTransferAt      DateTime?
  
  auctions            Auction[]
  bids                Bid[]
  marketplaceListings MarketplaceListing[]
  attributes          NftAttribute[]
  likes               NftLike[]
  views               NftView[]
  collection          Collection?          @relation(fields: [collectionId], references: [id])
  offers              Offer[]
  royalties           Royalty[]
  transactions        Transaction[]
}
```

### 3. NftAttribute

```prisma
model NftAttribute {
  id          String  @id @default(cuid())
  nftId       String
  traitType   String
  value       String
  displayType String?
  maxValue    String?
  
  nft         Nft     @relation(fields: [nftId], references: [id])
}
```

### 4. MarketplaceListing

```prisma
model MarketplaceListing {
  id              String    @id @default(cuid())
  nftId           String
  sellerId        String
  price           Decimal   @db.Decimal(18, 8)
  currency        String    @default("MATIC")
  listingType     String
  status          String    @default("active")
  startTime       DateTime  @default(now())
  endTime         DateTime?
  soldTo          String?
  soldPrice       Decimal?  @db.Decimal(18, 8)
  soldAt          DateTime?
  transactionHash String?
  createdAt       DateTime  @default(now())
  updatedAt       DateTime  @updatedAt
  
  nft             Nft       @relation(fields: [nftId], references: [id])
  offers          Offer[]
}
```

### 5. Auction

```prisma
model Auction {
  id              String    @id @default(cuid())
  nftId           String
  sellerId        String
  auctionType     String    // "english", "dutch"
  startPrice      Decimal   @db.Decimal(18, 8)
  reservePrice    Decimal?  @db.Decimal(18, 8)
  currentPrice    Decimal   @db.Decimal(18, 8)
  startTime       DateTime
  endTime         DateTime
  duration        Int
  status          String    @default("active")
  isExtended      Boolean   @default(false)
  winnerId        String?
  winningBid      Decimal?  @db.Decimal(18, 8)
  finalizedAt     DateTime?
  transactionHash String?
  bidCount        Int       @default(0)
  createdAt       DateTime  @default(now())
  updatedAt       DateTime  @updatedAt
  
  nft             Nft       @relation(fields: [nftId], references: [id])
  bids            Bid[]
}
```

### 6. Bid

```prisma
model Bid {
  id        String    @id @default(cuid())
  auctionId String?
  nftId     String
  bidderId  String
  amount    Decimal   @db.Decimal(18, 8)
  currency  String    @default("MATIC")
  status    String    @default("active")
  isWinning Boolean   @default(false)
  createdAt DateTime  @default(now())
  expiresAt DateTime?
  
  auction   Auction?  @relation(fields: [auctionId], references: [id])
  nft       Nft       @relation(fields: [nftId], references: [id])
}
```

### 7. Offer

```prisma
model Offer {
  id          String              @id @default(cuid())
  nftId       String
  listingId   String?
  offererId   String
  amount      Decimal             @db.Decimal(18, 8)
  currency    String              @default("MATIC")
  status      String              @default("pending")
  expiresAt   DateTime
  createdAt   DateTime            @default(now())
  updatedAt   DateTime            @updatedAt
  respondedAt DateTime?
  
  listing     MarketplaceListing? @relation(fields: [listingId], references: [id])
  nft         Nft                 @relation(fields: [nftId], references: [id])
}
```

### 8. Transaction

```prisma
model Transaction {
  id              String   @id @default(cuid())
  nftId           String
  fromAddress     String
  toAddress       String
  fromUserId      String?
  toUserId        String?
  transactionType String
  amount          Decimal? @db.Decimal(18, 8)
  currency        String?  @default("MATIC")
  transactionHash String   @unique
  blockNumber     BigInt
  gasUsed         BigInt?
  gasPrice        Decimal? @db.Decimal(18, 8)
  marketplaceFee  Decimal? @db.Decimal(18, 8)
  royaltyFee      Decimal? @db.Decimal(18, 8)
  createdAt       DateTime @default(now())
  blockTimestamp  DateTime
  
  nft             Nft      @relation(fields: [nftId], references: [id])
}
```

### 9. Royalty

```prisma
model Royalty {
  id               String      @id @default(cuid())
  collectionId     String?
  nftId            String?
  recipientAddress String
  recipientUserId  String?
  percentage       Decimal     @db.Decimal(5, 2)
  isActive         Boolean     @default(true)
  createdAt        DateTime    @default(now())
  updatedAt        DateTime    @updatedAt
  
  collection       Collection? @relation(fields: [collectionId], references: [id])
  nft              Nft?        @relation(fields: [nftId], references: [id])
}
```

### 10. NftLike, NftView, Follow

```prisma
model NftLike {
  id        String   @id @default(cuid())
  nftId     String
  userId    String
  createdAt DateTime @default(now())
  
  nft       Nft      @relation(fields: [nftId], references: [id])
  @@unique([nftId, userId])
}

model NftView {
  id           String   @id @default(cuid())
  nftId        String
  userId       String?
  ipAddress    String?
  userAgent    String?
  referer      String?
  viewDuration Int?
  createdAt    DateTime @default(now())
  
  nft          Nft      @relation(fields: [nftId], references: [id])
}

model Follow {
  id          String   @id @default(cuid())
  followerId  String
  followingId String
  createdAt   DateTime @default(now())
  
  @@unique([followerId, followingId])
}
```

### 11. Category, Analytics, Activity, SystemConfig

Các tables hỗ trợ cho categorization, analytics và system configuration.

## NFT Minting Flow

### 1. Upload Media
```
POST /api/storage/upload (Storage Service)
→ Returns: { fileId, url, ipfsHash }
```

### 2. Create Metadata
```json
{
  "name": "Cool NFT #1",
  "description": "A unique digital asset",
  "image": "ipfs://...",
  "attributes": [
    { "trait_type": "Background", "value": "Blue" },
    { "trait_type": "Rarity", "value": "Rare" }
  ]
}
```

### 3. Upload Metadata to IPFS
```
→ Returns: { metadataUri: "ipfs://..." }
```

### 4. Mint on Blockchain
```
POST /api/nfts
{
  "collectionId": "col-123",
  "name": "Cool NFT #1",
  "mediaUrl": "ipfs://media",
  "metadataUri": "ipfs://metadata",
  "attributes": [...]
}
→ Create NFT record
→ Mint on Polygon
→ Returns: { nftId, tokenId, txHash }
```

## Marketplace Flow

### Fixed Price Listing

```
1. POST /api/marketplace/list
   { nftId, price: 100, currency: "MATIC" }
   
2. Buyer: POST /api/marketplace/:id/buy
   → Check wallet balance
   → Transfer MATIC
   → Transfer NFT
   → Distribute fees & royalties
   → Update ownership
```

### Auction Flow

```
1. POST /api/auctions
   { nftId, startPrice: 50, reservePrice: 100, duration: 86400 }
   
2. Bidders: POST /api/auctions/:id/bid
   { amount: 120 }
   → Validate bid amount
   → Lock funds
   → Update current price
   
3. Auction ends:
   → Highest bidder wins
   → Transfer NFT
   → Distribute payment
   → Refund other bidders
```

## Royalty Distribution

```typescript
// On every sale
totalAmount = salePrice;
marketplaceFee = totalAmount * 0.025; // 2.5%
royaltyFee = totalAmount * royaltyPercentage;
sellerAmount = totalAmount - marketplaceFee - royaltyFee;

// Distribution
→ Platform: marketplaceFee
→ Creator: royaltyFee
→ Seller: sellerAmount
```

## Blockchain Integration

### Smart Contracts

**ERC721 Contract** (Single NFTs):
```solidity
- mint(to, tokenId, tokenURI)
- transfer(from, to, tokenId)
- burn(tokenId)
- ownerOf(tokenId)
- tokenURI(tokenId)
```

**ERC1155 Contract** (Multiple editions):
```solidity
- mint(to, id, amount, data)
- burn(account, id, amount)
- balanceOf(account, id)
```

### Polygon Network

- **Network**: Polygon Mumbai (Testnet) / Polygon Mainnet
- **RPC**: https://polygon-rpc.com
- **Currency**: MATIC
- **Block Time**: ~2 seconds
- **Gas Fees**: Very low (~$0.01)

## Security Features

### 1. NFT Ownership
- **Blockchain Verification**: Verify on-chain ownership
- **Signature Validation**: Sign transactions
- **Access Control**: Only owners can list/transfer

### 2. Transaction Security
- **Escrow System**: Hold funds until completion
- **Reentrancy Protection**: Prevent attacks
- **Gas Estimation**: Calculate gas before tx

### 3. Content Moderation
- **Explicit Content**: Flag inappropriate
- **DMCA**: Copyright protection
- **Verification**: Verify authentic collections

## Configuration

### Environment Variables

```env
# Server
PORT=7010
NODE_ENV=development

# Database
DATABASE_URL=postgresql://user:pass@host/nftdb?sslmode=require

# Blockchain
POLYGON_RPC_URL=https://polygon-rpc.com
POLYGON_CHAIN_ID=137
NFT_CONTRACT_ADDRESS=0x...
PRIVATE_KEY=your-private-key

# IPFS
IPFS_API_URL=https://ipfs.infura.io:5001
IPFS_GATEWAY=https://gateway.pinata.cloud

# Services
AUTH_SERVICE_URL=http://localhost:7001
STORAGE_SERVICE_URL=http://localhost:7003
WALLET_SERVICE_URL=http://localhost:7015

# Marketplace
MARKETPLACE_FEE_PERCENTAGE=2.5
MIN_LISTING_PRICE=0.001
MAX_ROYALTY_PERCENTAGE=10
```

## Development

```bash
# Start service
npm run dev

# Deploy contracts
npm run deploy:contracts

# Verify contracts
npm run verify:contracts
```

## Error Handling

### Common Error Codes

| Code | HTTP Status | Description |
|------|-------------|-------------|
| `NFT_NOT_FOUND` | 404 | NFT không tồn tại |
| `NOT_NFT_OWNER` | 403 | Không phải owner |
| `ALREADY_LISTED` | 409 | NFT đã được list |
| `INSUFFICIENT_BALANCE` | 400 | Không đủ tiền |
| `BID_TOO_LOW` | 400 | Bid quá thấp |
| `AUCTION_ENDED` | 410 | Auction đã kết thúc |
| `INVALID_SIGNATURE` | 401 | Chữ ký không hợp lệ |

## Related Documentation

- [NFT Service Details](../10-nft-service/README.md)
- [Smart Contracts](../10-nft-service/smart-contracts.md)
- [Wallet Service Integration](./wallet-service.md)

