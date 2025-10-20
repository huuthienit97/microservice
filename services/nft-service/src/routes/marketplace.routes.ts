/**
 * @swagger
 * tags:
 *   name: 🏪 Marketplace
 *   description: Buy/sell operations, listings, and offers
 */

// Marketplace Routes - API endpoints for marketplace operations
import { Router } from 'express';
import marketplaceController from '../controllers/marketplace.controller';
import { authenticate, optionalAuth, requireNFTCreator, requireOwnershipOrAdmin } from '../middleware/auth.middleware';
import { validate, paramSchemas, nftSchemas, marketplaceSchemas, commonSchemas } from '../middleware/validation.middleware';
import Joi from 'joi';

const router = Router();

// ================================
// PUBLIC ROUTES (No authentication required)
// ================================

/**
 * @swagger
 * /api/v1/marketplace/search:
 *   get:
 *     summary: 🔍 Search Marketplace NFTs
 *     description: |
 *       Advanced marketplace search with comprehensive filtering and sorting.
 *       Perfect for discovering specific NFTs available for purchase.
 *       
 *       **Search Features:**
 *       - Full-text search across NFT names and descriptions
 *       - Filter by price range, media type, collection
 *       - Filter by listing status and availability
 *       - Sort by price, listing date, popularity
 *       - Real-time availability updates
 *     tags: [🏪 Marketplace]
 *     security: []
 *     parameters:
 *       - $ref: '#/components/parameters/Page'
 *       - $ref: '#/components/parameters/Limit'
 *       - name: q
 *         in: query
 *         description: Search query for NFT names and descriptions
 *         schema:
 *           type: string
 *           example: "digital art landscape"
 *       - name: priceMin
 *         in: query
 *         description: Minimum price in MATIC
 *         schema:
 *           type: string
 *           example: "0.1"
 *       - name: priceMax
 *         in: query
 *         description: Maximum price in MATIC
 *         schema:
 *           type: string
 *           example: "100.0"
 *       - name: mediaType
 *         in: query
 *         description: Filter by media type
 *         schema:
 *           type: string
 *           enum: [image, video, audio, document, 3d_model]
 *       - name: collectionId
 *         in: query
 *         description: Filter by specific collection
 *         schema:
 *           type: string
 *           example: "collection_123"
 *       - name: availability
 *         in: query
 *         description: Filter by availability status
 *         schema:
 *           type: string
 *           enum: [available, sold, auction_active]
 *           default: available
 *       - name: sortBy
 *         in: query
 *         description: Sort field
 *         schema:
 *           type: string
 *           enum: [price, listingDate, popularity, views, likes]
 *           default: listingDate
 *       - name: sortOrder
 *         in: query
 *         description: Sort direction
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *           default: desc
 *     responses:
 *       200:
 *         description: Marketplace search results retrieved successfully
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
 *                         nfts:
 *                           type: array
 *                           items:
 *                             allOf:
 *                               - $ref: '#/components/schemas/NFT'
 *                               - type: object
 *                                 properties:
 *                                   listing:
 *                                     $ref: '#/components/schemas/MarketplaceListing'
 *                         pagination:
 *                           $ref: '#/components/schemas/PaginationMeta'
 *                         totalResults:
 *                           type: integer
 *                           example: 892
 *                         searchQuery:
 *                           type: string
 *                           example: "digital art landscape"
 *                         priceRange:
 *                           type: object
 *                           properties:
 *                             min:
 *                               type: string
 *                               example: "0.01"
 *                             max:
 *                               type: string
 *                               example: "500.0"
 */
// Search marketplace NFTs
router.get(
  '/search',
  optionalAuth,
  validate({ query: marketplaceSchemas.searchNFTs.query }),
  marketplaceController.searchMarketplace
);

/**
 * @swagger
 * /api/v1/marketplace/trending:
 *   get:
 *     summary: 🔥 Get Trending Marketplace NFTs
 *     description: |
 *       Get currently trending NFTs in the marketplace based on trading activity and engagement.
 *       
 *       **Trending Algorithm considers:**
 *       - Recent sales volume and price increases
 *       - View and like activity (last 24-48h)
 *       - Bid count and offer activity
 *       - Collection popularity and floor price movements
 *       - Social engagement metrics
 *     tags: [🏪 Marketplace]
 *     security: []
 *     parameters:
 *       - $ref: '#/components/parameters/Page'
 *       - $ref: '#/components/parameters/Limit'
 *       - name: timeframe
 *         in: query
 *         description: Time period for trending calculation
 *         schema:
 *           type: string
 *           enum: [1h, 6h, 24h, 7d]
 *           default: 24h
 *           example: "24h"
 *       - name: category
 *         in: query
 *         description: Filter trending by category
 *         schema:
 *           type: string
 *           enum: [all, sales, views, offers, new_listings]
 *           default: all
 *     responses:
 *       200:
 *         description: Trending marketplace NFTs retrieved successfully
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
 *                         nfts:
 *                           type: array
 *                           items:
 *                             allOf:
 *                               - $ref: '#/components/schemas/NFT'
 *                               - type: object
 *                                 properties:
 *                                   listing:
 *                                     $ref: '#/components/schemas/MarketplaceListing'
 *                                   trendingScore:
 *                                     type: number
 *                                     example: 94.7
 *                                   trendingRank:
 *                                     type: integer
 *                                     example: 5
 *                                   priceChange:
 *                                     type: string
 *                                     example: "+35%"
 *                                   volumeChange:
 *                                     type: string
 *                                     example: "+180%"
 *                                   viewsChange:
 *                                     type: string
 *                                     example: "+220%"
 *                         pagination:
 *                           $ref: '#/components/schemas/PaginationMeta'
 *                         timeframe:
 *                           type: string
 *                           example: "24h"
 *                         trendingStats:
 *                           type: object
 *                           properties:
 *                             totalVolume:
 *                               type: string
 *                               example: "1247.5"
 *                             avgPriceChange:
 *                               type: string
 *                               example: "+12.8%"
 */
// Get trending NFTs in marketplace
router.get(
  '/trending',
  optionalAuth,
  validate({ query: marketplaceSchemas.searchNFTs.query }),
  marketplaceController.getTrendingNFTs
);

/**
 * @swagger
 * /api/v1/marketplace/recent-sales:
 *   get:
 *     summary: 📈 Get Recent Sales Activity
 *     description: |
 *       Get the most recent successful sales on the marketplace.
 *       Perfect for tracking market activity and price trends.
 *       
 *       **Features:**
 *       - Real-time sales activity updates
 *       - Sale price and timestamp information
 *       - Buyer and seller details (if public)
 *       - Transaction hash for blockchain verification
 *       - Filter by collection, price range, time period
 *     tags: [🏪 Marketplace]
 *     security: []
 *     parameters:
 *       - $ref: '#/components/parameters/Page'
 *       - $ref: '#/components/parameters/Limit'
 *       - name: timeframe
 *         in: query
 *         description: Time period for recent sales
 *         schema:
 *           type: string
 *           enum: [1h, 6h, 24h, 7d, 30d]
 *           default: 24h
 *           example: "24h"
 *       - name: collectionId
 *         in: query
 *         description: Filter by specific collection
 *         schema:
 *           type: string
 *           example: "collection_123"
 *       - name: priceMin
 *         in: query
 *         description: Minimum sale price in MATIC
 *         schema:
 *           type: string
 *           example: "1.0"
 *       - name: priceMax
 *         in: query
 *         description: Maximum sale price in MATIC
 *         schema:
 *           type: string
 *           example: "100.0"
 *     responses:
 *       200:
 *         description: Recent sales retrieved successfully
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
 *                         sales:
 *                           type: array
 *                           items:
 *                             type: object
 *                             properties:
 *                               nft:
 *                                 $ref: '#/components/schemas/NFT'
 *                               transaction:
 *                                 $ref: '#/components/schemas/Transaction'
 *                               salePrice:
 *                                 type: string
 *                                 example: "2.5"
 *                               currency:
 *                                 type: string
 *                                 example: "MATIC"
 *                               soldAt:
 *                                 type: string
 *                                 format: date-time
 *                               buyer:
 *                                 type: object
 *                                 properties:
 *                                   id:
 *                                     type: string
 *                                   username:
 *                                     type: string
 *                                   avatar:
 *                                     type: string
 *                               seller:
 *                                 type: object
 *                                 properties:
 *                                   id:
 *                                     type: string
 *                                   username:
 *                                     type: string
 *                                   avatar:
 *                                     type: string
 *                               transactionHash:
 *                                 type: string
 *                                 example: "0xabcd1234..."
 *                               gasUsed:
 *                                 type: string
 *                                 example: "21000"
 *                         pagination:
 *                           $ref: '#/components/schemas/PaginationMeta'
 *                         salesSummary:
 *                           type: object
 *                           properties:
 *                             totalVolume:
 *                               type: string
 *                               example: "847.3"
 *                             totalSales:
 *                               type: integer
 *                               example: 342
 *                             avgSalePrice:
 *                               type: string
 *                               example: "2.48"
 *                             timeframe:
 *                               type: string
 *                               example: "24h"
 */
// Get recent sales
router.get(
  '/recent-sales',
  optionalAuth,
  validate({ query: marketplaceSchemas.searchNFTs.query }),
  marketplaceController.getRecentSales
);

/**
 * @swagger
 * /api/v1/marketplace/stats:
 *   get:
 *     summary: 📊 Get Marketplace Statistics
 *     description: |
 *       Get comprehensive marketplace statistics and key performance indicators.
 *       Essential for understanding market trends and activity levels.
 *       
 *       **Statistics Include:**
 *       - Total volume traded (all-time and recent)
 *       - Total listings and sales count
 *       - Average sale prices and floor prices
 *       - Active users and unique holders
 *       - Top collections by volume
 *       - Price trends and market health indicators
 *     tags: [🏪 Marketplace]
 *     security: []
 *     responses:
 *       200:
 *         description: Marketplace statistics retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       $ref: '#/components/schemas/MarketplaceStats'
 *             examples:
 *               marketplaceStats:
 *                 summary: Comprehensive Marketplace Statistics
 *                 value:
 *                   success: true
 *                   data:
 *                     overview:
 *                       totalVolume: "125847.32"
 *                       totalSales: 8942
 *                       totalListings: 2347
 *                       activeListings: 1893
 *                       avgSalePrice: "14.07"
 *                       floorPrice: "0.01"
 *                       marketCap: "2847291.50"
 *                     activity:
 *                       dailyVolume: "1247.85"
 *                       dailyUsers: 156
 *                       dailySales: 89
 *                       dailyListings: 45
 *                     trends:
 *                       volumeChange24h: "+12.5%"
 *                       salesChange24h: "+8.7%"
 *                       avgPriceChange24h: "+3.2%"
 *                       listingsChange24h: "-2.1%"
 *                     topCollections:
 *                       - name: "Digital Landscapes"
 *                         volume: "8472.50"
 *                         sales: 234
 *                         floorPrice: "2.5"
 *                       - name: "Abstract Arts"
 *                         volume: "6891.25"
 *                         sales: 189
 *                         floorPrice: "1.8"
 *                     userMetrics:
 *                       totalUsers: 4567
 *                       activeTraders: 892
 *                       uniqueHolders: 3421
 *                       newUsers24h: 23
 */
// Get marketplace statistics
router.get(
  '/stats',
  optionalAuth,
  marketplaceController.getMarketplaceStats
);

/**
 * @swagger
 * /api/v1/marketplace/analytics:
 *   get:
 *     summary: 📈 Get Marketplace Analytics
 *     description: |
 *       Get detailed marketplace analytics with historical data and trends.
 *       Perfect for understanding market performance over time.
 *       
 *       **Analytics Include:**
 *       - Volume trends over time periods
 *       - Price movement analysis and charts
 *       - User activity and engagement metrics
 *       - Collection performance rankings
 *       - Market health indicators and predictions
 *       - Seasonal trends and patterns
 *     tags: [🏪 Marketplace]
 *     security: []
 *     parameters:
 *       - name: period
 *         in: query
 *         description: Time period for analytics data
 *         schema:
 *           type: string
 *           enum: [24h, 7d, 30d, 90d, 1y]
 *           default: 30d
 *           example: "30d"
 *       - name: granularity
 *         in: query
 *         description: Data point granularity
 *         schema:
 *           type: string
 *           enum: [hourly, daily, weekly, monthly]
 *           default: daily
 *       - name: metrics
 *         in: query
 *         description: Specific metrics to include
 *         schema:
 *           type: array
 *           items:
 *             type: string
 *             enum: [volume, sales, users, prices, collections]
 *           example: ["volume", "sales", "prices"]
 *     responses:
 *       200:
 *         description: Marketplace analytics retrieved successfully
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
 *                         volumeAnalytics:
 *                           type: object
 *                           properties:
 *                             totalVolume:
 *                               type: string
 *                               example: "12847.32"
 *                             volumeChange:
 *                               type: string
 *                               example: "+23.5%"
 *                             dailyAverage:
 *                               type: string
 *                               example: "428.24"
 *                             chartData:
 *                               type: array
 *                               items:
 *                                 type: object
 *                                 properties:
 *                                   date:
 *                                     type: string
 *                                     format: date
 *                                   volume:
 *                                     type: string
 *                                   sales:
 *                                     type: integer
 *                         priceAnalytics:
 *                           type: object
 *                           properties:
 *                             avgPrice:
 *                               type: string
 *                               example: "14.67"
 *                             priceChange:
 *                               type: string
 *                               example: "+8.2%"
 *                             floorPriceChange:
 *                               type: string
 *                               example: "+12.1%"
 *                             priceDistribution:
 *                               type: object
 *                               properties:
 *                                 under1: 
 *                                   type: integer
 *                                   example: 234
 *                                 between1_10:
 *                                   type: integer
 *                                   example: 456
 *                                 above10:
 *                                   type: integer
 *                                   example: 123
 *                         userAnalytics:
 *                           type: object
 *                           properties:
 *                             activeUsers:
 *                               type: integer
 *                               example: 892
 *                             newUsers:
 *                               type: integer
 *                               example: 156
 *                             returningUsers:
 *                               type: integer
 *                               example: 736
 *                             userGrowthRate:
 *                               type: string
 *                               example: "+18.5%"
 *                         predictions:
 *                           type: object
 *                           properties:
 *                             nextWeekVolume:
 *                               type: string
 *                               example: "3247.82"
 *                             trend:
 *                               type: string
 *                               enum: [bullish, bearish, neutral]
 *                               example: "bullish"
 *                             confidence:
 *                               type: number
 *                               example: 0.78
 */
// Get marketplace analytics
router.get(
  '/analytics',
  optionalAuth,
  validate({
    query: Joi.object({
      period: Joi.string().valid('24h', '7d', '30d', '90d', '1y').default('30d')
    })
  }),
  marketplaceController.getMarketplaceAnalytics
);

/**
 * @swagger
 * /api/v1/marketplace/nfts/{id}/price-history:
 *   get:
 *     summary: 📊 Get NFT Price History
 *     description: |
 *       Get comprehensive price history and trading data for a specific NFT.
 *       Essential for price analysis and investment decisions.
 *       
 *       **Price Data Includes:**
 *       - Historical sale prices with timestamps
 *       - Price trend analysis and charts
 *       - Volume indicators and trading frequency
 *       - Highest and lowest sale prices
 *       - Average holding period
 *       - Price prediction indicators
 *     tags: [🏪 Marketplace]
 *     security: []
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         description: NFT unique identifier
 *         schema:
 *           type: string
 *           example: "nft_123456"
 *       - name: period
 *         in: query
 *         description: Time period for price history
 *         schema:
 *           type: string
 *           enum: [24h, 7d, 30d, 90d, 1y, all]
 *           default: 30d
 *           example: "30d"
 *       - name: includeOffers
 *         in: query
 *         description: Include offer prices in analysis
 *         schema:
 *           type: boolean
 *           default: false
 *     responses:
 *       200:
 *         description: NFT price history retrieved successfully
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
 *                           type: object
 *                           properties:
 *                             id:
 *                               type: string
 *                             name:
 *                               type: string
 *                             imageUrl:
 *                               type: string
 *                             collection:
 *                               type: object
 *                               properties:
 *                                 name:
 *                                   type: string
 *                                 floorPrice:
 *                                   type: string
 *                         priceHistory:
 *                           type: array
 *                           items:
 *                             type: object
 *                             properties:
 *                               price:
 *                                 type: string
 *                                 example: "2.5"
 *                               currency:
 *                                 type: string
 *                                 example: "MATIC"
 *                               timestamp:
 *                                 type: string
 *                                 format: date-time
 *                               transactionType:
 *                                 type: string
 *                                 enum: [sale, offer, auction_win]
 *                                 example: "sale"
 *                               buyer:
 *                                 type: string
 *                                 example: "0xabc...def"
 *                               seller:
 *                                 type: string
 *                                 example: "0x123...456"
 *                               transactionHash:
 *                                 type: string
 *                                 example: "0xabcdef123456..."
 *                         analytics:
 *                           type: object
 *                           properties:
 *                             currentPrice:
 *                               type: string
 *                               example: "3.2"
 *                             highestPrice:
 *                               type: string
 *                               example: "5.8"
 *                             lowestPrice:
 *                               type: string
 *                               example: "0.5"
 *                             avgPrice:
 *                               type: string
 *                               example: "2.67" 
 *                             totalVolume:
 *                               type: string
 *                               example: "18.4"
 *                             totalSales:
 *                               type: integer
 *                               example: 7
 *                             priceChange:
 *                               type: string
 *                               example: "+28.5%"
 *                             volatility:
 *                               type: string
 *                               example: "high"
 *                             avgHoldingPeriod:
 *                               type: string
 *                               example: "45 days"
 *                             lastSaleDate:
 *                               type: string
 *                               format: date-time
 *                         chartData:
 *                           type: array
 *                           items:
 *                             type: object
 *                             properties:
 *                               date:
 *                                 type: string
 *                                 format: date
 *                               price:
 *                                 type: string
 *                               volume:
 *                                 type: string
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
// Get NFT price history
router.get(
  '/nfts/:id/price-history',
  optionalAuth,
  validate({ 
    params: paramSchemas.id,
    query: Joi.object({
      period: Joi.string().valid('24h', '7d', '30d', '90d', '1y').default('30d')
    })
  }),
  marketplaceController.getNFTPriceHistory
);

/**
 * @swagger
 * /api/v1/marketplace/collections/{id}/floor-price:
 *   get:
 *     summary: ⬇️ Get Collection Floor Price
 *     description: |
 *       Get the current floor price and pricing analytics for a specific collection.
 *       Essential for understanding collection value and market positioning.
 *       
 *       **Floor Price Analytics:**
 *       - Current floor price (lowest listing)
 *       - Floor price history and trends
 *       - Price change percentage (24h, 7d, 30d)
 *       - Volume-weighted average price
 *       - Price prediction indicators
 *       - Market depth analysis
 *       
 *       **Features:**
 *       - Real-time floor price updates
 *       - Historical price charts
 *       - Comparison with other collections
 *       - Market sentiment indicators
 *       - Investment insights
 *     tags: [🏪 Marketplace]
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
 *         description: Collection floor price retrieved successfully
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
 *                             totalSupply:
 *                               type: integer
 *                               example: 5000
 *                         floorPrice:
 *                           type: object
 *                           properties:
 *                             current:
 *                               type: string
 *                               example: "0.45"
 *                             currency:
 *                               type: string
 *                               example: "MATIC"
 *                             nftId:
 *                               type: string
 *                               example: "nft_floor_item"
 *                             listedAt:
 *                               type: string
 *                               format: date-time
 *                         priceAnalytics:
 *                           type: object
 *                           properties:
 *                             change24h:
 *                               type: string
 *                               example: "+12.5%"
 *                             change7d:
 *                               type: string
 *                               example: "-3.2%"
 *                             change30d:
 *                               type: string
 *                               example: "+45.8%"
 *                             high24h:
 *                               type: string
 *                               example: "0.52"
 *                             low24h:
 *                               type: string
 *                               example: "0.38"
 *                             avgPrice7d:
 *                               type: string
 *                               example: "0.48"
 *                         marketData:
 *                           type: object
 *                           properties:
 *                             totalVolume24h:
 *                               type: string
 *                               example: "127.3"
 *                             totalSales24h:
 *                               type: integer
 *                               example: 23
 *                             totalListings:
 *                               type: integer
 *                               example: 847
 *                             avgSalePrice:
 *                               type: string
 *                               example: "0.78"
 *                             marketCap:
 *                               type: string
 *                               example: "2250.0"
 *                         nearFloorPrices:
 *                           type: array
 *                           description: Next 5 lowest prices
 *                           items:
 *                             type: object
 *                             properties:
 *                               price:
 *                                 type: string
 *                                 example: "0.46"
 *                               nftId:
 *                                 type: string
 *                               nftName:
 *                                 type: string
 *                         trends:
 *                           type: object
 *                           properties:
 *                             direction:
 *                               type: string
 *                               enum: [up, down, stable]
 *                               example: "up"
 *                             strength:
 *                               type: string 
 *                               enum: [weak, moderate, strong]
 *                               example: "moderate"
 *                             prediction:
 *                               type: string
 *                               example: "Expected to rise 10-15% in next 7 days"
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
// Get collection floor price
router.get(
  '/collections/:id/floor-price',
  optionalAuth,
  validate({ params: paramSchemas.id }),
  marketplaceController.getCollectionFloorPrice
);

/**
 * @swagger
 * /api/v1/marketplace/nfts/{id}/offers:
 *   get:
 *     summary: 💎 Get NFT Offers (Public View)
 *     description: |
 *       Get all offers made on a specific NFT. Public view for transparency.
 *       Useful for understanding NFT demand and price negotiations.
 *       
 *       **Features:**
 *       - All public offers on the NFT
 *       - Filter by offer status
 *       - Sort by amount, date, buyer reputation
 *       - Offer statistics and analytics
 *       - Market demand indicators
 *       - Price negotiation insights
 *       
 *       **Public Information:**
 *       - Offer amounts and currencies
 *       - Offer timestamps and expiration
 *       - Buyer usernames (not wallet addresses)
 *       - Offer status and history
 *       - Statistical aggregations
 *     tags: [🏪 Marketplace]
 *     security: []
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         description: NFT unique identifier
 *         schema:
 *           type: string
 *           example: "nft_123456"
 *       - name: status
 *         in: query
 *         description: Filter by offer status
 *         schema:
 *           type: string
 *           enum: [pending, accepted, rejected, expired]
 *           example: pending
 *     responses:
 *       200:
 *         description: NFT offers retrieved successfully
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
 *                           type: object
 *                           properties:
 *                             id:
 *                               type: string
 *                             name:
 *                               type: string
 *                               example: "Digital Landscape #42"
 *                             imageUrl:
 *                               type: string
 *                             currentPrice:
 *                               type: string
 *                               example: "3.5"
 *                             currency:
 *                               type: string
 *                               example: "MATIC"
 *                             isListed:
 *                               type: boolean
 *                               example: true
 *                         offers:
 *                           type: array
 *                           items:
 *                             type: object
 *                             properties:
 *                               id:
 *                                 type: string
 *                               amount:
 *                                 type: string
 *                                 example: "2.8"
 *                               currency:
 *                                 type: string
 *                                 example: "MATIC"
 *                               status:
 *                                 type: string
 *                                 enum: [pending, accepted, rejected, expired]
 *                                 example: "pending"
 *                               createdAt:
 *                                 type: string
 *                                 format: date-time
 *                               expiresAt:
 *                                 type: string
 *                                 format: date-time
 *                               buyer:
 *                                 type: object
 *                                 properties:
 *                                   username:
 *                                     type: string
 *                                     example: "CryptoCollector"
 *                                   avatar:
 *                                     type: string
 *                                   verified:
 *                                     type: boolean
 *                                     example: true
 *                                   reputation:
 *                                     type: number
 *                                     example: 4.8
 *                               timeRemaining:
 *                                 type: string
 *                                 example: "2 days 14 hours"
 *                               percentageOfListing:
 *                                 type: string
 *                                 example: "80%"
 *                         analytics:
 *                           type: object
 *                           properties:
 *                             totalOffers:
 *                               type: integer
 *                               example: 12
 *                             activeOffers:
 *                               type: integer
 *                               example: 7
 *                             highestOffer:
 *                               type: string
 *                               example: "3.2"
 *                             averageOffer:
 *                               type: string
 *                               example: "2.1"
 *                             offerSpread:
 *                               type: string
 *                               example: "45%"
 *                             demandLevel:
 *                               type: string
 *                               enum: [low, moderate, high, very_high]
 *                               example: "high"
 *                         marketInsights:
 *                           type: object
 *                           properties:
 *                             avgTimeToAccept:
 *                               type: string
 *                               example: "3.2 days"
 *                             acceptanceRate:
 *                               type: string
 *                               example: "23%"
 *                             priceNegotiation:
 *                               type: string
 *                               example: "Most offers 15-25% below listing"
 *                             marketSentiment:
 *                               type: string
 *                               example: "Bullish - increasing offer amounts"
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
// Get offers for specific NFT (public view)
router.get(
  '/nfts/:id/offers',
  optionalAuth,
  validate({ 
    params: paramSchemas.id,
    query: Joi.object({
      status: Joi.string().valid('pending', 'accepted', 'rejected', 'expired').optional()
    })
  }),
  marketplaceController.getNFTOffers
);

// ================================
// AUTHENTICATED ROUTES
// ================================

/**
 * @swagger
 * /api/v1/marketplace/nfts/{id}/list:
 *   post:
 *     summary: 🏷️ List NFT for Sale
 *     description: |
 *       List an NFT for sale on the marketplace with flexible pricing options.
 *       
 *       **Listing Features:**
 *       - Fixed price listings with immediate purchase
 *       - Time-limited listings with auto-expiration
 *       - Multiple currency support (MATIC, ETH, USDC)
 *       - Royalty distribution to creators
 *       - Marketplace fee calculation
 *       - Instant listing approval
 *       
 *       **Requirements:**
 *       - Must own the NFT
 *       - NFT must not be in active auction
 *       - Price must be above minimum threshold
 *     tags: [🏪 Marketplace]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         description: NFT unique identifier to list
 *         schema:
 *           type: string
 *           example: "nft_123456"
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [price, currency]
 *             properties:
 *               price:
 *                 type: string
 *                 description: Listing price
 *                 example: "2.5"
 *               currency:
 *                 type: string
 *                 description: Currency for the listing
 *                 enum: [MATIC, ETH, USDC]
 *                 default: MATIC
 *                 example: "MATIC"
 *               duration:
 *                 type: integer
 *                 description: Listing duration in days (optional, 0 = unlimited)
 *                 minimum: 0
 *                 maximum: 365
 *                 example: 30
 *               isNegotiable:
 *                 type: boolean
 *                 description: Allow offers below listing price
 *                 default: false
 *                 example: true
 *               minimumOffer:
 *                 type: string
 *                 description: Minimum acceptable offer (if negotiable)
 *                 example: "2.0"
 *           examples:
 *             fixedPriceListing:
 *               summary: Fixed Price Listing
 *               value:
 *                 price: "5.0"
 *                 currency: "MATIC"
 *                 duration: 30
 *                 isNegotiable: false
 *             negotiableListing:
 *               summary: Negotiable Price Listing
 *               value:
 *                 price: "10.0"
 *                 currency: "MATIC"
 *                 duration: 60
 *                 isNegotiable: true
 *                 minimumOffer: "8.0"
 *             unlimitedListing:
 *               summary: Unlimited Duration Listing
 *               value:
 *                 price: "1.5"
 *                 currency: "MATIC"
 *                 duration: 0
 *                 isNegotiable: false
 *     responses:
 *       201:
 *         description: NFT listed successfully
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
 *                         listing:
 *                           $ref: '#/components/schemas/MarketplaceListing'
 *                         fees:
 *                           type: object
 *                           properties:
 *                             marketplaceFee:
 *                               type: string
 *                               example: "0.125"
 *                             royaltyFee:
 *                               type: string
 *                               example: "0.25"
 *                             netReceive:
 *                               type: string
 *                               example: "2.125"
 *                         smartContract:
 *                           type: object
 *                           properties:
 *                             transactionHash:
 *                               type: string
 *                               example: "0xabcdef123456..."
 *                             status:
 *                               type: string
 *                               example: "pending"
 *       400:
 *         description: Invalid listing parameters
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               priceError:
 *                 summary: Price below minimum
 *                 value:
 *                   success: false
 *                   error:
 *                     code: "PRICE_TOO_LOW"
 *                     message: "Listing price must be at least 0.01 MATIC"
 *               alreadyListed:
 *                 summary: NFT already listed
 *                 value:
 *                   success: false
 *                   error:
 *                     code: "ALREADY_LISTED"
 *                     message: "This NFT is already listed for sale"
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       403:
 *         description: Not authorized to list this NFT
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               success: false
 *               error:
 *                 code: "NOT_OWNER"
 *                 message: "You must own this NFT to list it for sale"
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
// List NFT for sale
router.post(
  '/nfts/:id/list',
  authenticate,
  validate({
    params: paramSchemas.id,
    body: nftSchemas.listNFT.body
  }),
  marketplaceController.listNFT
);

/**
 * @swagger
 * /api/v1/marketplace/nfts/{id}/unlist:
 *   delete:
 *     summary: 🚫 Remove NFT from Sale
 *     description: |
 *       Remove an NFT from the marketplace (unlist/delist).
 *       Only the NFT owner can unlist their NFT.
 *       
 *       **Features:**
 *       - Instant unlisting from marketplace
 *       - Refunds any active offers (if configured)
 *       - Removes from all marketplace search results
 *       - Updates smart contract state
 *       - Maintains listing history for analytics
 *     tags: [🏪 Marketplace]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         description: NFT unique identifier to unlist
 *         schema:
 *           type: string
 *           example: "nft_123456"
 *     responses:
 *       200:
 *         description: NFT unlisted successfully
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
 *                           type: object
 *                           properties:
 *                             id:
 *                               type: string
 *                             name:
 *                               type: string
 *                             status:
 *                               type: string
 *                               example: "unlisted"
 *                         previousListing:
 *                           type: object
 *                           properties:
 *                             price:
 *                               type: string
 *                               example: "2.5"
 *                             listedDuration:
 *                               type: string
 *                               example: "12 days"
 *                             totalViews:
 *                               type: integer
 *                               example: 247
 *                             totalOffers:
 *                               type: integer
 *                               example: 5
 *                         refundedOffers:
 *                           type: array
 *                           items:
 *                             type: object
 *                             properties:
 *                               offerId:
 *                                 type: string
 *                               amount:
 *                                 type: string
 *                               bidder:
 *                                 type: string
 *                         smartContract:
 *                           type: object
 *                           properties:
 *                             transactionHash:
 *                               type: string
 *                               example: "0xabcdef123456..."
 *                             status:
 *                               type: string
 *                               example: "pending"
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       403:
 *         description: Not authorized to unlist this NFT
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               success: false
 *               error:
 *                 code: "NOT_OWNER"
 *                 message: "You can only unlist NFTs you own"
 *       404:
 *         description: NFT not found or not currently listed
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               notListed:
 *                 summary: NFT not listed
 *                 value:
 *                   success: false
 *                   error:
 *                     code: "NOT_LISTED"
 *                     message: "This NFT is not currently listed for sale"
 *               notFound:
 *                 summary: NFT not found
 *                 value:
 *                   success: false
 *                   error:
 *                     code: "NFT_NOT_FOUND"
 *                     message: "NFT with specified ID does not exist"
 */
// Remove NFT from sale
router.delete(
  '/nfts/:id/unlist',
  authenticate,
  validate({ params: paramSchemas.id }),
  marketplaceController.unlistNFT
);

/**
 * @swagger
 * /api/v1/marketplace/nfts/{id}/price:
 *   put:
 *     summary: 💲 Update Listing Price
 *     description: |
 *       Update the price of an already listed NFT without unlisting and relisting.
 *       Useful for price adjustments based on market conditions.
 *       
 *       **Features:**
 *       - Instant price updates without transaction fees
 *       - Maintains listing history and analytics
 *       - Notifies interested users about price changes
 *       - Automatic offer validation (rejects offers below new price)
 *       - Smart contract price sync
 *     tags: [🏪 Marketplace]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         description: NFT unique identifier to update price
 *         schema:
 *           type: string
 *           example: "nft_123456"
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [price]
 *             properties:
 *               price:
 *                 type: string
 *                 description: New listing price
 *                 example: "3.5"
 *               reason:
 *                 type: string
 *                 description: Optional reason for price change
 *                 maxLength: 200
 *                 example: "Adjusting to current market conditions"
 *           examples:
 *             priceIncrease:
 *               summary: Price Increase
 *               value:
 *                 price: "5.0"
 *                 reason: "High demand, increasing price"
 *             priceDecrease:
 *               summary: Price Decrease
 *               value:
 *                 price: "1.5"
 *                 reason: "Quick sale needed"
 *     responses:
 *       200:
 *         description: Listing price updated successfully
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
 *                         listing:
 *                           type: object
 *                           properties:
 *                             id:
 *                               type: string
 *                             nftId:
 *                               type: string
 *                             previousPrice:
 *                               type: string
 *                               example: "2.5"
 *                             newPrice:
 *                               type: string
 *                               example: "3.5"
 *                             priceChange:
 *                               type: string
 *                               example: "+40%"
 *                             updatedAt:
 *                               type: string
 *                               format: date-time
 *                         notifications:
 *                           type: object
 *                           properties:
 *                             watchersNotified:
 *                               type: integer
 *                               example: 23
 *                             offersAffected:
 *                               type: integer
 *                               example: 3
 *                         smartContract:
 *                           type: object
 *                           properties:
 *                             transactionHash:
 *                               type: string
 *                               example: "0xabcdef123456..."
 *                             status:
 *                               type: string
 *                               example: "pending"
 *       400:
 *         description: Invalid price update
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               invalidPrice:
 *                 summary: Price too low
 *                 value:
 *                   success: false
 *                   error:
 *                     code: "PRICE_TOO_LOW"
 *                     message: "Price must be at least 0.01 MATIC"
 *               samePrice:
 *                 summary: Price unchanged
 *                 value:
 *                   success: false
 *                   error:
 *                     code: "PRICE_UNCHANGED"
 *                     message: "New price must be different from current price"
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       403:
 *         description: Not authorized to update this listing
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               success: false
 *               error:
 *                 code: "NOT_OWNER"
 *                 message: "You can only update the price of your own listings"
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
// Update listing price
router.put(
  '/nfts/:id/price',
  authenticate,
  validate({
    params: paramSchemas.id,
    body: Joi.object({
      price: commonSchemas.price
    })
  }),
  marketplaceController.updateListingPrice
);

/**
 * @swagger
 * /api/v1/marketplace/nfts/{id}/purchase:
 *   post:
 *     summary: 💰 Purchase NFT
 *     description: |
 *       Purchase an NFT that is listed for sale on the marketplace.
 *       
 *       **Purchase Process:**
 *       1. Validate NFT availability and price
 *       2. Process payment via selected method
 *       3. Transfer NFT ownership on blockchain
 *       4. Distribute funds (seller, creator royalties, marketplace fee)
 *       5. Update all records and analytics
 *       
 *       **Payment Methods:**
 *       - 🦊 **Wallet**: Direct crypto payment from connected wallet
 *       - 💳 **Card**: Credit/debit card payment (converted to crypto)
 *       - 🪙 **Crypto**: Other cryptocurrency payment
 *       
 *       **Automatic Processes:**
 *       - Instant NFT transfer to buyer's wallet
 *       - Creator royalty distribution
 *       - Marketplace fee deduction
 *       - Transaction recording on blockchain
 *     tags: [🏪 Marketplace]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         description: NFT unique identifier to purchase
 *         schema:
 *           type: string
 *           example: "nft_123456"
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               paymentMethod:
 *                 type: string
 *                 description: Payment method for purchase
 *                 enum: [wallet, card, crypto]
 *                 default: wallet
 *                 example: "wallet"
 *               paymentToken:
 *                 type: string
 *                 description: Payment token/card token (for card payments)
 *                 example: "tok_1234567890"
 *               transactionHash:
 *                 type: string
 *                 description: Pre-authorized transaction hash (optional)
 *                 example: "0xabcdef123456..."
 *               expectedPrice:
 *                 type: string
 *                 description: Expected price to prevent front-running
 *                 example: "2.5"
 *           examples:
 *             walletPurchase:
 *               summary: Wallet Payment
 *               value:
 *                 paymentMethod: "wallet"
 *                 expectedPrice: "2.5"
 *             cardPurchase:
 *               summary: Card Payment
 *               value:
 *                 paymentMethod: "card"
 *                 paymentToken: "tok_1234567890"
 *                 expectedPrice: "2.5"
 *     responses:
 *       200:
 *         description: NFT purchased successfully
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
 *                         purchase:
 *                           type: object
 *                           properties:
 *                             transactionId:
 *                               type: string
 *                               example: "txn_987654321"
 *                             nft:
 *                               $ref: '#/components/schemas/NFT'
 *                             purchasePrice:
 *                               type: string
 *                               example: "2.5"
 *                             currency:
 *                               type: string
 *                               example: "MATIC"
 *                             buyer:
 *                               type: object
 *                               properties:
 *                                 id:
 *                                   type: string
 *                                 walletAddress:
 *                                   type: string
 *                             seller:
 *                               type: object
 *                               properties:
 *                                 id:
 *                                   type: string
 *                                 username:
 *                                   type: string
 *                                 walletAddress:
 *                                   type: string
 *                         fees:
 *                           type: object
 *                           properties:
 *                             marketplaceFee:
 *                               type: string
 *                               example: "0.125"
 *                             royaltyFee:
 *                               type: string
 *                               example: "0.25"
 *                             totalFees:
 *                               type: string
 *                               example: "0.375"
 *                             sellerReceives:
 *                               type: string
 *                               example: "2.125"
 *                         blockchain:
 *                           type: object
 *                           properties:
 *                             transactionHash:
 *                               type: string
 *                               example: "0xabcdef123456..."
 *                             blockNumber:
 *                               type: integer
 *                               example: 12345678
 *                             gasUsed:
 *                               type: string
 *                               example: "21000"
 *                             confirmations:
 *                               type: integer
 *                               example: 1
 *                         newOwnership:
 *                           type: object
 *                           properties:
 *                             owner:
 *                               type: string
 *                               example: "0xbuyer_wallet_address"
 *                             transferredAt:
 *                               type: string
 *                               format: date-time
 *       400:
 *         description: Purchase validation failed
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               priceChanged:
 *                 summary: Price has changed
 *                 value:
 *                   success: false
 *                   error:
 *                     code: "PRICE_CHANGED"
 *                     message: "NFT price has changed. Current price: 3.0 MATIC"
 *               insufficientFunds:
 *                 summary: Insufficient funds
 *                 value:
 *                   success: false
 *                   error:
 *                     code: "INSUFFICIENT_FUNDS"
 *                     message: "Insufficient balance to complete purchase"
 *               ownNFT:
 *                 summary: Cannot buy own NFT
 *                 value:
 *                   success: false
 *                   error:
 *                     code: "CANNOT_BUY_OWN_NFT"
 *                     message: "You cannot purchase your own NFT"
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       404:
 *         description: NFT not found or not for sale
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               notForSale:
 *                 summary: NFT not for sale
 *                 value:
 *                   success: false
 *                   error:
 *                     code: "NOT_FOR_SALE"
 *                     message: "This NFT is not currently listed for sale"
 *               soldOut:
 *                 summary: NFT already sold
 *                 value:
 *                   success: false
 *                   error:
 *                     code: "ALREADY_SOLD"
 *                     message: "This NFT has already been sold"
 */
// Purchase NFT
router.post(
  '/nfts/:id/purchase',
  authenticate,
  validate({
    params: paramSchemas.id,
    body: Joi.object({
      paymentMethod: Joi.string().valid('wallet', 'card', 'crypto').default('wallet'),
      paymentToken: Joi.string().optional(),
      transactionHash: Joi.string().optional()
    })
  }),
  marketplaceController.purchaseNFT
);

/**
 * @swagger
 * /api/v1/marketplace/nfts/{id}/offers:
 *   post:
 *     summary: 💼 Make Offer on NFT
 *     description: |
 *       Make an offer on an NFT, whether it's listed for sale or not.
 *       Offers allow price negotiation and can lead to accepted sales.
 *       
 *       **Offer Features:**
 *       - Make offers on any NFT (listed or unlisted)
 *       - Time-limited offers with auto-expiration  
 *       - Escrow system holds funds until accepted/rejected
 *       - Automatic notifications to NFT owner
 *       - Counter-offer capabilities
 *       - Bulk offer management
 *       
 *       **Offer Types:**
 *       - 🎯 **Direct Offer**: Specific price offer
 *       - ⏰ **Time-Limited**: Expires after set duration
 *       - 🔄 **Recurring**: Automatically renewed until accepted
 *     tags: [🏪 Marketplace]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         description: NFT unique identifier to make offer on
 *         schema:
 *           type: string
 *           example: "nft_123456"
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [offerAmount, currency]
 *             properties:
 *               offerAmount:
 *                 type: string
 *                 description: Offer amount
 *                 example: "2.0"
 *               currency:
 *                 type: string
 *                 description: Currency for the offer
 *                 enum: [MATIC, ETH, USDC]
 *                 default: MATIC
 *                 example: "MATIC"
 *               expiresIn:
 *                 type: integer
 *                 description: Offer expiration time in hours (0 = no expiration)
 *                 minimum: 0
 *                 maximum: 720
 *                 default: 168
 *                 example: 168
 *               message:
 *                 type: string
 *                 description: Optional message to the seller
 *                 maxLength: 500
 *                 example: "Love this piece! Would be honored to own it."
 *               isPrivate:
 *                 type: boolean
 *                 description: Hide offer from public view
 *                 default: false
 *                 example: false
 *               autoRenew:
 *                 type: boolean
 *                 description: Automatically renew offer when expired
 *                 default: false
 *                 example: false
 *           examples:
 *             standardOffer:
 *               summary: Standard Offer
 *               value:
 *                 offerAmount: "2.0"
 *                 currency: "MATIC"
 *                 expiresIn: 168
 *                 message: "Great artwork! Hope you'll consider my offer."
 *             urgentOffer:
 *               summary: Urgent Short-term Offer
 *               value:
 *                 offerAmount: "5.0"
 *                 currency: "MATIC"
 *                 expiresIn: 24
 *                 message: "Urgent purchase needed. Premium offer for quick sale."
 *             privateOffer:
 *               summary: Private High-value Offer
 *               value:
 *                 offerAmount: "15.0"
 *                 currency: "MATIC"
 *                 expiresIn: 72
 *                 isPrivate: true
 *                 message: "Private collector. Serious offer for immediate transaction."
 *     responses:
 *       201:
 *         description: Offer created successfully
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
 *                         offer:
 *                           $ref: '#/components/schemas/Offer'
 *                         escrow:
 *                           type: object
 *                           properties:
 *                             status:
 *                               type: string
 *                               example: "locked"
 *                             amount:
 *                               type: string
 *                               example: "2.0"
 *                             releaseCondition:
 *                               type: string
 *                               example: "accepted_or_expired"
 *                         notifications:
 *                           type: object
 *                           properties:
 *                             sellerNotified:
 *                               type: boolean
 *                               example: true
 *                             notificationMethod:
 *                               type: array
 *                               items:
 *                                 type: string
 *                               example: ["email", "push", "in_app"]
 *                         expirationDetails:
 *                           type: object
 *                           properties:
 *                             expiresAt:
 *                               type: string
 *                               format: date-time
 *                             timeRemaining:
 *                               type: string
 *                               example: "7 days"
 *                             autoRenew:
 *                               type: boolean
 *                               example: false
 *       400:
 *         description: Invalid offer parameters
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               offerTooLow:
 *                 summary: Offer amount too low
 *                 value:
 *                   success: false
 *                   error:
 *                     code: "OFFER_TOO_LOW"
 *                     message: "Offer must be at least 0.01 MATIC"
 *               ownNFT:
 *                 summary: Cannot offer on own NFT
 *                 value:
 *                   success: false
 *                   error:
 *                     code: "CANNOT_OFFER_OWN_NFT"
 *                     message: "You cannot make offers on your own NFT"
 *               duplicateOffer:
 *                 summary: Duplicate active offer
 *                 value:
 *                   success: false
 *                   error:
 *                     code: "DUPLICATE_OFFER"
 *                     message: "You already have an active offer on this NFT"
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
// Make offer on NFT
router.post(
  '/nfts/:id/offers',
  authenticate,
  validate({
    params: paramSchemas.id,
    body: marketplaceSchemas.makeOffer.body
  }),
  marketplaceController.makeOffer
);

/**
 * @swagger
 * /api/v1/marketplace/offers/{id}/accept:
 *   post:
 *     summary: ✅ Accept Offer
 *     description: |
 *       Accept an offer made on your NFT, completing the sale transaction.
 *       
 *       **Acceptance Process:**
 *       1. Validate offer is still active and funds are escrowed
 *       2. Execute NFT transfer to buyer
 *       3. Release escrowed funds to seller (minus fees)
 *       4. Distribute creator royalties and marketplace fees
 *       5. Update all records and close other pending offers
 *       
 *       **Automatic Actions:**
 *       - NFT ownership transfer
 *       - Fund distribution (seller, creator, marketplace)
 *       - Notification to buyer and other bidders
 *       - Cancellation of other pending offers
 *       - Transaction recording on blockchain
 *     tags: [🏪 Marketplace]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         description: Offer unique identifier to accept
 *         schema:
 *           type: string
 *           example: "offer_123456"
 *     responses:
 *       200:
 *         description: Offer accepted successfully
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
 *                         transaction:
 *                           type: object
 *                           properties:
 *                             transactionId:
 *                               type: string
 *                               example: "txn_987654321"
 *                             type:
 *                               type: string
 *                               example: "offer_accepted"
 *                             completedAt:
 *                               type: string
 *                               format: date-time
 *                         offer:
 *                           type: object
 *                           properties:
 *                             id:
 *                               type: string
 *                             amount:
 *                               type: string
 *                               example: "2.0"
 *                             currency:
 *                               type: string
 *                               example: "MATIC"
 *                             buyer:
 *                               type: object
 *                               properties:
 *                                 id:
 *                                   type: string
 *                                 username:
 *                                   type: string
 *                                 walletAddress:
 *                                   type: string
 *                         nft:
 *                           $ref: '#/components/schemas/NFT'
 *                         payments:
 *                           type: object
 *                           properties:
 *                             sellerReceives:
 *                               type: string
 *                               example: "1.7"
 *                             creatorRoyalty:
 *                               type: string
 *                               example: "0.2"
 *                             marketplaceFee:
 *                               type: string
 *                               example: "0.1"
 *                             totalDistributed:
 *                               type: string
 *                               example: "2.0"
 *                         otherOffers:
 *                           type: object
 *                           properties:
 *                             cancelled:
 *                               type: integer
 *                               example: 4
 *                             refunded:
 *                               type: string
 *                               example: "6.5"
 *                         blockchain:
 *                           type: object
 *                           properties:
 *                             transactionHash:
 *                               type: string
 *                               example: "0xabcdef123456..."
 *                             blockNumber:
 *                               type: integer
 *                               example: 12345678
 *                             gasUsed:
 *                               type: string
 *                               example: "45000"
 *       400:
 *         description: Cannot accept offer
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               offerExpired:
 *                 summary: Offer has expired
 *                 value:
 *                   success: false
 *                   error:
 *                     code: "OFFER_EXPIRED"
 *                     message: "This offer has expired and cannot be accepted"
 *               offerCancelled:
 *                 summary: Offer was cancelled
 *                 value:
 *                   success: false
 *                   error:
 *                     code: "OFFER_CANCELLED"
 *                     message: "This offer has been cancelled by the buyer"
 *               nftSold:
 *                 summary: NFT already sold
 *                 value:
 *                   success: false
 *                   error:
 *                     code: "NFT_ALREADY_SOLD"
 *                     message: "This NFT has already been sold to another buyer"
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       403:
 *         description: Not authorized to accept this offer
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               success: false
 *               error:
 *                 code: "NOT_OWNER"
 *                 message: "You can only accept offers on NFTs you own"
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
// Accept offer
router.post(
  '/offers/:id/accept',
  authenticate,
  validate({ params: paramSchemas.id }),
  marketplaceController.acceptOffer
);

/**
 * @swagger
 * /api/v1/marketplace/offers/{id}/reject:
 *   post:
 *     summary: ❌ Reject Offer
 *     description: |
 *       Reject an offer made on your NFT, declining the proposed sale.
 *       
 *       **Rejection Process:**
 *       - Mark offer as rejected with optional reason
 *       - Release escrowed funds back to buyer
 *       - Send notification to buyer about rejection
 *       - Maintain offer history for analytics
 *       - Allow for counter-offer suggestions
 *       
 *       **Features:**
 *       - Optional rejection reason/message
 *       - Suggest counter-offer price
 *       - Automatic fund release to buyer
 *       - Professional communication tools
 *     tags: [🏪 Marketplace]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         description: Offer unique identifier to reject
 *         schema:
 *           type: string
 *           example: "offer_123456"
 *     requestBody:
 *       required: false
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               reason:
 *                 type: string
 *                 description: Optional reason for rejection
 *                 maxLength: 500
 *                 example: "Thank you for the offer, but I'm looking for a higher price"
 *               counterOfferPrice:
 *                 type: string
 *                 description: Suggested counter-offer price
 *                 example: "3.0"
 *               message:
 *                 type: string
 *                 description: Personal message to the buyer
 *                 maxLength: 300
 *                 example: "I appreciate your interest! Would you consider 3.0 MATIC?"
 *           examples:
 *             simpleRejection:
 *               summary: Simple Rejection
 *               value:
 *                 reason: "Price too low for current market"
 *             counterOffer:
 *               summary: Rejection with Counter-offer
 *               value:
 *                 reason: "Thank you for the offer"
 *                 counterOfferPrice: "3.5"
 *                 message: "I'd be happy to accept 3.5 MATIC if you're interested"
 *             politeDecline:
 *               summary: Polite Decline
 *               value:
 *                 reason: "Not ready to sell at this time"
 *                 message: "Thank you for your interest. I may reconsider in the future."
 *     responses:
 *       200:
 *         description: Offer rejected successfully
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
 *                         offer:
 *                           type: object
 *                           properties:
 *                             id:
 *                               type: string
 *                             status:
 *                               type: string
 *                               example: "rejected"
 *                             amount:
 *                               type: string
 *                               example: "2.0"
 *                             rejectedAt:
 *                               type: string
 *                               format: date-time
 *                             rejectionReason:
 *                               type: string
 *                               example: "Price too low for current market"
 *                         buyer:
 *                           type: object
 *                           properties:
 *                             id:
 *                               type: string
 *                             username:
 *                               type: string
 *                             notified:
 *                               type: boolean
 *                               example: true
 *                         refund:
 *                           type: object
 *                           properties:
 *                             amount:
 *                               type: string
 *                               example: "2.0"
 *                             currency:
 *                               type: string
 *                               example: "MATIC"
 *                             status:
 *                               type: string
 *                               example: "processing"
 *                             transactionHash:
 *                               type: string
 *                               example: "0xrefund123456..."
 *                         counterOffer:
 *                           type: object
 *                           properties:
 *                             suggested:
 *                               type: boolean
 *                               example: true
 *                             suggestedPrice:
 *                               type: string
 *                               example: "3.0"
 *                             message:
 *                               type: string
 *                               example: "Would you consider 3.0 MATIC?"
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       403:
 *         description: Not authorized to reject this offer
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               success: false
 *               error:
 *                 code: "NOT_OWNER"
 *                 message: "You can only reject offers on NFTs you own"
 *       404:
 *         $ref: '#/components/responses/NotFound'
 *       410:
 *         description: Offer already processed
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               alreadyAccepted:
 *                 summary: Offer already accepted
 *                 value:
 *                   success: false
 *                   error:
 *                     code: "OFFER_ALREADY_ACCEPTED"
 *                     message: "This offer has already been accepted"
 *               alreadyRejected:
 *                 summary: Offer already rejected
 *                 value:
 *                   success: false
 *                   error:
 *                     code: "OFFER_ALREADY_REJECTED"
 *                     message: "This offer has already been rejected"
 */
// Reject offer
router.post(
  '/offers/:id/reject',
  authenticate,
  validate({ params: paramSchemas.id }),
  marketplaceController.rejectOffer
);

// ================================
// USER-SPECIFIC ROUTES
// ================================

/**
 * @swagger
 * /api/v1/marketplace/my-offers:
 *   get:
 *     summary: 📋 Get My Offers
 *     description: |
 *       Get all offers made by the authenticated user across all NFTs.
 *       Perfect for tracking offer history and managing active negotiations.
 *       
 *       **Features:**
 *       - Complete offer history with status tracking
 *       - Filter by offer status (active, expired, accepted, rejected)
 *       - Sort by date, amount, NFT name
 *       - Includes NFT details and seller information
 *       - Shows offer expiration times and auto-renewal status
 *       - Real-time status updates
 *       
 *       **Offer Management:**
 *       - Cancel active offers
 *       - Renew expired offers
 *       - View rejection reasons
 *       - Track acceptance notifications
 *     tags: [🏪 Marketplace]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - name: status
 *         in: query
 *         description: Filter by offer status
 *         schema:
 *           type: string
 *           enum: [pending, accepted, rejected, expired]
 *           example: pending
 *     responses:
 *       200:
 *         description: User offers retrieved successfully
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
 *                         offers:
 *                           type: array
 *                           items:
 *                             allOf:
 *                               - $ref: '#/components/schemas/Offer'
 *                               - type: object
 *                                 properties:
 *                                   nft:
 *                                     type: object
 *                                     properties:
 *                                       id:
 *                                         type: string
 *                                       name:
 *                                         type: string
 *                                       imageUrl:
 *                                         type: string
 *                                   seller:
 *                                     type: object
 *                                     properties:
 *                                       id:
 *                                         type: string
 *                                       username:
 *                                         type: string
 *                                       avatar:
 *                                         type: string
 *                         totalOffers:
 *                           type: integer
 *                           example: 24
 *                         activeOffers:
 *                           type: integer
 *                           example: 8
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 */
// Get user's offers (made by user)
router.get(
  '/my-offers',
  authenticate,
  validate({
    query: Joi.object({
      status: Joi.string().valid('pending', 'accepted', 'rejected', 'expired').optional()
    })
  }),
  marketplaceController.getUserOffers
);

/**
 * @swagger
 * /api/v1/marketplace/offers-on-my-nfts:
 *   get:
 *     summary: 💌 Get Offers on My NFTs
 *     description: |
 *       Get all offers made on NFTs owned by the authenticated user.
 *       Essential for sellers to manage incoming offers and negotiations.
 *       
 *       **Features:**
 *       - All offers received on your NFTs
 *       - Filter by offer status and NFT
 *       - Sort by amount, date, NFT popularity
 *       - Bulk accept/reject capabilities
 *       - Offer comparison and analytics
 *       - Buyer verification status
 *       
 *       **Seller Tools:**
 *       - Compare offers side-by-side
 *       - View buyer profiles and history
 *       - Set auto-accept thresholds
 *       - Counter-offer suggestions
 *       - Batch offer management
 *     tags: [🏪 Marketplace]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - name: status
 *         in: query
 *         description: Filter by offer status
 *         schema:
 *           type: string
 *           enum: [pending, accepted, rejected, expired]
 *           example: pending
 *     responses:
 *       200:
 *         description: Offers on user NFTs retrieved successfully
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
 *                         offers:
 *                           type: array
 *                           items:
 *                             allOf:
 *                               - $ref: '#/components/schemas/Offer'
 *                               - type: object
 *                                 properties:
 *                                   nft:
 *                                     type: object
 *                                     properties:
 *                                       id:
 *                                         type: string
 *                                       name:
 *                                         type: string
 *                                       imageUrl:
 *                                         type: string
 *                                   buyer:
 *                                     type: object
 *                                     properties:
 *                                       id:
 *                                         type: string
 *                                       username:
 *                                         type: string
 *                                       avatar:
 *                                         type: string
 *                         totalOffers:
 *                           type: integer
 *                           example: 18
 *                         highestOffer:
 *                           type: string
 *                           example: "4.2"
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 */
// Get offers on user's NFTs
router.get(
  '/offers-on-my-nfts',
  authenticate,
  validate({
    query: Joi.object({
      status: Joi.string().valid('pending', 'accepted', 'rejected', 'expired').optional()
    })
  }),
  marketplaceController.getOffersOnUserNFTs
);

/**
 * @swagger
 * /api/v1/marketplace/my-activity:
 *   get:
 *     summary: 📊 Get My Marketplace Activity
 *     description: |
 *       Get comprehensive marketplace activity history for the authenticated user.
 *       Complete overview of all buying, selling, and trading activities.
 *       
 *       **Activity Types:**
 *       - 💰 **Purchases**: NFTs bought from marketplace
 *       - 🏷️ **Sales**: NFTs sold to other users
 *       - 📝 **Listings**: NFTs listed for sale
 *       - 💼 **Offers**: Offers made and received
 *       - ⚡ **Actions**: Accept/reject activities
 *       
 *       **Features:**
 *       - Chronological activity feed
 *       - Filter by activity type and date range
 *       - Financial summaries and profit/loss tracking
 *       - Transaction verification links
 *       - Export capabilities for tax reporting
 *     tags: [🏪 Marketplace]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - $ref: '#/components/parameters/Page'
 *       - $ref: '#/components/parameters/Limit'
 *       - name: type
 *         in: query
 *         description: Filter by activity type
 *         schema:
 *           type: string
 *           enum: [list, unlist, buy, sell, make_offer, accept_offer, reject_offer]
 *           example: sell
 *     responses:
 *       200:
 *         description: User marketplace activity retrieved successfully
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
 *                                 enum: [list, unlist, buy, sell, make_offer, accept_offer, reject_offer]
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
 *                                   imageUrl:
 *                                     type: string
 *                               amount:
 *                                 type: string
 *                                 example: "2.5"
 *                               transactionHash:
 *                                 type: string
 *                                 example: "0xabcdef123456..."
 *                         totalActivities:
 *                           type: integer
 *                           example: 127
 *                         totalVolume:
 *                           type: string
 *                           example: "68.2"
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 */
// Get user's marketplace activity
router.get(
  '/my-activity',
  authenticate,
  validate({
    query: Joi.object({
      page: Joi.number().integer().min(1).default(1),
      limit: Joi.number().integer().min(1).max(100).default(20),
      type: Joi.string().valid('list', 'unlist', 'buy', 'sell', 'make_offer', 'accept_offer', 'reject_offer').optional()
    })
  }),
  marketplaceController.getUserMarketplaceActivity
);

// ================================
// BULK OPERATIONS (Future enhancement)
// ================================

// Bulk list NFTs
// router.post(
//   '/nfts/bulk-list',
//   authenticate,
//   validate({
//     body: Joi.object({
//       listings: Joi.array().items(
//         Joi.object({
//           nftId: commonSchemas.id,
//           price: commonSchemas.price,
//           currency: Joi.string().valid('MATIC', 'ETH', 'USDC').default('MATIC'),
//           duration: Joi.number().integer().min(1).max(30).optional()
//         })
//       ).min(1).max(50).required()
//     })
//   }),
//   marketplaceController.bulkListNFTs
// );

// Bulk unlist NFTs
// router.post(
//   '/nfts/bulk-unlist',
//   authenticate,
//   validate({
//     body: Joi.object({
//       nftIds: Joi.array().items(commonSchemas.id).min(1).max(50).required()
//     })
//   }),
//   marketplaceController.bulkUnlistNFTs
// );

// ================================
// ADVANCED MARKETPLACE FEATURES
// ================================

// Set up automatic repricing (future)
// router.post(
//   '/nfts/:id/auto-reprice',
//   authenticate,
//   validate({
//     params: paramSchemas.id,
//     body: Joi.object({
//       enabled: Joi.boolean().required(),
//       strategy: Joi.string().valid('floor_based', 'demand_based', 'time_based').required(),
//       minPrice: commonSchemas.price,
//       maxPrice: commonSchemas.price,
//       adjustmentPercentage: Joi.number().min(-50).max(50).required()
//     })
//   }),
//   marketplaceController.setupAutoRepricing
// );

// Bundle NFTs for sale (future)
// router.post(
//   '/bundles',
//   authenticate,
//   requireNFTCreator,
//   validate({
//     body: Joi.object({
//       name: Joi.string().min(1).max(100).required(),
//       description: Joi.string().max(500).optional(),
//       nftIds: Joi.array().items(commonSchemas.id).min(2).max(20).required(),
//       bundlePrice: commonSchemas.price,
//       discount: Joi.number().min(0).max(50).optional()
//     })
//   }),
//   marketplaceController.createNFTBundle
// );

// ================================
// ADMIN ROUTES (Future enhancement)
// ================================

// Get all marketplace transactions (admin only)
// router.get(
//   '/admin/transactions',
//   authenticate,
//   requireSuperAdmin,
//   validate({
//     query: Joi.object({
//       page: Joi.number().integer().min(1).default(1),
//       limit: Joi.number().integer().min(1).max(100).default(50),
//       status: Joi.string().valid('pending', 'completed', 'failed', 'cancelled').optional(),
//       fromDate: Joi.date().iso().optional(),
//       toDate: Joi.date().iso().optional()
//     })
//   }),
//   marketplaceController.getAdminTransactions
// );

// Flag suspicious activity (admin only)
// router.post(
//   '/admin/flag/:id',
//   authenticate,
//   requireSuperAdmin,
//   validate({
//     params: paramSchemas.id,
//     body: Joi.object({
//       reason: Joi.string().required(),
//       severity: Joi.string().valid('low', 'medium', 'high', 'critical').required()
//     })
//   }),
//   marketplaceController.flagSuspiciousActivity
// );

export default router;