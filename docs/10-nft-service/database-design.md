# NFT Service Database Design

## 🏗️ Database Architecture Overview

**Database**: `nftdb` (NeonDB PostgreSQL)  
**Total Tables**: 15 bảng chính + 3 bảng junction  
**Relationships**: Complex many-to-many relationships với normalized design  
**Indexing Strategy**: Optimized cho search và analytics queries

## 📊 Entity Relationship Diagram

```mermaid
erDiagram
    users ||--o{ nfts : owns
    users ||--o{ collections : creates
    users ||--o{ marketplace_listings : lists
    users ||--o{ auctions : creates
    users ||--o{ bids : places
    users ||--o{ offers : makes
    users ||--o{ favorites : has
    users ||--o{ creator_earnings : earns
    
    collections ||--o{ nfts : contains
    collections ||--o{ royalties : has
    
    nfts ||--o{ marketplace_listings : listed_in
    nfts ||--o{ auctions : auctioned_in
    nfts ||--o{ offers : receives
    nfts ||--o{ nft_attributes : has
    nfts ||--o{ nft_activities : generates
    nfts ||--o{ favorites : favorited
    
    categories ||--o{ nfts : categorizes
    categories ||--o{ collections : categorizes
    
    marketplace_listings ||--o{ transactions : generates
    auctions ||--o{ bids : receives
    auctions ||--o{ transactions : generates
    
    staking_pools ||--o{ nft_staking : contains
    nfts ||--o{ nft_staking : staked_in
```

## 📋 Detailed Table Schemas

### 1. Core NFT Tables

#### 1.1 nfts
```sql
CREATE TABLE nfts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    token_id BIGINT NOT NULL,
    contract_address VARCHAR(42) NOT NULL,
    collection_id UUID REFERENCES collections(id),
    owner_id UUID NOT NULL,
    creator_id UUID NOT NULL,
    
    -- Metadata
    name VARCHAR(255) NOT NULL,
    description TEXT,
    
    -- Media Files (Support multiple formats)
    media_type VARCHAR(20) NOT NULL, -- image, video, audio, document, 3d_model
    image_url TEXT, -- Thumbnail/preview image (always present)
    media_url TEXT NOT NULL, -- Primary media file
    animation_url TEXT, -- For videos, animations, interactive content
    
    -- File Information
    file_size BIGINT, -- File size in bytes
    file_format VARCHAR(10), -- jpg, png, mp4, mp3, pdf, etc.
    duration INTEGER, -- For video/audio files (in seconds)
    dimensions VARCHAR(20), -- "1920x1080" for images/videos
    
    -- IPFS Storage
    metadata_uri TEXT NOT NULL, -- IPFS hash for metadata JSON
    metadata_hash VARCHAR(64), -- For integrity verification
    media_ipfs_hash VARCHAR(64), -- IPFS hash of media file
    
    -- Blockchain data
    blockchain VARCHAR(20) DEFAULT 'polygon',
    token_standard VARCHAR(10) DEFAULT 'ERC721',
    mint_transaction_hash VARCHAR(66),
    
    -- Status
    status VARCHAR(20) DEFAULT 'active',
    is_minted BOOLEAN DEFAULT false,
    is_burned BOOLEAN DEFAULT false,
    
    -- Pricing
    current_price DECIMAL(20, 8),
    currency VARCHAR(10) DEFAULT 'MATIC',
    last_sale_price DECIMAL(20, 8),
    
    -- Metrics
    view_count INTEGER DEFAULT 0,
    favorite_count INTEGER DEFAULT 0,
    
    -- Timestamps
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    minted_at TIMESTAMP,
    
    -- Indexes
    UNIQUE(contract_address, token_id),
    INDEX idx_nfts_owner (owner_id),
    INDEX idx_nfts_creator (creator_id),
    INDEX idx_nfts_collection (collection_id),
    INDEX idx_nfts_status (status),
    INDEX idx_nfts_price (current_price)
);
```

#### 1.2 collections
```sql
CREATE TABLE collections (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    creator_id UUID NOT NULL,
    
    -- Basic info
    name VARCHAR(255) NOT NULL,
    symbol VARCHAR(10) NOT NULL,
    description TEXT,
    
    -- Images
    image_url TEXT,
    banner_url TEXT,
    featured_image_url TEXT,
    
    -- Blockchain
    contract_address VARCHAR(42) UNIQUE,
    blockchain VARCHAR(20) DEFAULT 'polygon',
    
    -- Configuration
    max_supply INTEGER,
    total_supply INTEGER DEFAULT 0,
    floor_price DECIMAL(20, 8),
    
    -- Royalty settings
    royalty_percentage DECIMAL(5, 2) DEFAULT 0.00, -- 0-100%
    royalty_recipient VARCHAR(42),
    
    -- Status
    status VARCHAR(20) DEFAULT 'draft', -- draft, active, completed, archived
    is_verified BOOLEAN DEFAULT false,
    is_featured BOOLEAN DEFAULT false,
    
    -- SEO
    slug VARCHAR(255) UNIQUE,
    category_id UUID REFERENCES categories(id),
    
    -- Social
    website_url TEXT,
    twitter_url TEXT,
    discord_url TEXT,
    
    -- Metrics
    volume_traded DECIMAL(20, 8) DEFAULT 0,
    owners_count INTEGER DEFAULT 0,
    
    -- Timestamps
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    launched_at TIMESTAMP,
    
    -- Indexes
    INDEX idx_collections_creator (creator_id),
    INDEX idx_collections_status (status),
    INDEX idx_collections_category (category_id),
    INDEX idx_collections_verified (is_verified),
    INDEX idx_collections_floor_price (floor_price)
);
```

### 2. Marketplace Tables

#### 2.1 marketplace_listings
```sql
CREATE TABLE marketplace_listings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nft_id UUID NOT NULL REFERENCES nfts(id),
    seller_id UUID NOT NULL,
    
    -- Pricing
    price DECIMAL(20, 8) NOT NULL,
    currency VARCHAR(10) DEFAULT 'MATIC',
    
    -- Configuration
    listing_type VARCHAR(20) DEFAULT 'fixed_price', -- fixed_price, negotiable
    is_negotiable BOOLEAN DEFAULT false,
    
    -- Status
    status VARCHAR(20) DEFAULT 'active', -- active, sold, cancelled, expired
    
    -- Timing
    starts_at TIMESTAMP DEFAULT NOW(),
    expires_at TIMESTAMP,
    
    -- Transaction
    sale_transaction_hash VARCHAR(66),
    buyer_id UUID,
    sold_at TIMESTAMP,
    sold_price DECIMAL(20, 8),
    
    -- Timestamps
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    
    -- Indexes
    INDEX idx_listings_nft (nft_id),
    INDEX idx_listings_seller (seller_id),
    INDEX idx_listings_status (status),
    INDEX idx_listings_price (price),
    INDEX idx_listings_expires (expires_at)
);
```

#### 2.2 offers
```sql
CREATE TABLE offers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nft_id UUID NOT NULL REFERENCES nfts(id),
    offering_user_id UUID NOT NULL,
    
    -- Offer details
    price DECIMAL(20, 8) NOT NULL,
    currency VARCHAR(10) DEFAULT 'MATIC',
    
    -- Status
    status VARCHAR(20) DEFAULT 'pending', -- pending, accepted, rejected, expired, cancelled
    
    -- Timing
    expires_at TIMESTAMP NOT NULL,
    
    -- Response
    response_message TEXT,
    responded_at TIMESTAMP,
    
    -- Transaction
    transaction_hash VARCHAR(66),
    
    -- Timestamps
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    
    -- Indexes
    INDEX idx_offers_nft (nft_id),
    INDEX idx_offers_user (offering_user_id),
    INDEX idx_offers_status (status),
    INDEX idx_offers_expires (expires_at)
);
```

### 3. Auction Tables

#### 3.1 auctions
```sql
CREATE TABLE auctions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nft_id UUID NOT NULL REFERENCES nfts(id),
    auctioneer_id UUID NOT NULL,
    
    -- Auction type
    auction_type VARCHAR(20) DEFAULT 'english', -- english, dutch, sealed_bid
    
    -- Pricing
    starting_price DECIMAL(20, 8) NOT NULL,
    reserve_price DECIMAL(20, 8),
    current_bid DECIMAL(20, 8) DEFAULT 0,
    buyout_price DECIMAL(20, 8), -- Optional instant buy price
    
    -- Dutch auction specific
    ending_price DECIMAL(20, 8), -- For dutch auctions
    price_drop_interval INTEGER, -- Minutes between price drops
    
    -- Configuration
    bid_increment DECIMAL(20, 8) DEFAULT 0.01,
    min_bid_increment_percent DECIMAL(5, 2) DEFAULT 5.00,
    
    -- Status
    status VARCHAR(20) DEFAULT 'scheduled', -- scheduled, active, ended, cancelled
    
    -- Timing
    starts_at TIMESTAMP NOT NULL,
    ends_at TIMESTAMP NOT NULL,
    auto_extend_minutes INTEGER DEFAULT 10,
    
    -- Winner info
    winner_id UUID,
    winning_bid DECIMAL(20, 8),
    
    -- Transaction
    transaction_hash VARCHAR(66),
    
    -- Metrics
    total_bids INTEGER DEFAULT 0,
    unique_bidders INTEGER DEFAULT 0,
    
    -- Timestamps
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    
    -- Indexes
    INDEX idx_auctions_nft (nft_id),
    INDEX idx_auctions_auctioneer (auctioneer_id),
    INDEX idx_auctions_status (status),
    INDEX idx_auctions_timing (starts_at, ends_at),
    INDEX idx_auctions_current_bid (current_bid)
);
```

#### 3.2 bids
```sql
CREATE TABLE bids (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    auction_id UUID NOT NULL REFERENCES auctions(id),
    bidder_id UUID NOT NULL,
    
    -- Bid details
    amount DECIMAL(20, 8) NOT NULL,
    currency VARCHAR(10) DEFAULT 'MATIC',
    
    -- Auto bidding
    is_auto_bid BOOLEAN DEFAULT false,
    max_auto_bid_amount DECIMAL(20, 8),
    
    -- Status
    status VARCHAR(20) DEFAULT 'active', -- active, outbid, winning, refunded
    is_winning BOOLEAN DEFAULT false,
    
    -- Transaction
    transaction_hash VARCHAR(66),
    refund_transaction_hash VARCHAR(66),
    
    -- Timestamps
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    
    -- Indexes
    INDEX idx_bids_auction (auction_id),
    INDEX idx_bids_bidder (bidder_id),
    INDEX idx_bids_amount (amount),
    INDEX idx_bids_status (status),
    INDEX idx_bids_created (created_at)
);
```

### 4. Supporting Tables

#### 4.1 categories
```sql
CREATE TABLE categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL UNIQUE,
    slug VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    
    -- Hierarchy
    parent_id UUID REFERENCES categories(id),
    level INTEGER DEFAULT 0,
    sort_order INTEGER DEFAULT 0,
    
    -- Images
    icon_url TEXT,
    banner_url TEXT,
    
    -- Status
    is_active BOOLEAN DEFAULT true,
    is_featured BOOLEAN DEFAULT false,
    
    -- Metrics
    nft_count INTEGER DEFAULT 0,
    collection_count INTEGER DEFAULT 0,
    
    -- Timestamps
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    
    -- Indexes
    INDEX idx_categories_parent (parent_id),
    INDEX idx_categories_active (is_active),
    INDEX idx_categories_featured (is_featured)
);
```

#### 4.2 nft_attributes
```sql
CREATE TABLE nft_attributes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nft_id UUID NOT NULL REFERENCES nfts(id),
    
    -- Attribute details
    trait_type VARCHAR(100) NOT NULL,
    value VARCHAR(255) NOT NULL,
    display_type VARCHAR(50), -- string, number, boost_percentage, boost_number, date
    
    -- Rarity
    rarity_score DECIMAL(10, 4),
    occurrence_count INTEGER DEFAULT 0,
    occurrence_percentage DECIMAL(5, 2),
    
    -- Timestamps
    created_at TIMESTAMP DEFAULT NOW(),
    
    -- Indexes
    INDEX idx_attributes_nft (nft_id),
    INDEX idx_attributes_trait (trait_type),
    INDEX idx_attributes_value (value),
    INDEX idx_attributes_rarity (rarity_score)
);
```

#### 4.3 transactions
```sql
CREATE TABLE transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    
    -- Transaction details
    transaction_hash VARCHAR(66) NOT NULL UNIQUE,
    transaction_type VARCHAR(30) NOT NULL, -- mint, transfer, sale, auction_win, bid, offer_accept
    
    -- Participants
    from_address VARCHAR(42),
    to_address VARCHAR(42),
    
    -- NFT reference
    nft_id UUID REFERENCES nfts(id),
    collection_id UUID REFERENCES collections(id),
    
    -- Financial
    amount DECIMAL(20, 8),
    currency VARCHAR(10) DEFAULT 'MATIC',
    gas_used BIGINT,
    gas_price DECIMAL(20, 8),
    
    -- Platform fees
    platform_fee DECIMAL(20, 8) DEFAULT 0,
    royalty_fee DECIMAL(20, 8) DEFAULT 0,
    
    -- Blockchain
    block_number BIGINT,
    block_hash VARCHAR(66),
    blockchain VARCHAR(20) DEFAULT 'polygon',
    
    -- Status
    status VARCHAR(20) DEFAULT 'pending', -- pending, confirmed, failed
    confirmation_count INTEGER DEFAULT 0,
    
    -- References
    marketplace_listing_id UUID REFERENCES marketplace_listings(id),
    auction_id UUID REFERENCES auctions(id),
    offer_id UUID REFERENCES offers(id),
    
    -- Timestamps
    created_at TIMESTAMP DEFAULT NOW(),
    confirmed_at TIMESTAMP,
    
    -- Indexes
    INDEX idx_transactions_hash (transaction_hash),
    INDEX idx_transactions_nft (nft_id),
    INDEX idx_transactions_type (transaction_type),
    INDEX idx_transactions_status (status),
    INDEX idx_transactions_block (block_number)
);
```

### 5. Analytics & Tracking Tables

#### 5.1 marketplace_analytics
```sql
CREATE TABLE marketplace_analytics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    
    -- Time dimension
    date DATE NOT NULL,
    hour INTEGER, -- 0-23 for hourly data
    
    -- Aggregation level
    aggregation_type VARCHAR(20) NOT NULL, -- daily, hourly, collection, category
    reference_id UUID, -- collection_id or category_id
    
    -- Volume metrics
    sales_volume DECIMAL(20, 8) DEFAULT 0,
    sales_count INTEGER DEFAULT 0,
    unique_buyers INTEGER DEFAULT 0,
    unique_sellers INTEGER DEFAULT 0,
    
    -- Price metrics
    avg_sale_price DECIMAL(20, 8) DEFAULT 0,
    median_sale_price DECIMAL(20, 8) DEFAULT 0,
    min_sale_price DECIMAL(20, 8),
    max_sale_price DECIMAL(20, 8),
    
    -- NFT metrics
    nfts_listed INTEGER DEFAULT 0,
    nfts_sold INTEGER DEFAULT 0,
    active_listings INTEGER DEFAULT 0,
    
    -- Auction metrics
    auctions_created INTEGER DEFAULT 0,
    auctions_completed INTEGER DEFAULT 0,
    total_bids INTEGER DEFAULT 0,
    
    -- Platform metrics
    platform_fees_collected DECIMAL(20, 8) DEFAULT 0,
    royalties_paid DECIMAL(20, 8) DEFAULT 0,
    
    -- Timestamps
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    
    -- Indexes
    INDEX idx_analytics_date (date),
    INDEX idx_analytics_type (aggregation_type),
    INDEX idx_analytics_reference (reference_id),
    INDEX idx_analytics_volume (sales_volume)
);
```

#### 5.2 creator_earnings
```sql
CREATE TABLE creator_earnings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    creator_id UUID NOT NULL,
    
    -- Earning source
    earning_type VARCHAR(30) NOT NULL, -- primary_sale, royalty, auction_win
    transaction_id UUID REFERENCES transactions(id),
    nft_id UUID REFERENCES nfts(id),
    collection_id UUID REFERENCES collections(id),
    
    -- Amount details
    gross_amount DECIMAL(20, 8) NOT NULL,
    platform_fee DECIMAL(20, 8) DEFAULT 0,
    net_amount DECIMAL(20, 8) NOT NULL,
    currency VARCHAR(10) DEFAULT 'MATIC',
    
    -- Status
    status VARCHAR(20) DEFAULT 'pending', -- pending, paid, failed
    payout_transaction_hash VARCHAR(66),
    
    -- Timestamps
    earned_at TIMESTAMP DEFAULT NOW(),
    paid_at TIMESTAMP,
    
    -- Indexes
    INDEX idx_earnings_creator (creator_id),
    INDEX idx_earnings_type (earning_type),
    INDEX idx_earnings_status (status),
    INDEX idx_earnings_date (earned_at)
);
```

### 6. User Interaction Tables

#### 6.1 favorites
```sql
CREATE TABLE favorites (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    nft_id UUID NOT NULL REFERENCES nfts(id),
    
    -- Timestamps
    created_at TIMESTAMP DEFAULT NOW(),
    
    -- Constraints
    UNIQUE(user_id, nft_id),
    
    -- Indexes
    INDEX idx_favorites_user (user_id),
    INDEX idx_favorites_nft (nft_id)
);
```

#### 6.2 nft_activities
```sql
CREATE TABLE nft_activities (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nft_id UUID NOT NULL REFERENCES nfts(id),
    
    -- Activity details
    activity_type VARCHAR(30) NOT NULL, -- mint, transfer, list, sale, bid, offer, etc.
    description TEXT,
    
    -- Participants
    from_user_id UUID,
    to_user_id UUID,
    
    -- Transaction reference
    transaction_id UUID REFERENCES transactions(id),
    
    -- Financial data
    price DECIMAL(20, 8),
    currency VARCHAR(10),
    
    -- Timestamps
    created_at TIMESTAMP DEFAULT NOW(),
    
    -- Indexes
    INDEX idx_activities_nft (nft_id),
    INDEX idx_activities_type (activity_type),
    INDEX idx_activities_created (created_at)
);
```

### 7. Advanced Features Tables

#### 7.1 staking_pools
```sql
CREATE TABLE staking_pools (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    collection_id UUID REFERENCES collections(id),
    
    -- Pool details
    name VARCHAR(255) NOT NULL,
    description TEXT,
    
    -- Rewards
    reward_token_address VARCHAR(42),
    reward_rate DECIMAL(20, 8), -- Rewards per second
    total_rewards DECIMAL(20, 8),
    remaining_rewards DECIMAL(20, 8),
    
    -- Configuration
    min_stake_duration INTEGER, -- Seconds
    max_stake_duration INTEGER,
    penalty_rate DECIMAL(5, 2) DEFAULT 0, -- Early withdrawal penalty
    
    -- Status
    status VARCHAR(20) DEFAULT 'active', -- active, paused, ended
    
    -- Timing
    starts_at TIMESTAMP,
    ends_at TIMESTAMP,
    
    -- Metrics
    total_staked_nfts INTEGER DEFAULT 0,
    total_stakers INTEGER DEFAULT 0,
    
    -- Timestamps
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    
    -- Indexes
    INDEX idx_staking_collection (collection_id),
    INDEX idx_staking_status (status)
);
```

#### 7.2 nft_staking
```sql
CREATE TABLE nft_staking (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nft_id UUID NOT NULL REFERENCES nfts(id),
    staking_pool_id UUID NOT NULL REFERENCES staking_pools(id),
    staker_id UUID NOT NULL,
    
    -- Staking details
    staked_at TIMESTAMP DEFAULT NOW(),
    unstaked_at TIMESTAMP,
    
    -- Rewards
    rewards_earned DECIMAL(20, 8) DEFAULT 0,
    rewards_claimed DECIMAL(20, 8) DEFAULT 0,
    last_reward_update TIMESTAMP DEFAULT NOW(),
    
    -- Status
    is_active BOOLEAN DEFAULT true,
    
    -- Indexes
    INDEX idx_nft_staking_nft (nft_id),
    INDEX idx_nft_staking_pool (staking_pool_id),
    INDEX idx_nft_staking_staker (staker_id),
    INDEX idx_nft_staking_active (is_active)
);
```

### 8. Royalty Management

#### 8.1 royalties
```sql
CREATE TABLE royalties (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    collection_id UUID NOT NULL REFERENCES collections(id),
    
    -- Royalty details
    percentage DECIMAL(5, 2) NOT NULL, -- 0.00 to 100.00
    recipient_address VARCHAR(42) NOT NULL,
    
    -- Split configuration (for multiple recipients)
    split_percentage DECIMAL(5, 2) DEFAULT 100.00,
    parent_royalty_id UUID REFERENCES royalities(id),
    
    -- Status
    is_active BOOLEAN DEFAULT true,
    
    -- Timestamps
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    
    -- Indexes
    INDEX idx_royalties_collection (collection_id),
    INDEX idx_royalties_active (is_active)
);
```

## 🔍 Database Indexes Strategy

### Primary Indexes
- **Performance Critical**: nft_id, user_id, collection_id
- **Search Optimized**: price ranges, status filters, timestamps
- **Analytics Ready**: date ranges, aggregation keys

### Composite Indexes
```sql
-- Performance critical queries
CREATE INDEX idx_nfts_owner_status ON nfts(owner_id, status);
CREATE INDEX idx_listings_status_price ON marketplace_listings(status, price);
CREATE INDEX idx_auctions_status_timing ON auctions(status, starts_at, ends_at);
CREATE INDEX idx_bids_auction_amount ON bids(auction_id, amount DESC);

-- Analytics queries
CREATE INDEX idx_transactions_date_type ON transactions(DATE(created_at), transaction_type);
CREATE INDEX idx_analytics_date_type ON marketplace_analytics(date, aggregation_type);
```

## 📊 Database Size Estimates

| Table | Estimated Records | Storage (1 year) |
|-------|------------------|------------------|
| nfts | 100,000 | ~50 MB |
| collections | 1,000 | ~5 MB |
| marketplace_listings | 50,000 | ~25 MB |
| auctions | 10,000 | ~15 MB |
| bids | 100,000 | ~30 MB |
| transactions | 200,000 | ~80 MB |
| nft_activities | 500,000 | ~150 MB |
| marketplace_analytics | 50,000 | ~20 MB |

**Total Estimated Size**: ~375 MB for first year

## 🚀 Performance Optimization

### Query Optimization
- **Pagination**: Cursor-based pagination cho large datasets
- **Caching**: Redis cache cho popular NFTs và collections
- **Materialized Views**: Pre-computed analytics data
- **Read Replicas**: Separate read operations

### Connection Management
- **Connection Pooling**: PgBouncer cho connection efficiency
- **Query Timeout**: 30s timeout cho complex queries
- **Batch Operations**: Bulk inserts cho activities và analytics

---

*Database schema này được thiết kế để scale với millions of NFTs và thousands of concurrent users.*