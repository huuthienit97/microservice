/**
 * @swagger
 * tags:
 *   name: 📁 Collections
 *   description: NFT collection creation and management
 */

// Collection Routes - API endpoints for Collection operations
import { Router } from 'express';
import collectionController from '../controllers/collection.controller';
import { authenticate, optionalAuth, requireNFTCreator, requireOwnershipOrAdmin, requireSuperAdmin } from '../middleware/auth.middleware';
import { validate, paramSchemas, collectionSchemas, marketplaceSchemas, commonSchemas } from '../middleware/validation.middleware';
import Joi from 'joi';

const router = Router();

// ================================
// PUBLIC ROUTES (No authentication required)
// ================================

/**
 * @swagger
 * /api/v1/collections/search:
 *   get:
 *     summary: 🔍 Search Collections
 *     description: |
 *       Advanced collection search with comprehensive filtering options.
 *       Perfect for discovering new collections and browsing by category.
 *       
 *       **Search Features:**
 *       - Full-text search across collection names and descriptions
 *       - Filter by verification status, creator, and statistics
 *       - Sort by volume, floor price, item count, creation date
 *       - Pagination for browsing large collections
 *     tags: [📁 Collections]
 *     security: []
 *     parameters:
 *       - $ref: '#/components/parameters/Page'
 *       - $ref: '#/components/parameters/Limit'
 *       - name: q
 *         in: query
 *         description: Search query for collection names and descriptions
 *         schema:
 *           type: string
 *           example: "digital art collections"
 *       - name: isVerified
 *         in: query
 *         description: Filter by verification status
 *         schema:
 *           type: boolean
 *           example: true
 *       - name: creatorId
 *         in: query
 *         description: Filter by creator
 *         schema:
 *           type: string
 *           example: "user_456"
 *       - name: sortBy
 *         in: query
 *         description: Sort field
 *         schema:
 *           type: string
 *           enum: [volume, floorPrice, itemCount, created, trending]
 *           default: created
 *       - name: sortOrder
 *         in: query
 *         description: Sort direction
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *           default: desc
 *     responses:
 *       200:
 *         description: Collection search results retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: object
 *                       properties:
 *                         collections:
 *                           type: array
 *                           items:
 *                             $ref: '#/components/schemas/Collection'
 *                         pagination:
 *                           $ref: '#/components/schemas/PaginationMeta'
 *                         totalResults:
 *                           type: integer
 *                           example: 245
 *                         searchQuery:
 *                           type: string
 *                           example: "digital art collections"
 */
// Search collections (with optional auth for personalized results)
router.get(
  '/search',
  optionalAuth,
  validate({ query: marketplaceSchemas.searchNFTs.query }),
  collectionController.searchCollections
);

/**
 * @swagger
 * /api/v1/collections/trending:
 *   get:
 *     summary: 🔥 Get Trending Collections
 *     description: |
 *       Get currently trending collections based on trading activity, volume, and engagement.
 *       
 *       **Trending Algorithm considers:**
 *       - Recent trading volume and price movements
 *       - Collection activity and new listings
 *       - Social engagement metrics
 *       - Floor price changes and sales velocity
 *     tags: [📁 Collections]
 *     security: []
 *     parameters:
 *       - $ref: '#/components/parameters/Page'
 *       - $ref: '#/components/parameters/Limit'
 *       - name: timeframe
 *         in: query
 *         description: Time period for trending calculation
 *         schema:
 *           type: string
 *           enum: [24h, 7d, 30d]
 *           default: 24h
 *           example: "24h"
 *     responses:
 *       200:
 *         description: Trending collections retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: object
 *                       properties:
 *                         collections:
 *                           type: array
 *                           items:
 *                             allOf:
 *                               - $ref: '#/components/schemas/Collection'
 *                               - type: object
 *                                 properties:
 *                                   trendingScore:
 *                                     type: number
 *                                     example: 92.5
 *                                   volumeChange:
 *                                     type: string
 *                                     example: "+245%"
 *                                   floorPriceChange:
 *                                     type: string
 *                                     example: "+15%"
 *                         pagination:
 *                           $ref: '#/components/schemas/PaginationMeta'
 *                         timeframe:
 *                           type: string
 *                           example: "24h"
 */
// Get trending collections
router.get(
  '/trending',
  optionalAuth,
  validate({ query: marketplaceSchemas.searchNFTs.query }),
  collectionController.getTrendingCollections
);

/**
 * @swagger
 * /api/v1/collections/recent:
 *   get:
 *     summary: ⏰ Get Recent Collections
 *     description: |
 *       Get the most recently created collections, sorted by creation date.
 *       Perfect for discovering new collections and fresh drops.
 *     tags: [📁 Collections]
 *     security: []
 *     parameters:
 *       - $ref: '#/components/parameters/Page'
 *       - $ref: '#/components/parameters/Limit'
 *       - name: mediaType
 *         in: query
 *         description: Filter by primary media type in collection
 *         schema:
 *           type: string
 *           enum: [image, video, audio, document, 3d_model]
 *     responses:
 *       200:
 *         description: Recent collections retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: object
 *                       properties:
 *                         collections:
 *                           type: array
 *                           items:
 *                             $ref: '#/components/schemas/Collection'
 *                         pagination:
 *                           $ref: '#/components/schemas/PaginationMeta'
 */
// Get recent collections
router.get(
  '/recent',
  optionalAuth,
  validate({ query: marketplaceSchemas.searchNFTs.query }),
  collectionController.getRecentCollections
);

/**
 * @swagger
 * /api/v1/collections/verified:
 *   get:
 *     summary: ✅ Get Verified Collections
 *     description: |
 *       Get all verified collections. Verified collections have been approved by admins
 *       and are considered authentic and high-quality.
 *     tags: [📁 Collections]
 *     security: []
 *     parameters:
 *       - $ref: '#/components/parameters/Page'
 *       - $ref: '#/components/parameters/Limit'
 *       - name: sortBy
 *         in: query
 *         description: Sort field for verified collections
 *         schema:
 *           type: string
 *           enum: [volume, floorPrice, itemCount, created]
 *           default: volume
 *     responses:
 *       200:
 *         description: Verified collections retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: object
 *                       properties:
 *                         collections:
 *                           type: array
 *                           items:
 *                             allOf:
 *                               - $ref: '#/components/schemas/Collection'
 *                               - type: object
 *                                 properties:
 *                                   verifiedAt:
 *                                     type: string
 *                                     format: date-time
 *                                   verificationBadge:
 *                                     type: string
 *                                     example: "⭐ Verified"
 *                         pagination:
 *                           $ref: '#/components/schemas/PaginationMeta'
 */
// Get verified collections
router.get(
  '/verified',
  optionalAuth,
  validate({ query: marketplaceSchemas.searchNFTs.query }),
  collectionController.getVerifiedCollections
);

/**
 * @swagger
 * /api/v1/collections/{id}:
 *   get:
 *     summary: 📁 Get Collection Details
 *     description: |
 *       Get comprehensive details about a specific collection including:
 *       - Collection metadata and branding
 *       - Creator information and verification status
 *       - Statistics (total NFTs, floor price, volume)
 *       - Sample NFTs for preview
 *     tags: [📁 Collections]
 *     security: []
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         description: Collection unique identifier
 *         schema:
 *           type: string
 *           example: "collection_123456"
 *     responses:
 *       200:
 *         description: Collection details retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: object
 *                       properties:
 *                         collection:
 *                           allOf:
 *                             - $ref: '#/components/schemas/Collection'
 *                             - type: object
 *                               properties:
 *                                 sampleNFTs:
 *                                   type: array
 *                                   items:
 *                                     $ref: '#/components/schemas/NFT'
 *                                   maxItems: 8
 *                                 isFollowedByUser:
 *                                   type: boolean
 *                                   example: false
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
// Get single collection (with detailed info and NFT previews)
router.get(
  '/:id',
  optionalAuth,
  validate({ params: paramSchemas.id }),
  collectionController.getCollection
);

/**
 * @swagger
 * /api/v1/collections/{id}/details:
 *   get:
 *     summary: 📋 Get Collection with Detailed NFTs
 *     description: |
 *       Get comprehensive collection details including all NFTs and detailed statistics.
 *       Perfect for collection pages that need to display all items and detailed metrics.
 *       
 *       **Extended Information:**
 *       - Complete collection metadata and branding
 *       - All NFTs in the collection with full details
 *       - Advanced statistics and performance metrics
 *       - Creator information and verification status
 *       - Trading history and price analytics
 *       - Community engagement metrics
 *       
 *       **Features:**
 *       - Paginated NFT listings within collection
 *       - Sort NFTs by price, rarity, creation date
 *       - Filter NFTs by listing status and attributes
 *       - Real-time pricing and availability data
 *       - Social metrics (likes, views, shares)
 *     tags: [📁 Collections]
 *     security: []
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         description: Collection unique identifier
 *         schema:
 *           type: string
 *           example: "collection_123456"
 *       - $ref: '#/components/parameters/Page'
 *       - $ref: '#/components/parameters/Limit'
 *       - name: sortNFTsBy
 *         in: query
 *         description: Sort NFTs within collection
 *         schema:
 *           type: string
 *           enum: [price, rarity, created, name, tokenId]
 *           default: created
 *       - name: filterByStatus
 *         in: query
 *         description: Filter NFTs by listing status
 *         schema:
 *           type: string
 *           enum: [all, listed, unlisted, auction]
 *           default: all
 *     responses:
 *       200:
 *         description: Collection details with NFTs retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: object
 *                       properties:
 *                         collection:
 *                           allOf:
 *                             - $ref: '#/components/schemas/Collection'
 *                             - type: object
 *                               properties:
 *                                 detailedStats:
 *                                   type: object
 *                                   properties:
 *                                     totalVolume:
 *                                       type: string
 *                                       example: "45,892.7"
 *                                     avgSalePrice:
 *                                       type: string
 *                                       example: "2.42"
 *                                     totalHolders:
 *                                       type: integer
 *                                       example: 2847
 *                                     uniqueOwners:
 *                                       type: integer
 *                                       example: 2654
 *                         nfts:
 *                           type: array
 *                           items:
 *                             allOf:
 *                               - $ref: '#/components/schemas/NFT'
 *                               - type: object
 *                                 properties:
 *                                   listingStatus:
 *                                     type: string
 *                                     enum: [not_listed, listed, auction]
 *                                     example: "listed"
 *                                   currentPrice:
 *                                     type: string
 *                                     example: "0.45"
 *                                   lastSoldPrice:
 *                                     type: string
 *                                     example: "0.38"
 *                                   rarity:
 *                                     type: object
 *                                     properties:
 *                                       rank:
 *                                         type: integer
 *                                         example: 42
 *                                       score:
 *                                         type: number
 *                                         example: 0.89
 *                         pagination:
 *                           $ref: '#/components/schemas/PaginationMeta'
 *                         filters:
 *                           type: object
 *                           properties:
 *                             totalNFTs:
 *                               type: integer
 *                               example: 4847
 *                             listedNFTs:
 *                               type: integer
 *                               example: 234
 *                             auctionNFTs:
 *                               type: integer
 *                               example: 12
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
// Get collection with detailed NFTs and stats
router.get(
  '/:id/details',
  optionalAuth,
  validate({ params: paramSchemas.id }),
  collectionController.getCollectionWithNFTs
);

/**
 * @swagger
 * /api/v1/collections/{id}/stats:
 *   get:
 *     summary: 📊 Get Collection Statistics
 *     description: |
 *       Get comprehensive collection statistics and performance metrics.
 *       Perfect for understanding collection health and market performance.
 *       
 *       **Statistics Include:**
 *       - Total supply, holders, and unique owners
 *       - Floor price, ceiling price, and volume data
 *       - Trading activity and velocity metrics
 *       - Social engagement (likes, shares, comments)
 *       - Creator earnings and royalty distribution
 *       - Market cap and liquidity indicators
 *       
 *       **Performance Metrics:**
 *       - Sales volume (24h, 7d, 30d, all-time)
 *       - Price trends and volatility analysis
 *       - Holder retention and churn rates
 *       - Market sentiment and demand indicators
 *     tags: [📁 Collections]
 *     security: []
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         description: Collection unique identifier
 *         schema:
 *           type: string
 *           example: "collection_123456"
 *     responses:
 *       200:
 *         description: Collection statistics retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: object
 *                       properties:
 *                         collection:
 *                           type: object
 *                           properties:
 *                             id:
 *                               type: string
 *                             name:
 *                               type: string
 *                               example: "Digital Landscapes"
 *                             verified:
 *                               type: boolean
 *                               example: true
 *                         supply:
 *                           type: object
 *                           properties:
 *                             total:
 *                               type: integer
 *                               example: 5000
 *                             minted:
 *                               type: integer
 *                               example: 4847
 *                             available:
 *                               type: integer
 *                               example: 153
 *                             burned:
 *                               type: integer
 *                               example: 12
 *                         holders:
 *                           type: object
 *                           properties:
 *                             total:
 *                               type: integer
 *                               example: 2847
 *                             uniqueOwners:
 *                               type: integer
 *                               example: 2654
 *                             topHolderPercentage:
 *                               type: string
 *                               example: "8.4%"
 *                         pricing:
 *                           type: object
 *                           properties:
 *                             floorPrice:
 *                               type: string
 *                               example: "0.45"
 *                             ceilingPrice:
 *                               type: string
 *                               example: "12.8"
 *                             avgPrice:
 *                               type: string
 *                               example: "2.34"
 *                             marketCap:
 *                               type: string
 *                               example: "11,347.2"
 *                         volume:
 *                           type: object
 *                           properties:
 *                             allTime:
 *                               type: string
 *                               example: "45,892.7"
 *                             thirtyDay:
 *                               type: string
 *                               example: "8,934.2"
 *                             sevenDay:
 *                               type: string
 *                               example: "2,847.1"
 *                             twentyFourHour:
 *                               type: string
 *                               example: "423.8"
 *                         trading:
 *                           type: object
 *                           properties:
 *                             totalSales:
 *                               type: integer
 *                               example: 18943
 *                             avgSalePrice:
 *                               type: string
 *                               example: "2.42"
 *                             velocity:
 *                               type: string
 *                               example: "12.3 sales/day"
 *                             liquidityScore:
 *                               type: number
 *                               example: 8.7
 *                         social:
 *                           type: object
 *                           properties:
 *                             totalLikes:
 *                               type: integer
 *                               example: 12847
 *                             followers:
 *                               type: integer
 *                               example: 5643
 *                             watchlist:
 *                               type: integer
 *                               example: 2384
 *                             engagement:
 *                               type: string
 *                               example: "high"
 *                         creator:
 *                           type: object
 *                           properties:
 *                             earnings:
 *                               type: string
 *                               example: "3,284.7"
 *                             royaltyRate:
 *                               type: string
 *                               example: "7.5%"
 *                             totalRoyalties:
 *                               type: string
 *                               example: "3,441.9"
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
// Get collection statistics
router.get(
  '/:id/stats',
  optionalAuth,
  validate({ params: paramSchemas.id }),
  collectionController.getCollectionStats
);

/**
 * @swagger
 * /api/v1/collections/{id}/activity:
 *   get:
 *     summary: 🔄 Get Collection Activity Feed
 *     description: |
 *       Get real-time activity feed for a collection showing all recent events.
 *       Perfect for tracking collection dynamics and community engagement.
 *       
 *       **Activity Types:**
 *       - 🎨 **Mints**: New NFTs created in the collection
 *       - 💰 **Sales**: NFT purchases and transfers
 *       - 📝 **Listings**: NFTs listed for sale
 *       - 🔥 **Burns**: NFTs permanently removed
 *       - 💼 **Offers**: Offers made on collection NFTs
 *       - ⚡ **Auctions**: Auction starts, bids, completions
 *       - 👥 **Social**: Likes, follows, comments
 *       
 *       **Features:**
 *       - Real-time activity stream
 *       - Filter by activity type and timeframe
 *       - User engagement tracking
 *       - Transaction verification links
 *       - Social activity integration
 *     tags: [📁 Collections]
 *     security: []
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         description: Collection unique identifier
 *         schema:
 *           type: string
 *           example: "collection_123456"
 *       - $ref: '#/components/parameters/Page'
 *       - $ref: '#/components/parameters/Limit'
 *       - name: activityType
 *         in: query
 *         description: Filter by activity type
 *         schema:
 *           type: string
 *           enum: [all, mint, sale, listing, offer, auction, burn, social]
 *           default: all
 *           example: sale
 *       - name: timeframe
 *         in: query
 *         description: Activity timeframe
 *         schema:
 *           type: string
 *           enum: [1h, 6h, 24h, 7d, 30d, all]
 *           default: 24h
 *           example: 24h
 *     responses:
 *       200:
 *         description: Collection activity retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: object
 *                       properties:
 *                         activities:
 *                           type: array
 *                           items:
 *                             type: object
 *                             properties:
 *                               id:
 *                                 type: string
 *                               type:
 *                                 type: string
 *                                 enum: [mint, sale, listing, offer, auction_start, auction_bid, auction_end, burn, like, follow]
 *                                 example: "sale"
 *                               timestamp:
 *                                 type: string
 *                                 format: date-time
 *                               nft:
 *                                 type: object
 *                                 properties:
 *                                   id:
 *                                     type: string
 *                                   name:
 *                                     type: string
 *                                     example: "Digital Landscape #42"
 *                                   imageUrl:
 *                                     type: string
 *                                   tokenId:
 *                                     type: string
 *                                     example: "42"
 *                               user:
 *                                 type: object
 *                                 properties:
 *                                   id:
 *                                     type: string
 *                                   username:
 *                                     type: string
 *                                     example: "CryptoCollector"
 *                                   avatar:
 *                                     type: string
 *                                   verified:
 *                                     type: boolean
 *                                     example: true
 *                               transaction:
 *                                 type: object
 *                                 properties:
 *                                   amount:
 *                                     type: string
 *                                     example: "2.5"
 *                                   currency:
 *                                     type: string
 *                                     example: "MATIC"
 *                                   transactionHash:
 *                                     type: string
 *                                     example: "0xabcdef123456..."
 *                                   gasUsed:
 *                                     type: string
 *                                     example: "0.023"
 *                               description:
 *                                 type: string
 *                                 example: "CryptoCollector purchased Digital Landscape #42 for 2.5 MATIC"
 *                               icon:
 *                                 type: string
 *                                 example: "💰"
 *                         pagination:
 *                           $ref: '#/components/schemas/PaginationMeta'
 *                         summary:
 *                           type: object
 *                           properties:
 *                             totalActivities:
 *                               type: integer
 *                               example: 2847
 *                             timeframe:
 *                               type: string
 *                               example: "24h"
 *                             mostActiveHour:
 *                               type: string
 *                               example: "14:00-15:00 UTC"
 *                             activityBreakdown:
 *                               type: object
 *                               properties:
 *                                 sales:
 *                                   type: integer
 *                                   example: 23
 *                                 listings:
 *                                   type: integer
 *                                   example: 45
 *                                 offers:
 *                                   type: integer
 *                                   example: 67
 *                                 social:
 *                                   type: integer
 *                                   example: 128
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
// Get collection activity
router.get(
  '/:id/activity',
  optionalAuth,
  validate({ 
    params: paramSchemas.id,
    query: marketplaceSchemas.searchNFTs.query 
  }),
  collectionController.getCollectionActivity
);

/**
 * @swagger
 * /api/v1/collections/{id}/analytics:
 *   get:
 *     summary: 📈 Get Collection Analytics
 *     description: |
 *       Get advanced analytics and insights for collection performance.
 *       Perfect for creators and investors to understand market dynamics.
 *       
 *       **Analytics Features:**
 *       - Historical price trends and charts
 *       - Trading volume patterns and seasonality
 *       - Holder behavior and retention analysis
 *       - Market sentiment and demand forecasting
 *       - Competitive positioning and benchmarking
 *       - ROI analysis and investment metrics
 *       
 *       **Business Intelligence:**
 *       - Revenue optimization insights
 *       - Marketing effectiveness tracking  
 *       - Community growth metrics
 *       - Creator performance indicators
 *       - Market opportunity identification
 *     tags: [📁 Collections]
 *     security: []
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         description: Collection unique identifier
 *         schema:
 *           type: string
 *           example: "collection_123456"
 *       - name: period
 *         in: query
 *         description: Analytics time period
 *         schema:
 *           type: string
 *           enum: [7d, 30d, 90d, 1y, all]
 *           default: 30d
 *           example: "30d"
 *     responses:
 *       200:
 *         description: Collection analytics retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: object
 *                       properties:
 *                         period:
 *                           type: string
 *                           example: "30d"
 *                         priceAnalytics:
 *                           type: object
 *                           properties:
 *                             floorPriceHistory:
 *                               type: array
 *                               items:
 *                                 type: object
 *                                 properties:
 *                                   date:
 *                                     type: string
 *                                     format: date
 *                                   price:
 *                                     type: string
 *                                     example: "0.45"
 *                             priceVolatility:
 *                               type: object
 *                               properties:
 *                                 level:
 *                                   type: string
 *                                   enum: [low, moderate, high, extreme]
 *                                   example: "moderate"
 *                                 coefficient:
 *                                   type: number
 *                                   example: 0.34
 *                             priceCorrelation:
 *                               type: object
 *                               properties:
 *                                 withMarket:
 *                                   type: number
 *                                   example: 0.67
 *                                 withSimilarCollections:
 *                                   type: number
 *                                   example: 0.45
 *                         volumeAnalytics:
 *                           type: object
 *                           properties:
 *                             dailyVolume:
 *                               type: array
 *                               items:
 *                                 type: object
 *                                 properties:
 *                                   date:
 *                                     type: string
 *                                     format: date
 *                                   volume:
 *                                     type: string
 *                                   salesCount:
 *                                     type: integer
 *                             volumeTrend:
 *                               type: string
 *                               enum: [increasing, decreasing, stable]
 *                               example: "increasing"
 *                             seasonality:
 *                               type: object
 *                               properties:
 *                                 bestDayOfWeek:
 *                                   type: string
 *                                   example: "Tuesday"
 *                                 bestTimeOfDay:
 *                                   type: string
 *                                   example: "14:00-16:00 UTC"
 *                         holderAnalytics:
 *                           type: object
 *                           properties:
 *                             holderGrowth:
 *                               type: array
 *                               items:
 *                                 type: object
 *                                 properties:
 *                                   date:
 *                                     type: string
 *                                     format: date
 *                                   holders:
 *                                     type: integer
 *                             retentionRate:
 *                               type: string
 *                               example: "78.4%"
 *                             churnRate:
 *                               type: string
 *                               example: "21.6%"
 *                             distributionScore:
 *                               type: number
 *                               example: 8.3
 *                         marketSentiment:
 *                           type: object
 *                           properties:
 *                             overall:
 *                               type: string
 *                               enum: [very_bullish, bullish, neutral, bearish, very_bearish]
 *                               example: "bullish"
 *                             confidence:
 *                               type: number
 *                               example: 0.82
 *                             socialSentiment:
 *                               type: string
 *                               enum: [positive, neutral, negative]
 *                               example: "positive"
 *                             demandIndicators:
 *                               type: array
 *                               items:
 *                                 type: string
 *                               example: ["Increasing offer activity", "Rising floor price", "Growing social engagement"]
 *                         competitiveAnalysis:
 *                           type: object
 *                           properties:
 *                             marketPosition:
 *                               type: integer
 *                               example: 8
 *                             similarCollections:
 *                               type: array
 *                               items:
 *                                 type: object
 *                                 properties:
 *                                   name:
 *                                     type: string
 *                                   floorPrice:
 *                                     type: string
 *                                   volume:
 *                                     type: string
 *                                   similarity:
 *                                     type: number
 *                                     example: 0.78
 *                         forecasting:
 *                           type: object
 *                           properties:
 *                             priceTarget:
 *                               type: object
 *                               properties:
 *                                 nextWeek:
 *                                   type: string
 *                                   example: "0.52-0.58"
 *                                 nextMonth:
 *                                   type: string
 *                                   example: "0.48-0.65"
 *                                 confidence:
 *                                   type: string
 *                                   example: "moderate"
 *                             marketOpportunities:
 *                               type: array
 *                               items:
 *                                 type: string
 *                               example: ["Undervalued compared to similar collections", "Growing creator reputation"]
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
// Get collection analytics
router.get(
  '/:id/analytics',
  optionalAuth,
  validate({ params: paramSchemas.id }),
  collectionController.getCollectionAnalytics
);

// ================================
// AUTHENTICATED ROUTES
// ================================

/**
 * @swagger
 * /api/v1/collections:
 *   post:
 *     summary: 📁 Create New Collection
 *     description: |
 *       Create a new NFT collection with comprehensive settings and branding.
 *       Collections help organize NFTs and establish creator identity.
 *       
 *       **Features:**
 *       - Custom branding with collection image and banner
 *       - Royalty settings applied to all NFTs in collection
 *       - Supply limits and mint pricing controls
 *       - Public/private visibility settings
 *       - Website and social media integration
 *     tags: [📁 Collections]
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/CreateCollectionRequest'
 *           examples:
 *             artCollection:
 *               summary: Digital Art Collection
 *               value:
 *                 name: "Ethereal Landscapes"
 *                 description: "A curated collection of dreamlike digital landscapes"
 *                 symbol: "ETHLAND"
 *                 imageUrl: "https://gateway.pinata.cloud/ipfs/QmCollectionImage"
 *                 bannerUrl: "https://gateway.pinata.cloud/ipfs/QmCollectionBanner"
 *                 websiteUrl: "https://etherealart.com"
 *                 maxSupply: 1000
 *                 mintPrice: "0.05"
 *                 royaltyPercentage: 7.5
 *             musicCollection:
 *               summary: Music Collection
 *               value:
 *                 name: "Electronic Beats Vol.1"
 *                 description: "Original electronic music compositions"
 *                 symbol: "BEATS1"
 *                 maxSupply: 50
 *                 mintPrice: "0.1"
 *                 royaltyPercentage: 10.0
 *     responses:
 *       201:
 *         description: Collection created successfully
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: object
 *                       properties:
 *                         collection:
 *                           $ref: '#/components/schemas/Collection'
 *                         contractDeployment:
 *                           type: object
 *                           properties:
 *                             status:
 *                               type: string
 *                               example: "pending"
 *                             estimatedTime:
 *                               type: string
 *                               example: "5-10 minutes"
 *       400:
 *         $ref: '#/components/responses/ValidationError'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       403:
 *         $ref: '#/components/responses/Forbidden'
 */
// Create new collection (requires NFT creator permission)
router.post(
  '/',
  authenticate,
  requireNFTCreator,
  validate(collectionSchemas.createCollection),
  collectionController.createCollection
);

/**
 * @swagger
 * /api/v1/collections/{id}:
 *   put:
 *     summary: ✏️ Update Collection
 *     description: |
 *       Update collection details and settings. Only collection owners and admins can update.
 *       Perfect for maintaining collection information and evolving branding.
 *       
 *       **Updatable Fields:**
 *       - Collection name and description
 *       - Images (logo, banner, featured image)
 *       - Royalty settings and recipient address
 *       - Website and social media links
 *       - Public/private visibility settings
 *       - Category and tags for discoverability
 *       
 *       **Features:**
 *       - Selective field updates (partial updates supported)
 *       - Image upload and IPFS integration
 *       - Royalty rate modifications (within platform limits)
 *       - SEO metadata optimization
 *       - Version history tracking
 *     tags: [📁 Collections]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         description: Collection unique identifier
 *         schema:
 *           type: string
 *           example: "collection_123456"
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/UpdateCollectionRequest'
 *           examples:
 *             basicUpdate:
 *               summary: Basic collection update
 *               value:
 *                 name: "Digital Landscapes v2"
 *                 description: "Enhanced collection of stunning digital art landscapes with improved metadata"
 *                 website: "https://digitallandscapes.art"
 *             royaltyUpdate:
 *               summary: Update royalty settings
 *               value:
 *                 royaltyRate: 7.5
 *                 royaltyRecipient: "0x742c35cc6cd555532e3bc73c6f4e8b4b1234abcd"
 *             brandingUpdate:
 *               summary: Update branding assets
 *               value:
 *                 imageUrl: "https://ipfs.io/ipfs/QmNewLogoHash"
 *                 bannerUrl: "https://ipfs.io/ipfs/QmNewBannerHash"
 *     responses:
 *       200:
 *         description: Collection updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: object
 *                       properties:
 *                         collection:
 *                           $ref: '#/components/schemas/Collection'
 *                         changes:
 *                           type: object
 *                           properties:
 *                             fieldsUpdated:
 *                               type: array
 *                               items:
 *                                 type: string
 *                               example: ["name", "description", "website"]
 *                             updatedAt:
 *                               type: string
 *                               format: date-time
 *                             version:
 *                               type: integer
 *                               example: 3
 *       400:
 *         description: Invalid update data
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               invalidRoyalty:
 *                 summary: Invalid royalty rate
 *                 value:
 *                   success: false
 *                   error:
 *                     code: "INVALID_ROYALTY_RATE"
 *                     message: "Royalty rate must be between 0% and 10%"
 *               invalidImage:
 *                 summary: Invalid image URL
 *                 value:
 *                   success: false
 *                   error:
 *                     code: "INVALID_IMAGE_URL"
 *                     message: "Image URL must be a valid IPFS or HTTPS URL"
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       403:
 *         description: Not authorized to update this collection
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               success: false
 *               error:
 *                 code: "NOT_COLLECTION_OWNER"
 *                 message: "Only collection owners and admins can update collection details"
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
// Update collection (requires ownership or admin)
router.put(
  '/:id',
  authenticate,
  requireOwnershipOrAdmin('collection'),
  validate(collectionSchemas.updateCollection),
  collectionController.updateCollection
);

/**
 * @swagger
 * /api/v1/collections/{id}:
 *   delete:
 *     summary: 🗑️ Delete Collection
 *     description: |
 *       Permanently delete a collection and all associated data.
 *       **WARNING: This action is irreversible!**
 *       
 *       **Deletion Process:**
 *       - Validates collection ownership or admin privileges
 *       - Checks for existing NFTs in collection (must be empty)
 *       - Removes all collection metadata and images
 *       - Cleans up associated analytics and activity data
 *       - Sends deletion confirmation notifications
 *       - Creates audit trail for compliance
 *       
 *       **Safety Requirements:**
 *       - Collection must contain no NFTs
 *       - No active listings or auctions
 *       - Must be collection owner or super admin
 *       - Confirmation timestamp within last 5 minutes
 *       
 *       **Data Cleanup:**
 *       - Collection metadata removed from IPFS
 *       - Analytics data archived for 30 days
 *       - Activity history maintained for auditing
 *       - Creator earnings data preserved
 *     tags: [📁 Collections]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         description: Collection unique identifier to delete
 *         schema:
 *           type: string
 *           example: "collection_123456"
 *     responses:
 *       200:
 *         description: Collection deleted successfully
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: object
 *                       properties:
 *                         deletedCollection:
 *                           type: object
 *                           properties:
 *                             id:
 *                               type: string
 *                             name:
 *                               type: string
 *                               example: "Old Collection"
 *                             deletedAt:
 *                               type: string
 *                               format: date-time
 *                         cleanup:
 *                           type: object
 *                           properties:
 *                             metadataRemoved:
 *                               type: boolean
 *                               example: true
 *                             imagesRemoved:
 *                               type: boolean
 *                               example: true
 *                             analyticsArchived:
 *                               type: boolean
 *                               example: true
 *                         auditTrail:
 *                           type: object
 *                           properties:
 *                             deletionId:
 *                               type: string
 *                             deletedBy:
 *                               type: string
 *                               example: "admin_user_123"
 *                             reason:
 *                               type: string
 *                               example: "Creator request"
 *                             confirmationCode:
 *                               type: string
 *                               example: "DEL_COL_789456"
 *       400:
 *         description: Cannot delete collection
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               hasNFTs:
 *                 summary: Collection contains NFTs
 *                 value:
 *                   success: false
 *                   error:
 *                     code: "COLLECTION_NOT_EMPTY"
 *                     message: "Cannot delete collection that contains NFTs. Transfer or burn all NFTs first."
 *               activeListings:
 *                 summary: Has active marketplace activity
 *                 value:
 *                   success: false
 *                   error:
 *                     code: "ACTIVE_LISTINGS_EXIST"
 *                     message: "Collection has active listings or auctions. Cancel all active sales first."
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       403:
 *         description: Not authorized to delete this collection
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               success: false
 *               error:
 *                 code: "INSUFFICIENT_PERMISSIONS"
 *                 message: "Only collection owners and super admins can delete collections"
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
// Delete collection (requires ownership or admin)
router.delete(
  '/:id',
  authenticate,
  requireOwnershipOrAdmin('collection'),
  validate({ params: paramSchemas.id }),
  collectionController.deleteCollection
);

/**
 * @swagger
 * /api/v1/collections/{id}/nfts:
 *   post:
 *     summary: ➕ Add NFT to Collection
 *     description: |
 *       Add an existing NFT to a collection. Perfect for organizing NFTs and building cohesive collections.
 *       
 *       **Requirements:**
 *       - Must own the NFT being added
 *       - Must own or have permission to manage the collection
 *       - NFT must not already belong to another collection
 *       - Collection must not be at maximum capacity
 *       
 *       **Features:**
 *       - Automatic collection statistics updates
 *       - Royalty inheritance from collection settings
 *       - Activity feed notification
 *       - SEO and discoverability improvements
 *       - Collection floor price recalculation
 *       
 *       **Use Cases:**
 *       - Moving NFTs between collections
 *       - Organizing existing NFTs into themed collections
 *       - Building curated collections for marketing
 *       - Creating limited edition sub-collections
 *     tags: [📁 Collections]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         description: Collection unique identifier
 *         schema:
 *           type: string
 *           example: "collection_123456"
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - nftId
 *             properties:
 *               nftId:
 *                 type: string
 *                 description: NFT unique identifier to add to collection
 *                 example: "nft_789456"
 *           examples:
 *             addNFT:
 *               summary: Add NFT to collection
 *               value:
 *                 nftId: "nft_789456"
 *     responses:
 *       200:
 *         description: NFT added to collection successfully
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: object
 *                       properties:
 *                         nft:
 *                           $ref: '#/components/schemas/NFT'
 *                         collection:
 *                           type: object
 *                           properties:
 *                             id:
 *                               type: string
 *                             name:
 *                               type: string
 *                             totalNFTs:
 *                               type: integer
 *                               example: 157
 *                             newFloorPrice:
 *                               type: string
 *                               example: "0.42"
 *                         updates:
 *                           type: object
 *                           properties:
 *                             statisticsUpdated:
 *                               type: boolean
 *                               example: true
 *                             floorPriceRecalculated:
 *                               type: boolean
 *                               example: true
 *                             activityCreated:
 *                               type: boolean
 *                               example: true
 *       400:
 *         description: Cannot add NFT to collection
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               alreadyInCollection:
 *                 summary: NFT already in a collection
 *                 value:
 *                   success: false
 *                   error:
 *                     code: "NFT_ALREADY_IN_COLLECTION"
 *                     message: "This NFT already belongs to another collection"
 *               collectionFull:
 *                 summary: Collection at maximum capacity
 *                 value:
 *                   success: false
 *                   error:
 *                     code: "COLLECTION_AT_CAPACITY"
 *                     message: "Collection has reached maximum NFT limit"
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       403:
 *         description: Not authorized to add NFT to collection
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               success: false
 *               error:
 *                 code: "NFT_OWNERSHIP_REQUIRED"
 *                 message: "You must own both the NFT and have collection management permissions"
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
// Add NFT to collection
router.post(
  '/:id/nfts',
  authenticate,
  validate({ 
    params: paramSchemas.id,
    body: Joi.object({
      nftId: commonSchemas.id
    })
  }),
  collectionController.addNFTToCollection
);

/**
 * @swagger
 * /api/v1/collections/nfts/{nftId}:
 *   delete:
 *     summary: ➖ Remove NFT from Collection
 *     description: |
 *       Remove an NFT from its current collection. Perfect for reorganizing NFTs and managing collection composition.
 *       
 *       **Requirements:**
 *       - Must own the NFT being removed
 *       - Must have collection management permissions
 *       - NFT must currently belong to a collection
 *       - No active listings or auctions on the NFT
 *       
 *       **Features:**
 *       - Automatic collection statistics updates
 *       - Floor price recalculation
 *       - Activity feed notification
 *       - Maintains NFT ownership and metadata
 *       - Preserves NFT trading history
 *       
 *       **Use Cases:**
 *       - Moving NFTs between collections
 *       - Removing NFTs from collections for individual sale
 *       - Collection cleanup and curation
 *       - Preparing NFTs for different marketing strategies
 *     tags: [📁 Collections]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - name: nftId
 *         in: path
 *         required: true
 *         description: NFT unique identifier to remove from collection
 *         schema:
 *           type: string
 *           example: "nft_789456"
 *     responses:
 *       200:
 *         description: NFT removed from collection successfully
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: object
 *                       properties:
 *                         nft:
 *                           allOf:
 *                             - $ref: '#/components/schemas/NFT'
 *                             - type: object
 *                               properties:
 *                                 collectionId:
 *                                   type: null
 *                                   example: null
 *                                 removedAt:
 *                                   type: string
 *                                   format: date-time
 *                         previousCollection:
 *                           type: object
 *                           properties:
 *                             id:
 *                               type: string
 *                             name:
 *                               type: string
 *                               example: "Digital Landscapes"
 *                             totalNFTs:
 *                               type: integer
 *                               example: 156
 *                             newFloorPrice:
 *                               type: string
 *                               example: "0.48"
 *                         updates:
 *                           type: object
 *                           properties:
 *                             statisticsUpdated:
 *                               type: boolean
 *                               example: true
 *                             floorPriceRecalculated:
 *                               type: boolean
 *                               example: true
 *                             activityCreated:
 *                               type: boolean
 *                               example: true
 *       400:
 *         description: Cannot remove NFT from collection
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               noCollection:
 *                 summary: NFT not in a collection
 *                 value:
 *                   success: false
 *                   error:
 *                     code: "NFT_NOT_IN_COLLECTION"
 *                     message: "This NFT is not currently part of any collection"
 *               hasActiveListings:
 *                 summary: NFT has active marketplace activity
 *                 value:
 *                   success: false
 *                   error:
 *                     code: "ACTIVE_LISTINGS_EXIST"
 *                     message: "Cannot remove NFT with active listings or auctions"
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       403:
 *         description: Not authorized to remove NFT from collection
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               success: false
 *               error:
 *                 code: "INSUFFICIENT_PERMISSIONS"
 *                 message: "You must own the NFT and have collection management permissions"
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
// Remove NFT from collection
router.delete(
  '/nfts/:nftId',
  authenticate,
  validate({ 
    params: Joi.object({
      nftId: commonSchemas.id
    })
  }),
  collectionController.removeNFTFromCollection
);

// ================================
// USER-SPECIFIC ROUTES
// ================================

/**
 * @swagger
 * /api/v1/collections/user/{userId}:
 *   get:
 *     summary: 👤 Get User's Collections
 *     description: |
 *       Get all collections owned or created by a specific user.
 *       Perfect for user profile pages and portfolio management.
 *       
 *       **Information Provided:**
 *       - All collections created by the user
 *       - Collections where user has management permissions
 *       - Basic statistics for each collection
 *       - Verification status and community metrics
 *       - Recent activity and performance data
 *       
 *       **Features:**
 *       - Filter by collection status (public, private, verified)
 *       - Sort by creation date, volume, or popularity
 *       - Pagination for users with many collections
 *       - Privacy-aware display based on user settings
 *       - Real-time collection statistics
 *     tags: [📁 Collections]
 *     security: []
 *     parameters:
 *       - name: userId
 *         in: path
 *         required: true
 *         description: User unique identifier
 *         schema:
 *           type: string
 *           example: "user_123456"
 *       - $ref: '#/components/parameters/Page'
 *       - $ref: '#/components/parameters/Limit'
 *       - name: status
 *         in: query
 *         description: Filter by collection status
 *         schema:
 *           type: string
 *           enum: [all, public, private, verified]
 *           default: public
 *       - name: sortBy
 *         in: query
 *         description: Sort collections by
 *         schema:
 *           type: string
 *           enum: [created, volume, items, updated]
 *           default: created
 *     responses:
 *       200:
 *         description: User collections retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: object
 *                       properties:
 *                         user:
 *                           type: object
 *                           properties:
 *                             id:
 *                               type: string
 *                             username:
 *                               type: string
 *                               example: "CryptoArtist"
 *                             verified:
 *                               type: boolean
 *                               example: true
 *                             totalCollections:
 *                               type: integer
 *                               example: 12
 *                         collections:
 *                           type: array
 *                           items:
 *                             allOf:
 *                               - $ref: '#/components/schemas/Collection'
 *                               - type: object
 *                                 properties:
 *                                   role:
 *                                     type: string
 *                                     enum: [owner, creator, manager]
 *                                     example: "owner"
 *                                   createdAt:
 *                                     type: string
 *                                     format: date-time
 *                                   lastActivity:
 *                                     type: string
 *                                     format: date-time
 *                                   privacy:
 *                                     type: string
 *                                     enum: [public, private, unlisted]
 *                                     example: "public"
 *                         pagination:
 *                           $ref: '#/components/schemas/PaginationMeta'
 *                         summary:
 *                           type: object
 *                           properties:
 *                             totalVolume:
 *                               type: string
 *                               example: "123,456.78"
 *                             totalNFTs:
 *                               type: integer
 *                               example: 2847
 *                             verifiedCollections:
 *                               type: integer
 *                               example: 3
 *                             avgFloorPrice:
 *                               type: string
 *                               example: "0.89"
 *       404:
 *         description: User not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               success: false
 *               error:
 *                 code: "USER_NOT_FOUND"
 *                 message: "User with this ID was not found"
 */
// Get user's collections
router.get(
  '/user/:userId',
  optionalAuth,
  validate({ 
    params: paramSchemas.userId,
    query: marketplaceSchemas.searchNFTs.query 
  }),
  collectionController.getUserCollections
);

/**
 * @swagger
 * /api/v1/collections/creator/{creatorId}:
 *   get:
 *     summary: 🎨 Get Collections by Creator
 *     description: |
 *       Get all collections created by a specific creator/artist.
 *       Perfect for showcasing creator portfolios and discovering collections from favorite artists.
 *       
 *       **Creator Information:**
 *       - All published collections by the creator
 *       - Creator profile and verification status
 *       - Total creation statistics and achievements
 *       - Featured collections and highlights
 *       - Community engagement metrics
 *       
 *       **Features:**
 *       - Filter by collection type and status
 *       - Sort by popularity, date, or performance
 *       - Creator achievement badges and milestones
 *       - Social proof and community metrics
 *       - Cross-collection analytics and insights
 *       
 *       **Use Cases:**
 *       - Artist portfolio pages
 *       - Creator discovery and browsing
 *       - Art collection research
 *       - Investment analysis and due diligence
 *       - Community engagement tracking
 *     tags: [📁 Collections]
 *     security: []
 *     parameters:
 *       - name: creatorId
 *         in: path
 *         required: true
 *         description: Creator/Artist unique identifier
 *         schema:
 *           type: string
 *           example: "user_789456"
 *       - $ref: '#/components/parameters/Page'  
 *       - $ref: '#/components/parameters/Limit'
 *       - name: collectionType
 *         in: query
 *         description: Filter by collection type
 *         schema:
 *           type: string
 *           enum: [all, art, music, gaming, utility, pfp]
 *           default: all
 *       - name: sortBy
 *         in: query
 *         description: Sort collections by
 *         schema:
 *           type: string
 *           enum: [created, volume, popularity, items, recent]
 *           default: created
 *       - name: includeStats
 *         in: query
 *         description: Include detailed statistics for each collection
 *         schema:
 *           type: boolean
 *           default: true
 *     responses:
 *       200:
 *         description: Creator collections retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: object
 *                       properties:
 *                         creator:
 *                           type: object
 *                           properties:
 *                             id:
 *                               type: string
 *                             username:
 *                               type: string
 *                               example: "DigitalArtistPro"
 *                             displayName:
 *                               type: string
 *                               example: "Digital Artist Pro"
 *                             avatar:
 *                               type: string
 *                             verified:
 *                               type: boolean
 *                               example: true
 *                             bio:
 *                               type: string
 *                               example: "Creating stunning digital art since 2018"
 *                             totalCollections:
 *                               type: integer
 *                               example: 8
 *                             achievements:
 *                               type: array
 *                               items:
 *                                 type: string
 *                               example: ["Top Creator 2023", "Verified Artist", "100+ Sales"]
 *                         collections:
 *                           type: array
 *                           items:
 *                             allOf:
 *                               - $ref: '#/components/schemas/Collection'
 *                               - type: object
 *                                 properties:
 *                                   createdAt:
 *                                     type: string
 *                                     format: date-time
 *                                   lastUpdated:
 *                                     type: string
 *                                     format: date-time
 *                                   featured:
 *                                     type: boolean
 *                                     example: false
 *                                   performance:
 *                                     type: object
 *                                     properties:
 *                                       totalVolume:
 *                                         type: string
 *                                         example: "23,456.78"
 *                                       totalSales:
 *                                         type: integer
 *                                         example: 345
 *                                       avgPrice:
 *                                         type: string
 *                                         example: "0.67"
 *                         pagination:
 *                           $ref: '#/components/schemas/PaginationMeta'
 *                         creatorStats:
 *                           type: object
 *                           properties:
 *                             totalVolume:
 *                               type: string
 *                               example: "187,623.45"
 *                             totalNFTs:
 *                               type: integer
 *                               example: 4263
 *                             totalSales:
 *                               type: integer
 *                               example: 2847
 *                             avgCollectionSize:
 *                               type: integer
 *                               example: 532
 *                             verifiedCollections:
 *                               type: integer
 *                               example: 5
 *                             communityScore:
 *                               type: number
 *                               example: 9.2
 *       404:
 *         description: Creator not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               success: false
 *               error:
 *                 code: "CREATOR_NOT_FOUND"
 *                 message: "Creator with this ID was not found"
 */
// Get collections by creator
router.get(
  '/creator/:creatorId',
  optionalAuth,
  validate({ 
    params: paramSchemas.userId,
    query: marketplaceSchemas.searchNFTs.query 
  }),
  collectionController.getCollectionsByCreator
);

// ================================
// ADMIN ROUTES
// ================================

/**
 * @swagger
 * /api/v1/collections/{id}/verify:
 *   patch:
 *     summary: ✅ Verify/Unverify Collection
 *     description: |
 *       Verify or unverify a collection. Only super administrators can perform this action.
 *       Verification adds credibility and improves discoverability.
 *       
 *       **Verification Benefits:**
 *       - Blue checkmark badge for authenticity
 *       - Higher search ranking and visibility
 *       - Featured placement in verified sections
 *       - Increased buyer confidence and trust
 *       - Access to premium marketplace features
 *       - Enhanced creator reputation
 *       
 *       **Verification Criteria:**
 *       - Creator identity verification
 *       - Collection quality and originality
 *       - Community engagement and activity
 *       - Compliance with platform guidelines
 *       - Trading volume and market presence
 *       
 *       **Admin Actions:**
 *       - Review collection for authenticity
 *       - Validate creator credentials
 *       - Check for copyright compliance
 *       - Assess community impact
 *       - Grant or revoke verification status
 *     tags: [📁 Collections]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         description: Collection unique identifier
 *         schema:
 *           type: string
 *           example: "collection_123456"
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - verified
 *             properties:
 *               verified:
 *                 type: boolean
 *                 description: Verification status to set
 *                 example: true
 *               reason:
 *                 type: string
 *                 description: Reason for verification action (optional)
 *                 example: "Collection meets all verification criteria"
 *               adminNotes:
 *                 type: string
 *                 description: Internal admin notes (optional)
 *                 example: "Creator verified through KYC process"
 *           examples:
 *             verify:
 *               summary: Verify collection
 *               value:
 *                 verified: true
 *                 reason: "Authentic art collection from verified creator"
 *             unverify:
 *               summary: Remove verification
 *               value:
 *                 verified: false
 *                 reason: "Verification criteria no longer met"
 *     responses:
 *       200:
 *         description: Collection verification status updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: object
 *                       properties:
 *                         collection:
 *                           type: object
 *                           properties:
 *                             id:
 *                               type: string
 *                             name:
 *                               type: string
 *                               example: "Digital Landscapes"
 *                             verified:
 *                               type: boolean
 *                               example: true
 *                             verifiedAt:
 *                               type: string
 *                               format: date-time
 *                             verificationBadge:
 *                               type: string
 *                               example: "✅ Verified Collection"
 *                         admin:
 *                           type: object
 *                           properties:
 *                             actionBy:
 *                               type: string
 *                               example: "admin_user_123"
 *                             actionAt:
 *                               type: string
 *                               format: date-time
 *                             reason:
 *                               type: string
 *                               example: "Collection meets all verification criteria"
 *                         notifications:
 *                           type: object
 *                           properties:
 *                             creatorNotified:
 *                               type: boolean
 *                               example: true
 *                             publicAnnouncement:
 *                               type: boolean
 *                               example: true
 *                             auditLogCreated:
 *                               type: boolean
 *                               example: true
 *       400:
 *         description: Invalid verification request
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               success: false
 *               error:
 *                 code: "INVALID_VERIFICATION_STATUS"
 *                 message: "Verification status must be a boolean value"
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       403:
 *         description: Insufficient permissions
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               success: false
 *               error:
 *                 code: "SUPER_ADMIN_REQUIRED"
 *                 message: "Only super administrators can verify collections"
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
// Verify/Unverify collection (super admin only)
router.patch(
  '/:id/verify',
  authenticate,
  requireSuperAdmin,
  validate({ 
    params: paramSchemas.id,
    body: Joi.object({
      verified: Joi.boolean().required().messages({
        'any.required': 'Verified status is required'
      })
    })
  }),
  collectionController.verifyCollection
);

// ================================
// BULK OPERATIONS (Future enhancement)
// ================================

// Batch create collections
// router.post(
//   '/batch',
//   authenticate,
//   requireNFTCreator,
//   validate(collectionSchemas.batchCreateCollection),
//   collectionController.batchCreateCollections
// );

// Batch update collections
// router.put(
//   '/batch',
//   authenticate,
//   validate(collectionSchemas.batchUpdateCollection),
//   collectionController.batchUpdateCollections
// );

// ================================
// MARKETPLACE INTEGRATION ROUTES
// ================================

/**
 * @swagger
 * /api/v1/collections/marketplace/active:
 *   get:
 *     summary: 🛒 Get Collections with Active Listings
 *     description: |
 *       Get collections that have active marketplace listings and trading activity.
 *       Perfect for discovering collections with immediate buying opportunities.
 *       
 *       **Active Marketplace Features:**
 *       - Collections with NFTs currently for sale
 *       - Real-time listing counts and availability
 *       - Price ranges and floor price data
 *       - Recent trading activity and volume
 *       - Auction activity and bidding opportunities
 *       
 *       **Filtering Options:**
 *       - Price range filtering
 *       - Collection type and category
 *       - Listing type (fixed price, auction, offers)
 *       - Time-based activity filters
 *       - Verification status
 *       
 *       **Business Benefits:**
 *       - Highlight liquid collections for traders
 *       - Showcase market opportunities
 *       - Drive marketplace engagement
 *       - Increase transaction volume
 *       - Boost platform activity
 *     tags: [📁 Collections]
 *     security: []
 *     parameters:
 *       - $ref: '#/components/parameters/Page'
 *       - $ref: '#/components/parameters/Limit'
 *       - name: minFloorPrice
 *         in: query
 *         description: Minimum floor price filter
 *         schema:
 *           type: string
 *           example: "0.1"
 *       - name: maxFloorPrice
 *         in: query
 *         description: Maximum floor price filter
 *         schema:
 *           type: string
 *           example: "10.0"
 *       - name: listingType
 *         in: query
 *         description: Filter by listing type
 *         schema:
 *           type: string
 *           enum: [all, fixed_price, auction, offers_enabled]
 *           default: all
 *       - name: activityPeriod
 *         in: query
 *         description: Recent activity timeframe
 *         schema:
 *           type: string
 *           enum: [1h, 6h, 24h, 7d]
 *           default: 24h
 *       - name: sortBy
 *         in: query
 *         description: Sort active collections by
 *         schema:
 *           type: string
 *           enum: [activity, volume, listings, floor_price, recent]
 *           default: activity
 *     responses:
 *       200:
 *         description: Active marketplace collections retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: object
 *                       properties:
 *                         collections:
 *                           type: array
 *                           items:
 *                             allOf:
 *                               - $ref: '#/components/schemas/Collection'
 *                               - type: object
 *                                 properties:
 *                                   marketplaceActivity:
 *                                     type: object
 *                                     properties:
 *                                       activeListings:
 *                                         type: integer
 *                                         example: 45
 *                                       activeAuctions:
 *                                         type: integer
 *                                         example: 7
 *                                       offersEnabled:
 *                                         type: integer
 *                                         example: 23
 *                                       recentSales24h:
 *                                         type: integer
 *                                         example: 12
 *                                       avgListingPrice:
 *                                         type: string
 *                                         example: "1.23"
 *                                       priceRange:
 *                                         type: object
 *                                         properties:
 *                                           min:
 *                                             type: string
 *                                             example: "0.45"
 *                                           max:
 *                                             type: string
 *                                             example: "8.90"
 *                                   tradingVelocity:
 *                                     type: object
 *                                     properties:
 *                                       dailyVolume:
 *                                         type: string
 *                                         example: "234.67"
 *                                       salesPerHour:
 *                                         type: number
 *                                         example: 1.3
 *                                       liquidityRating:
 *                                         type: string
 *                                         enum: [high, medium, low]
 *                                         example: "high"
 *                         pagination:
 *                           $ref: '#/components/schemas/PaginationMeta'
 *                         marketplaceSummary:
 *                           type: object
 *                           properties:
 *                             totalActiveCollections:
 *                               type: integer
 *                               example: 847
 *                             totalActiveListings:
 *                               type: integer
 *                               example: 12847
 *                             totalDailyVolume:
 *                               type: string
 *                               example: "45,892.34"
 *                             avgFloorPrice:
 *                               type: string
 *                               example: "0.67"
 */
// Get collections with active listings
router.get(
  '/marketplace/active',
  optionalAuth,
  validate({ query: marketplaceSchemas.searchNFTs.query }),
  collectionController.searchCollections
);

/**
 * @swagger
 * /api/v1/collections/marketplace/top-volume:
 *   get:
 *     summary: 📊 Get Top Collections by Trading Volume
 *     description: |
 *       Get collections ranked by trading volume and market performance.
 *       Perfect for identifying market leaders and investment opportunities.
 *       
 *       **Volume Rankings:**
 *       - Collections sorted by total trading volume
 *       - Time-period specific volume analysis
 *       - Volume growth trends and momentum
 *       - Market cap and liquidity metrics
 *       - Performance benchmarking data
 *       
 *       **Market Intelligence:**
 *       - Price appreciation and stability
 *       - Holder retention and churn analysis
 *       - Trading frequency and velocity
 *       - Market maker activity levels
 *       - Institutional interest indicators
 *       
 *       **Investment Insights:**
 *       - ROI analysis and historical performance
 *       - Risk assessment and volatility measures
 *       - Market sentiment and confidence scores
 *       - Growth potential and opportunity ratings
 *       - Competitive positioning analysis
 *     tags: [📁 Collections]
 *     security: []
 *     parameters:
 *       - $ref: '#/components/parameters/Page'
 *       - $ref: '#/components/parameters/Limit'
 *       - name: timeframe
 *         in: query
 *         description: Volume calculation timeframe
 *         schema:
 *           type: string
 *           enum: [24h, 7d, 30d, 90d, 1y, all]
 *           default: 7d
 *           example: "7d"
 *       - name: minVolume
 *         in: query
 *         description: Minimum volume threshold
 *         schema:
 *           type: string
 *           example: "100"
 *       - name: includeGrowth
 *         in: query
 *         description: Include growth metrics and trends
 *         schema:
 *           type: boolean
 *           default: true
 *       - name: category
 *         in: query
 *         description: Filter by collection category
 *         schema:
 *           type: string
 *           enum: [all, art, gaming, music, utility, pfp]
 *           default: all
 *     responses:
 *       200:
 *         description: Top volume collections retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: object
 *                       properties:
 *                         collections:
 *                           type: array
 *                           items:
 *                             allOf:
 *                               - $ref: '#/components/schemas/Collection'
 *                               - type: object
 *                                 properties:
 *                                   volumeMetrics:
 *                                     type: object
 *                                     properties:
 *                                       rank:
 *                                         type: integer
 *                                         example: 5
 *                                       totalVolume:
 *                                         type: string
 *                                         example: "45,892.67"
 *                                       volumeChange:
 *                                         type: string
 *                                         example: "+23.4%"
 *                                       dailyAverage:
 *                                         type: string
 *                                         example: "6,556.1"
 *                                       peakVolume:
 *                                         type: string
 *                                         example: "89,234.5"
 *                                       volumeTrend:
 *                                         type: string
 *                                         enum: [increasing, decreasing, stable]
 *                                         example: "increasing"
 *                                   marketMetrics:
 *                                     type: object
 *                                     properties:
 *                                       marketCap:
 *                                         type: string
 *                                         example: "234,567.89"
 *                                       liquidityScore:
 *                                         type: number
 *                                         example: 8.7
 *                                       avgSalePrice:
 *                                         type: string
 *                                         example: "2.34"
 *                                       priceStability:
 *                                         type: string
 *                                         enum: [very_stable, stable, moderate, volatile]
 *                                         example: "stable"
 *                                       holderDistribution:
 *                                         type: string
 *                                         example: "well_distributed"
 *                                   performanceScores:
 *                                     type: object
 *                                     properties:
 *                                       overall:
 *                                         type: number
 *                                         example: 92.5
 *                                       volume:
 *                                         type: number
 *                                         example: 95.8
 *                                       growth:
 *                                         type: number
 *                                         example: 87.3
 *                                       stability:
 *                                         type: number
 *                                         example: 91.2
 *                                       community:
 *                                         type: number
 *                                         example: 94.6
 *                         pagination:
 *                           $ref: '#/components/schemas/PaginationMeta'
 *                         marketOverview:
 *                           type: object
 *                           properties:
 *                             timeframe:
 *                               type: string
 *                               example: "7d"
 *                             totalMarketVolume:
 *                               type: string
 *                               example: "2,345,678.90"
 *                             topCollectionShare:
 *                               type: string
 *                               example: "12.3%"
 *                             avgVolumeGrowth:
 *                               type: string
 *                               example: "+18.7%"
 *                             marketTrend:
 *                               type: string
 *                               enum: [bullish, bearish, neutral]
 *                               example: "bullish"
 */
// Get top collections by volume
router.get(
  '/marketplace/top-volume',
  optionalAuth,
  validate({ query: marketplaceSchemas.searchNFTs.query }),
  collectionController.getTrendingCollections
);

export default router;