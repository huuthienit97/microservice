-- CreateTable
CREATE TABLE "collections" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "symbol" TEXT NOT NULL,
    "contractAddress" TEXT,
    "creatorId" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "imageUrl" TEXT,
    "bannerUrl" TEXT,
    "websiteUrl" TEXT,
    "maxSupply" INTEGER,
    "mintPrice" DECIMAL(18,8),
    "royaltyPercentage" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "isPublic" BOOLEAN NOT NULL DEFAULT true,
    "isVerified" BOOLEAN NOT NULL DEFAULT false,
    "totalVolume" DECIMAL(18,8) NOT NULL DEFAULT 0,
    "floorPrice" DECIMAL(18,8),
    "itemCount" INTEGER NOT NULL DEFAULT 0,
    "ownerCount" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "collections_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "nfts" (
    "id" TEXT NOT NULL,
    "tokenId" BIGINT NOT NULL,
    "contractAddress" TEXT NOT NULL,
    "collectionId" TEXT,
    "ownerId" TEXT NOT NULL,
    "creatorId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "mediaType" TEXT NOT NULL,
    "imageUrl" TEXT NOT NULL,
    "mediaUrl" TEXT NOT NULL,
    "animationUrl" TEXT,
    "fileSize" BIGINT,
    "fileFormat" TEXT,
    "duration" INTEGER,
    "dimensions" TEXT,
    "metadataUri" TEXT NOT NULL,
    "metadataHash" TEXT,
    "mediaIpfsHash" TEXT,
    "blockchain" TEXT NOT NULL DEFAULT 'polygon',
    "tokenStandard" TEXT NOT NULL DEFAULT 'ERC721',
    "mintTransactionHash" TEXT,
    "blockNumber" BIGINT,
    "currentPrice" DECIMAL(18,8),
    "lastSalePrice" DECIMAL(18,8),
    "isForSale" BOOLEAN NOT NULL DEFAULT false,
    "isAuctionActive" BOOLEAN NOT NULL DEFAULT false,
    "isExplicit" BOOLEAN NOT NULL DEFAULT false,
    "isFlagged" BOOLEAN NOT NULL DEFAULT false,
    "moderationStatus" TEXT NOT NULL DEFAULT 'pending',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "lastTransferAt" TIMESTAMP(3),

    CONSTRAINT "nfts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "nft_attributes" (
    "id" TEXT NOT NULL,
    "nftId" TEXT NOT NULL,
    "traitType" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "displayType" TEXT,
    "maxValue" TEXT,

    CONSTRAINT "nft_attributes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "marketplace_listings" (
    "id" TEXT NOT NULL,
    "nftId" TEXT NOT NULL,
    "sellerId" TEXT NOT NULL,
    "price" DECIMAL(18,8) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'MATIC',
    "listingType" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'active',
    "startTime" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endTime" TIMESTAMP(3),
    "soldTo" TEXT,
    "soldPrice" DECIMAL(18,8),
    "soldAt" TIMESTAMP(3),
    "transactionHash" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "marketplace_listings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "auctions" (
    "id" TEXT NOT NULL,
    "nftId" TEXT NOT NULL,
    "sellerId" TEXT NOT NULL,
    "auctionType" TEXT NOT NULL,
    "startPrice" DECIMAL(18,8) NOT NULL,
    "reservePrice" DECIMAL(18,8),
    "currentPrice" DECIMAL(18,8) NOT NULL,
    "startTime" TIMESTAMP(3) NOT NULL,
    "endTime" TIMESTAMP(3) NOT NULL,
    "duration" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'active',
    "isExtended" BOOLEAN NOT NULL DEFAULT false,
    "winnerId" TEXT,
    "winningBid" DECIMAL(18,8),
    "finalizedAt" TIMESTAMP(3),
    "transactionHash" TEXT,
    "bidCount" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "auctions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bids" (
    "id" TEXT NOT NULL,
    "auctionId" TEXT,
    "nftId" TEXT NOT NULL,
    "bidderId" TEXT NOT NULL,
    "amount" DECIMAL(18,8) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'MATIC',
    "status" TEXT NOT NULL DEFAULT 'active',
    "isWinning" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3),

    CONSTRAINT "bids_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "offers" (
    "id" TEXT NOT NULL,
    "nftId" TEXT NOT NULL,
    "listingId" TEXT,
    "offererId" TEXT NOT NULL,
    "amount" DECIMAL(18,8) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'MATIC',
    "status" TEXT NOT NULL DEFAULT 'pending',
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "respondedAt" TIMESTAMP(3),

    CONSTRAINT "offers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "transactions" (
    "id" TEXT NOT NULL,
    "nftId" TEXT NOT NULL,
    "fromAddress" TEXT NOT NULL,
    "toAddress" TEXT NOT NULL,
    "fromUserId" TEXT,
    "toUserId" TEXT,
    "transactionType" TEXT NOT NULL,
    "amount" DECIMAL(18,8),
    "currency" TEXT DEFAULT 'MATIC',
    "transactionHash" TEXT NOT NULL,
    "blockNumber" BIGINT NOT NULL,
    "gasUsed" BIGINT,
    "gasPrice" DECIMAL(18,8),
    "marketplaceFee" DECIMAL(18,8),
    "royaltyFee" DECIMAL(18,8),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "blockTimestamp" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "transactions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "royalties" (
    "id" TEXT NOT NULL,
    "collectionId" TEXT,
    "nftId" TEXT,
    "recipientAddress" TEXT NOT NULL,
    "recipientUserId" TEXT,
    "percentage" DECIMAL(5,2) NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "royalties_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "nft_likes" (
    "id" TEXT NOT NULL,
    "nftId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "nft_likes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "nft_views" (
    "id" TEXT NOT NULL,
    "nftId" TEXT NOT NULL,
    "userId" TEXT,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "referer" TEXT,
    "viewDuration" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "nft_views_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "follows" (
    "id" TEXT NOT NULL,
    "followerId" TEXT NOT NULL,
    "followingId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "follows_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "categories" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "imageUrl" TEXT,
    "parentId" TEXT,
    "nftCount" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "analytics" (
    "id" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "views" INTEGER NOT NULL DEFAULT 0,
    "likes" INTEGER NOT NULL DEFAULT 0,
    "shares" INTEGER NOT NULL DEFAULT 0,
    "totalSaleVolume" DECIMAL(18,8) NOT NULL DEFAULT 0,
    "averagePrice" DECIMAL(18,8),
    "saleCount" INTEGER NOT NULL DEFAULT 0,
    "date" DATE NOT NULL,
    "periodType" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "analytics_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "activities" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "activityType" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "activities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "system_config" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "dataType" TEXT NOT NULL DEFAULT 'string',
    "description" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "system_config_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "collections_contractAddress_key" ON "collections"("contractAddress");

-- CreateIndex
CREATE INDEX "collections_creatorId_idx" ON "collections"("creatorId");

-- CreateIndex
CREATE INDEX "collections_isPublic_isVerified_idx" ON "collections"("isPublic", "isVerified");

-- CreateIndex
CREATE INDEX "collections_createdAt_idx" ON "collections"("createdAt");

-- CreateIndex
CREATE INDEX "nfts_ownerId_idx" ON "nfts"("ownerId");

-- CreateIndex
CREATE INDEX "nfts_creatorId_idx" ON "nfts"("creatorId");

-- CreateIndex
CREATE INDEX "nfts_collectionId_idx" ON "nfts"("collectionId");

-- CreateIndex
CREATE INDEX "nfts_isForSale_idx" ON "nfts"("isForSale");

-- CreateIndex
CREATE INDEX "nfts_mediaType_idx" ON "nfts"("mediaType");

-- CreateIndex
CREATE INDEX "nfts_createdAt_idx" ON "nfts"("createdAt");

-- CreateIndex
CREATE INDEX "nfts_currentPrice_idx" ON "nfts"("currentPrice");

-- CreateIndex
CREATE UNIQUE INDEX "nfts_tokenId_contractAddress_key" ON "nfts"("tokenId", "contractAddress");

-- CreateIndex
CREATE INDEX "nft_attributes_nftId_idx" ON "nft_attributes"("nftId");

-- CreateIndex
CREATE INDEX "nft_attributes_traitType_idx" ON "nft_attributes"("traitType");

-- CreateIndex
CREATE INDEX "nft_attributes_value_idx" ON "nft_attributes"("value");

-- CreateIndex
CREATE INDEX "marketplace_listings_nftId_idx" ON "marketplace_listings"("nftId");

-- CreateIndex
CREATE INDEX "marketplace_listings_sellerId_idx" ON "marketplace_listings"("sellerId");

-- CreateIndex
CREATE INDEX "marketplace_listings_status_idx" ON "marketplace_listings"("status");

-- CreateIndex
CREATE INDEX "marketplace_listings_price_idx" ON "marketplace_listings"("price");

-- CreateIndex
CREATE INDEX "marketplace_listings_createdAt_idx" ON "marketplace_listings"("createdAt");

-- CreateIndex
CREATE INDEX "auctions_nftId_idx" ON "auctions"("nftId");

-- CreateIndex
CREATE INDEX "auctions_sellerId_idx" ON "auctions"("sellerId");

-- CreateIndex
CREATE INDEX "auctions_status_idx" ON "auctions"("status");

-- CreateIndex
CREATE INDEX "auctions_endTime_idx" ON "auctions"("endTime");

-- CreateIndex
CREATE INDEX "auctions_currentPrice_idx" ON "auctions"("currentPrice");

-- CreateIndex
CREATE INDEX "bids_auctionId_idx" ON "bids"("auctionId");

-- CreateIndex
CREATE INDEX "bids_nftId_idx" ON "bids"("nftId");

-- CreateIndex
CREATE INDEX "bids_bidderId_idx" ON "bids"("bidderId");

-- CreateIndex
CREATE INDEX "bids_amount_idx" ON "bids"("amount");

-- CreateIndex
CREATE INDEX "bids_createdAt_idx" ON "bids"("createdAt");

-- CreateIndex
CREATE INDEX "offers_nftId_idx" ON "offers"("nftId");

-- CreateIndex
CREATE INDEX "offers_listingId_idx" ON "offers"("listingId");

-- CreateIndex
CREATE INDEX "offers_offererId_idx" ON "offers"("offererId");

-- CreateIndex
CREATE INDEX "offers_status_idx" ON "offers"("status");

-- CreateIndex
CREATE INDEX "offers_amount_idx" ON "offers"("amount");

-- CreateIndex
CREATE INDEX "offers_expiresAt_idx" ON "offers"("expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "transactions_transactionHash_key" ON "transactions"("transactionHash");

-- CreateIndex
CREATE INDEX "transactions_nftId_idx" ON "transactions"("nftId");

-- CreateIndex
CREATE INDEX "transactions_fromAddress_idx" ON "transactions"("fromAddress");

-- CreateIndex
CREATE INDEX "transactions_toAddress_idx" ON "transactions"("toAddress");

-- CreateIndex
CREATE INDEX "transactions_transactionType_idx" ON "transactions"("transactionType");

-- CreateIndex
CREATE INDEX "transactions_blockTimestamp_idx" ON "transactions"("blockTimestamp");

-- CreateIndex
CREATE INDEX "transactions_amount_idx" ON "transactions"("amount");

-- CreateIndex
CREATE INDEX "royalties_collectionId_idx" ON "royalties"("collectionId");

-- CreateIndex
CREATE INDEX "royalties_nftId_idx" ON "royalties"("nftId");

-- CreateIndex
CREATE INDEX "royalties_recipientAddress_idx" ON "royalties"("recipientAddress");

-- CreateIndex
CREATE INDEX "nft_likes_nftId_idx" ON "nft_likes"("nftId");

-- CreateIndex
CREATE INDEX "nft_likes_userId_idx" ON "nft_likes"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "nft_likes_nftId_userId_key" ON "nft_likes"("nftId", "userId");

-- CreateIndex
CREATE INDEX "nft_views_nftId_idx" ON "nft_views"("nftId");

-- CreateIndex
CREATE INDEX "nft_views_userId_idx" ON "nft_views"("userId");

-- CreateIndex
CREATE INDEX "nft_views_createdAt_idx" ON "nft_views"("createdAt");

-- CreateIndex
CREATE INDEX "follows_followerId_idx" ON "follows"("followerId");

-- CreateIndex
CREATE INDEX "follows_followingId_idx" ON "follows"("followingId");

-- CreateIndex
CREATE UNIQUE INDEX "follows_followerId_followingId_key" ON "follows"("followerId", "followingId");

-- CreateIndex
CREATE UNIQUE INDEX "categories_name_key" ON "categories"("name");

-- CreateIndex
CREATE UNIQUE INDEX "categories_slug_key" ON "categories"("slug");

-- CreateIndex
CREATE INDEX "categories_parentId_idx" ON "categories"("parentId");

-- CreateIndex
CREATE INDEX "categories_slug_idx" ON "categories"("slug");

-- CreateIndex
CREATE INDEX "analytics_entityType_entityId_idx" ON "analytics"("entityType", "entityId");

-- CreateIndex
CREATE INDEX "analytics_date_idx" ON "analytics"("date");

-- CreateIndex
CREATE UNIQUE INDEX "analytics_entityType_entityId_date_periodType_key" ON "analytics"("entityType", "entityId", "date", "periodType");

-- CreateIndex
CREATE INDEX "activities_userId_idx" ON "activities"("userId");

-- CreateIndex
CREATE INDEX "activities_activityType_idx" ON "activities"("activityType");

-- CreateIndex
CREATE INDEX "activities_createdAt_idx" ON "activities"("createdAt");

-- CreateIndex
CREATE INDEX "activities_entityType_entityId_idx" ON "activities"("entityType", "entityId");

-- CreateIndex
CREATE UNIQUE INDEX "system_config_key_key" ON "system_config"("key");

-- AddForeignKey
ALTER TABLE "nfts" ADD CONSTRAINT "nfts_collectionId_fkey" FOREIGN KEY ("collectionId") REFERENCES "collections"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "nft_attributes" ADD CONSTRAINT "nft_attributes_nftId_fkey" FOREIGN KEY ("nftId") REFERENCES "nfts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "marketplace_listings" ADD CONSTRAINT "marketplace_listings_nftId_fkey" FOREIGN KEY ("nftId") REFERENCES "nfts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "auctions" ADD CONSTRAINT "auctions_nftId_fkey" FOREIGN KEY ("nftId") REFERENCES "nfts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bids" ADD CONSTRAINT "bids_auctionId_fkey" FOREIGN KEY ("auctionId") REFERENCES "auctions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bids" ADD CONSTRAINT "bids_nftId_fkey" FOREIGN KEY ("nftId") REFERENCES "nfts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "offers" ADD CONSTRAINT "offers_nftId_fkey" FOREIGN KEY ("nftId") REFERENCES "nfts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "offers" ADD CONSTRAINT "offers_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "marketplace_listings"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_nftId_fkey" FOREIGN KEY ("nftId") REFERENCES "nfts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "royalties" ADD CONSTRAINT "royalties_collectionId_fkey" FOREIGN KEY ("collectionId") REFERENCES "collections"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "royalties" ADD CONSTRAINT "royalties_nftId_fkey" FOREIGN KEY ("nftId") REFERENCES "nfts"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "nft_likes" ADD CONSTRAINT "nft_likes_nftId_fkey" FOREIGN KEY ("nftId") REFERENCES "nfts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "nft_views" ADD CONSTRAINT "nft_views_nftId_fkey" FOREIGN KEY ("nftId") REFERENCES "nfts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "categories" ADD CONSTRAINT "categories_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;
