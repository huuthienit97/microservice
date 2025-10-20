/**
 * @swagger
 * tags:
 *   name: ⚡ Auctions
 *   description: Real-time auction system with bidding operations
 */

// Auction Routes - API endpoints for auction operations
import { Router } from 'express';
import auctionController from '../controllers/auction.controller';
import { authenticate, optionalAuth, requireNFTCreator, requireOwnershipOrAdmin, requireSuperAdmin } from '../middleware/auth.middleware';
import { validate, paramSchemas, auctionSchemas, marketplaceSchemas, commonSchemas } from '../middleware/validation.middleware';
import Joi from 'joi';

const router = Router();

// ================================
// PUBLIC ROUTES (No authentication required)
// ================================

/**
 * @swagger
 * /api/v1/auctions/search:
 *   get:
 *     summary: 🔍 Search Auctions
 *     description: |
 *       Advanced auction search with comprehensive filtering options.
 *       Perfect for discovering active auctions and bidding opportunities.
 *       
 *       **Search Features:**
 *       - Filter by auction type (English, Dutch, Reserve)
 *       - Price range and bid count filtering
 *       - Time-based filters (ending soon, recently started)
 *       - Media type and collection filtering
 *     tags: [⚡ Auctions]
 *     security: []
 *     parameters:
 *       - $ref: '#/components/parameters/Page'
 *       - $ref: '#/components/parameters/Limit'
 *       - name: q
 *         in: query
 *         description: Search query for auction title and description
 *         schema:
 *           type: string
 *           example: "digital art auction"
 *       - name: auctionType
 *         in: query
 *         description: Filter by auction type
 *         schema:
 *           type: string
 *           enum: [english, dutch, reserve]
 *           example: "english"
 *       - name: status
 *         in: query
 *         description: Filter by auction status
 *         schema:
 *           type: string
 *           enum: [active, ending_soon, completed, cancelled]
 *           example: "active"
 *       - name: priceMin
 *         in: query
 *         description: Minimum current bid in MATIC
 *         schema:
 *           type: string
 *           example: "0.5"
 *       - name: priceMax
 *         in: query
 *         description: Maximum current bid in MATIC
 *         schema:
 *           type: string
 *           example: "100.0"
 *     responses:
 *       200:
 *         description: Auction search results retrieved successfully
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
 *                         auctions:
 *                           type: array
 *                           items:
 *                             $ref: '#/components/schemas/Auction'
 *                         pagination:
 *                           $ref: '#/components/schemas/PaginationMeta'
 *                         totalResults:
 *                           type: integer
 *                           example: 156
 */
// Search auctions
router.get(
  '/search',
  optionalAuth,
  validate({ query: marketplaceSchemas.searchNFTs.query }),
  auctionController.searchAuctions
);

/**
 * @swagger
 * /api/v1/auctions/active:
 *   get:
 *     summary: 🔥 Get Active Auctions
 *     description: |
 *       Get all currently active auctions with real-time bidding data.
 *       Perfect for discovering live bidding opportunities.
 *       
 *       **Features:**
 *       - Real-time auction status updates
 *       - Current bid information and bid count
 *       - Time remaining calculations
 *       - Auto-refresh compatibility
 *     tags: [⚡ Auctions]
 *     security: []
 *     parameters:
 *       - $ref: '#/components/parameters/Page'
 *       - $ref: '#/components/parameters/Limit'
 *       - name: sortBy
 *         in: query
 *         description: Sort active auctions by
 *         schema:
 *           type: string
 *           enum: [endTime, currentBid, bidCount, startTime]
 *           default: endTime
 *           example: "endTime"
 *       - name: timeframe
 *         in: query
 *         description: Filter by ending timeframe
 *         schema:
 *           type: string
 *           enum: [1h, 6h, 24h, 7d]
 *           example: "24h"
 *     responses:
 *       200:
 *         description: Active auctions retrieved successfully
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
 *                         auctions:
 *                           type: array
 *                           items:
 *                             allOf:
 *                               - $ref: '#/components/schemas/Auction'
 *                               - type: object
 *                                 properties:
 *                                   timeRemaining:
 *                                     type: string
 *                                     example: "2h 35m 12s"
 *                                   isEndingSoon:
 *                                     type: boolean
 *                                     example: true
 *                         pagination:
 *                           $ref: '#/components/schemas/PaginationMeta'
 *                         totalActive:
 *                           type: integer
 *                           example: 247
 */
// Get active auctions
router.get(
  '/active',
  optionalAuth,
  validate({ query: marketplaceSchemas.searchNFTs.query }),
  auctionController.getActiveAuctions
);

/**
 * @swagger
 * /api/v1/auctions/ending-soon:
 *   get:
 *     summary: ⏰ Get Auctions Ending Soon
 *     description: |
 *       Get auctions that are ending within a specified timeframe.
 *       Perfect for last-minute bidding opportunities and urgent notifications.
 *       
 *       **Features:**
 *       - Configurable time thresholds (1h, 6h, 24h)
 *       - Real-time countdown timers
 *       - Priority sorting by end time
 *       - Current bid vs reserve price indicators
 *       - Bid competition analysis
 *       - Auto-refresh recommendations
 *       
 *       **Use Cases:**
 *       - Last-minute bidding strategies
 *       - Sniping opportunities
 *       - Portfolio monitoring alerts
 *       - Market timing analysis
 *     tags: [⚡ Auctions]
 *     security: []
 *     parameters:
 *       - name: limit
 *         in: query
 *         description: Number of auctions to return
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 50
 *           default: 10
 *           example: 20
 *     responses:
 *       200:
 *         description: Ending soon auctions retrieved successfully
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
 *                         auctions:
 *                           type: array
 *                           items:
 *                             allOf:
 *                               - $ref: '#/components/schemas/Auction'
 *                               - type: object
 *                                 properties:
 *                                   urgency:
 *                                     type: object
 *                                     properties:
 *                                       timeRemaining:
 *                                         type: string
 *                                         example: "2 hours 34 minutes"
 *                                       urgencyLevel:
 *                                         type: string
 *                                         enum: [low, medium, high, critical]
 *                                         example: "high"
 *                                   bidding:
 *                                     type: object
 *                                     properties:
 *                                       isCompetitive:
 *                                         type: boolean
 *                                         example: true
 *                                       bidVelocity:
 *                                         type: string
 *                                         example: "3 bids/hour"
 *                         total:
 *                           type: integer
 *                           example: 15
 */
// Get ending soon auctions
router.get(
  '/ending-soon',
  optionalAuth,
  validate({ 
    query: Joi.object({
      limit: Joi.number().integer().min(1).max(50).default(10)
    })
  }),
  auctionController.getEndingSoonAuctions
);

/**
 * @swagger
 * /api/v1/auctions/type/{type}:
 *   get:
 *     summary: 🎯 Get Auctions by Type
 *     description: |
 *       Get auctions filtered by specific auction type mechanism.
 *       Perfect for understanding different auction strategies and bidding patterns.
 *       
 *       **Auction Types:**
 *       - 🏴 **English**: Traditional ascending bid auctions (most common)
 *       - 🔻 **Dutch**: Descending price auctions (price drops over time)
 *       - 💎 **Reserve**: Auctions with minimum reserve price protection
 *       
 *       **Type-Specific Features:**
 *       - English: Real-time bidding, bid increments, snipe protection
 *       - Dutch: Price decay curves, optimal timing strategies
 *       - Reserve: Hidden vs public reserves, reserve met indicators
 *     tags: [⚡ Auctions]
 *     security: []
 *     parameters:
 *       - name: type
 *         in: path
 *         required: true
 *         description: Auction type to filter by
 *         schema:
 *           type: string
 *           enum: [english, dutch, reserve]
 *           example: "english"
 *       - $ref: '#/components/parameters/Page'
 *       - $ref: '#/components/parameters/Limit'
 *       - name: status
 *         in: query
 *         description: Filter by auction status
 *         schema:
 *           type: string
 *           enum: [active, completed, cancelled]
 *           default: active
 *           example: active
 *     responses:
 *       200:
 *         description: Auctions by type retrieved successfully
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
 *                         auctions:
 *                           type: array
 *                           items:
 *                             allOf:
 *                               - $ref: '#/components/schemas/Auction'
 *                               - type: object
 *                                 properties:
 *                                   typeSpecific:
 *                                     type: object
 *                                     properties:
 *                                       mechanism:
 *                                         type: string
 *                                         example: "english"
 *                                       bidIncrement:
 *                                         type: string
 *                                         example: "0.1"
 *                                       reservePrice:
 *                                         type: string
 *                                         example: "2.0"
 *                                       priceDecayRate:
 *                                         type: string
 *                                         example: "5% per hour"
 *                         pagination:
 *                           $ref: '#/components/schemas/PaginationMeta'
 *                         typeStats:
 *                           type: object
 *                           properties:
 *                             auctionType:
 *                               type: string
 *                               example: "english"
 *                             totalActive:
 *                               type: integer
 *                               example: 127
 *                             avgCurrentBid:
 *                               type: string
 *                               example: "2.34"
 *                             successRate:
 *                               type: string
 *                               example: "78%"
 *       400:
 *         description: Invalid auction type
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               success: false
 *               error:
 *                 code: "INVALID_AUCTION_TYPE"
 *                 message: "Auction type must be: english, dutch, or reserve"
 */
// Get auctions by type (english, dutch, reserve)
router.get(
  '/type/:type',
  optionalAuth,
  validate({ 
    params: Joi.object({
      type: Joi.string().valid('english', 'dutch', 'reserve').required()
    }),
    query: marketplaceSchemas.searchNFTs.query 
  }),
  auctionController.getAuctionsByType
);

/**
 * @swagger
 * /api/v1/auctions/{id}:
 *   get:
 *     summary: 🎪 Get Single Auction Details
 *     description: |
 *       Get comprehensive details of a specific auction including bid history.
 *       Perfect for detailed auction analysis and bidding decisions.
 *       
 *       **Auction Details Include:**
 *       - Complete auction information and current status
 *       - Real-time bid history with timestamps
 *       - Bidder information (usernames, not addresses)
 *       - NFT details, media, and metadata
 *       - Time remaining and urgency indicators
 *       - Reserve price status and bidding analytics
 *       
 *       **Features:**
 *       - Real-time updates compatible
 *       - Bid pattern analysis
 *       - Competition level assessment
 *       - Historical price progression
 *       - Bidding recommendations
 *     tags: [⚡ Auctions]
 *     security: []
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         description: Auction unique identifier
 *         schema:
 *           type: string
 *           example: "auction_123456"
 *     responses:
 *       200:
 *         description: Auction details retrieved successfully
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
 *                         auction:
 *                           allOf:
 *                             - $ref: '#/components/schemas/Auction'
 *                             - type: object
 *                               properties:
 *                                 nft:
 *                                   $ref: '#/components/schemas/NFT'
 *                                 seller:
 *                                   type: object
 *                                   properties:
 *                                     id:
 *                                       type: string
 *                                     username:
 *                                       type: string
 *                                     avatar:
 *                                       type: string
 *                                     verified:
 *                                       type: boolean
 *                                 timing:
 *                                   type: object
 *                                   properties:
 *                                     timeRemaining:
 *                                       type: string
 *                                       example: "1 day 14 hours 32 minutes"
 *                                     endTimeFormatted:
 *                                       type: string
 *                                       example: "Dec 25, 2024 at 3:45 PM UTC"
 *                                     urgencyLevel:
 *                                       type: string
 *                                       enum: [low, medium, high, critical]
 *                                       example: "medium"
 *                         bids:
 *                           type: array
 *                           description: Complete bid history (latest first)
 *                           items:
 *                             $ref: '#/components/schemas/Bid'
 *                         analytics:
 *                           type: object
 *                           properties:
 *                             bidCount:
 *                               type: integer
 *                               example: 12
 *                             uniqueBidders:
 *                               type: integer
 *                               example: 8
 *                             avgBidIncrease:
 *                               type: string
 *                               example: "12.5%"
 *                             competitionLevel:
 *                               type: string
 *                               enum: [low, moderate, high, intense]
 *                               example: "high"
 *                             bidVelocity:
 *                               type: string
 *                               example: "2.3 bids/hour"
 *                             priceProgression:
 *                               type: string
 *                               example: "+185% from starting price"
 *                         recommendations:
 *                           type: object
 *                           properties:
 *                             suggestedBid:
 *                               type: string
 *                               example: "2.8"
 *                             bidStrategy:
 *                               type: string
 *                               example: "Consider bidding early due to high competition"
 *                             sniping:
 *                               type: object
 *                               properties:
 *                                 recommended:
 *                                   type: boolean
 *                                   example: true
 *                                 optimalTime:
 *                                   type: string
 *                                   example: "Last 2 minutes"
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
// Get single auction with bids
router.get(
  '/:id',
  optionalAuth,
  validate({ params: paramSchemas.id }),
  auctionController.getAuction
);

// Get auction bid history
router.get(
  '/:id/bids',
  optionalAuth,
  validate({ 
    params: paramSchemas.id,
    query: Joi.object({
      page: Joi.number().integer().min(1).default(1),
      limit: Joi.number().integer().min(1).max(100).default(20)
    })
  }),
  auctionController.getAuctionBidHistory
);

/**
 * @swagger
 * /api/v1/auctions/{id}/live:
 *   get:
 *     summary: 🔴 Get Live Auction Updates
 *     description: |
 *       Get real-time auction updates for live bidding interface.
 *       Perfect for implementing real-time bidding and auction monitoring.
 *       
 *       **Real-time Features:**
 *       - Current bid updates every few seconds
 *       - New bid notifications and alerts
 *       - Time remaining countdown (precise to seconds)
 *       - Bidder activity and competition level
 *       - Reserve price status changes
 *       - Auto-extension notifications
 *       
 *       **Use Cases:**
 *       - Live bidding interfaces
 *       - Real-time auction monitoring
 *       - Competition analysis
 *       - Snipe detection systems
 *       - Auto-refresh dashboards
 *       
 *       **Performance Notes:**
 *       - Optimized for frequent polling (every 5-10 seconds)
 *       - Lightweight response payload
 *       - WebSocket compatibility ready
 *     tags: [⚡ Auctions]
 *     security: []
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         description: Auction unique identifier
 *         schema:
 *           type: string
 *           example: "auction_123456"
 *     responses:
 *       200:
 *         description: Live auction data retrieved successfully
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
 *                         auction:
 *                           type: object
 *                           properties:
 *                             id:
 *                               type: string
 *                             status:
 *                               type: string
 *                               enum: [active, ending_soon, completed, cancelled]
 *                               example: "active"
 *                             endTime:
 *                               type: string
 *                               format: date-time
 *                             timeRemaining:
 *                               type: object
 *                               properties:
 *                                 total:
 *                                   type: integer
 *                                   description: Seconds remaining
 *                                   example: 7265
 *                                 formatted:
 *                                   type: string
 *                                   example: "2h 1m 5s"
 *                                 urgency:
 *                                   type: string
 *                                   enum: [normal, ending_soon, critical]
 *                                   example: "normal"
 *                         currentBid:
 *                           type: object
 *                           properties:
 *                             amount:
 *                               type: string
 *                               example: "2.8"
 *                             currency:
 *                               type: string
 *                               example: "MATIC"
 *                             bidder:
 *                               type: object
 *                               properties:
 *                                 username:
 *                                   type: string
 *                                   example: "CryptoCollector"
 *                                 isYou:
 *                                   type: boolean
 *                                   example: false
 *                             timestamp:
 *                               type: string
 *                               format: date-time
 *                         bidActivity:
 *                           type: object
 *                           properties:
 *                             totalBids:
 *                               type: integer
 *                               example: 15
 *                             uniqueBidders:
 *                               type: integer
 *                               example: 8
 *                             recentBids:
 *                               type: integer
 *                               description: Bids in last 10 minutes
 *                               example: 3
 *                             competitionLevel:
 *                               type: string
 *                               enum: [low, moderate, high, intense]
 *                               example: "high"
 *                         nextBid:
 *                           type: object
 *                           properties:
 *                             minimumBid:
 *                               type: string
 *                               example: "2.9"
 *                             suggestedBid:
 *                               type: string
 *                               example: "3.0"
 *                             increment:
 *                               type: string
 *                               example: "0.1"
 *                         serverTime:
 *                           type: string
 *                           format: date-time
 *                           description: Server timestamp for sync
 *                         updateInterval:
 *                           type: integer
 *                           description: Recommended polling interval (seconds)
 *                           example: 5
 *       404:
 *         $ref: '#/components/responses/NotFound'
 *       410:
 *         description: Auction has ended
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               success: false
 *               error:
 *                 code: "AUCTION_ENDED"
 *                 message: "This auction has ended"
 */
// Get live auction updates (for real-time bidding)
router.get(
  '/:id/live',
  optionalAuth,
  validate({ params: paramSchemas.id }),
  auctionController.getLiveAuctionUpdates
);

/**
 * @swagger
 * /api/v1/auctions/stats/overview:
 *   get:
 *     summary: 📊 Get Auction Statistics Overview
 *     description: |
 *       Get comprehensive auction marketplace statistics and analytics.
 *       Perfect for understanding auction market trends and performance.
 *       
 *       **Statistics Include:**
 *       - Total auction volume and counts
 *       - Success rates by auction type
 *       - Average sale prices and bid patterns
 *       - Time-based analytics (daily, weekly, monthly)
 *       - Top performing collections and users
 *       - Market health indicators
 *       
 *       **Business Intelligence:**
 *       - Revenue and fee analysis
 *       - User engagement metrics
 *       - Auction completion rates
 *       - Popular auction types and trends
 *       - Seasonal patterns and forecasts
 *     tags: [⚡ Auctions]
 *     security: []
 *     responses:
 *       200:
 *         description: Auction statistics retrieved successfully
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
 *                         overview:
 *                           type: object
 *                           properties:
 *                             totalAuctions:
 *                               type: integer
 *                               example: 2847
 *                             activeAuctions:
 *                               type: integer
 *                               example: 234
 *                             completedAuctions:
 *                               type: integer
 *                               example: 2456
 *                             totalVolume:
 *                               type: string
 *                               example: "45892.7"
 *                             totalBids:
 *                               type: integer
 *                               example: 18943
 *                         performance:
 *                           type: object
 *                           properties:
 *                             successRate:
 *                               type: string
 *                               example: "86.3%"
 *                             avgAuctionDuration:
 *                               type: string
 *                               example: "2.4 days"    
 *                             avgBidsPerAuction:
 *                               type: number
 *                               example: 7.7
 *                             avgSalePrice:
 *                               type: string
 *                               example: "18.67"
 *                         auctionTypes:
 *                           type: object
 *                           properties:
 *                             english:
 *                               type: object
 *                               properties:
 *                                 count:
 *                                   type: integer
 *                                   example: 2134
 *                                 volume:
 *                                   type: string
 *                                   example: "38547.2"
 *                                 successRate:
 *                                   type: string
 *                                   example: "89.1%"
 *                             dutch:
 *                               type: object
 *                               properties:
 *                                 count:
 *                                   type: integer
 *                                   example: 456
 *                                 volume:
 *                                   type: string
 *                                   example: "5234.8"
 *                                 successRate:
 *                                   type: string
 *                                   example: "76.4%"
 *                             reserve:
 *                               type: object
 *                               properties:
 *                                 count:
 *                                   type: integer
 *                                   example: 257
 *                                 volume:
 *                                   type: string
 *                                   example: "2110.7"
 *                                 reserveMetRate:
 *                                   type: string
 *                                   example: "68.9%"
 *                         marketHealth:
 *                           type: object
 *                           properties:
 *                             trend:
 *                               type: string
 *                               enum: [bullish, bearish, stable]
 *                               example: "bullish"
 *                             volatility:
 *                               type: string
 *                               enum: [low, moderate, high]
 *                               example: "moderate"
 *                             liquidityScore:
 *                               type: number
 *                               example: 8.4
 *                             participationRate:
 *                               type: string
 *                               example: "12.3%"
 */
// Get auction statistics
router.get(
  '/stats/overview',
  optionalAuth,
  auctionController.getAuctionStats
);

/**
 * @swagger
 * /api/v1/auctions/analytics/overview:
 *   get:
 *     summary: 📈 Get Auction Analytics Overview
 *     description: |
 *       Get detailed auction analytics with historical trends and predictions.
 *       Perfect for advanced market analysis and investment decisions.
 *       
 *       **Analytics Features:**
 *       - Historical price trends and patterns
 *       - Bidding behavior analysis
 *       - Seasonal auction performance
 *       - Success rate predictions
 *       - Market sentiment indicators
 *       - ROI analysis for different strategies
 *       
 *       **Time Periods:**
 *       - 24h: Real-time market pulse
 *       - 7d: Weekly trends and cycles
 *       - 30d: Monthly performance analysis
 *       - 90d: Quarterly market insights
 *       - 1y: Annual trends and forecasting
 *       
 *       **Advanced Insights:**
 *       - Optimal auction timing recommendations
 *       - Price point effectiveness analysis
 *       - Competition level forecasting
 *       - Market opportunity identification
 *     tags: [⚡ Auctions]
 *     security: []
 *     parameters:
 *       - name: period
 *         in: query
 *         description: Time period for analytics
 *         schema:
 *           type: string
 *           enum: [24h, 7d, 30d, 90d, 1y]
 *           default: 30d
 *           example: "30d"
 *     responses:
 *       200:
 *         description: Auction analytics retrieved successfully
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
 *                             avgSalePrice:
 *                               type: string
 *                               example: "18.67"
 *                             priceIncrease:
 *                               type: string
 *                               example: "+23.4%"
 *                             highestSale:
 *                               type: string
 *                               example: "145.6"
 *                             priceVolatility:
 *                               type: string
 *                               example: "moderate"
 *                             chartData:
 *                               type: array
 *                               items:
 *                                 type: object
 *                                 properties:
 *                                   date:
 *                                     type: string
 *                                     format: date
 *                                   avgPrice:
 *                                     type: string
 *                                   volume:
 *                                     type: string
 *                                   sales:
 *                                     type: integer
 *                         biddingAnalytics:
 *                           type: object
 *                           properties:
 *                             avgBidsPerAuction:
 *                               type: number
 *                               example: 7.8
 *                             avgBidIncrease:
 *                               type: string
 *                               example: "15.2%"
 *                             competitiveAuctions:
 *                               type: string
 *                               example: "68%"
 *                             snipingRate:
 *                               type: string
 *                               example: "23%"
 *                             optimalBidTiming:
 *                               type: string
 *                               example: "Last 2 hours"
 *                         marketSentiment:
 *                           type: object
 *                           properties:
 *                             overall:
 *                               type: string
 *                               enum: [very_bullish, bullish, neutral, bearish, very_bearish]
 *                               example: "bullish"
 *                             confidence:
 *                               type: number
 *                               example: 0.78
 *                             trendDirection:
 *                               type: string
 *                               enum: [up, down, stable]
 *                               example: "up"
 *                             keyIndicators:
 *                               type: array
 *                               items:
 *                                 type: string
 *                               example: ["Increasing bid counts", "Higher completion rates", "Premium pricing"]
 *                         recommendations:
 *                           type: object
 *                           properties:
 *                             optimalAuctionType:
 *                               type: string
 *                               example: "english"
 *                             suggestedDuration:
 *                               type: string
 *                               example: "3-5 days"
 *                             bestListingTime:
 *                               type: string
 *                               example: "Tuesday 2-4 PM UTC"
 *                             startPriceStrategy:
 *                               type: string
 *                               example: "Start 20-30% below expected sale price"
 *                             reservePriceAdvice:
 *                               type: string
 *                               example: "Set reserve at 70% of target price"
 *                         forecasting:
 *                           type: object
 *                           properties:
 *                             nextPeriodPrediction:
 *                               type: object
 *                               properties:
 *                                 expectedVolume:
 *                                   type: string
 *                                   example: "15,234.5"
 *                                 expectedSales:
 *                                   type: integer
 *                                   example: 456
 *                                 confidenceLevel:
 *                                   type: string
 *                                   example: "high"
 *                             marketOpportunities:
 *                               type: array
 *                               items:
 *                                 type: string
 *                               example: ["Digital art trending up", "Gaming NFTs showing strong demand"]
 */
// Get auction analytics
router.get(
  '/analytics/overview',
  optionalAuth,
  validate({
    query: Joi.object({
      period: Joi.string().valid('24h', '7d', '30d', '90d', '1y').default('30d')
    })
  }),
  auctionController.getAuctionAnalytics
);

// Get NFT auction history
router.get(
  '/nft/:id/history',
  optionalAuth,
  validate({ params: paramSchemas.id }),
  auctionController.getNFTAuctionHistory
);

// ================================
// AUTHENTICATED ROUTES
// ================================

/**
 * @swagger
 * /api/v1/auctions:
 *   post:
 *     summary: ⚡ Create New Auction
 *     description: |
 *       Create a new auction for an NFT with comprehensive auction settings.
 *       
 *       **Auction Types:**
 *       - 🏴 **English Auction**: Traditional bidding - highest bid wins
 *       - 🇳🇱 **Dutch Auction**: Price decreases over time until someone buys
 *       - 💎 **Reserve Auction**: Minimum reserve price must be met
 *       
 *       **Features:**
 *       - Flexible duration (1 hour to 7 days)
 *       - Auto-extension when bid received in last 10 minutes
 *       - Real-time bid notifications
 *       - Automatic settlement on completion
 *     tags: [⚡ Auctions]
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/CreateAuctionRequest'
 *           examples:
 *             englishAuction:
 *               summary: English Auction (Traditional)
 *               value:
 *                 nftId: "nft_123456"
 *                 auctionType: "english"
 *                 startPrice: "0.1"
 *                 reservePrice: "1.0"
 *                 duration: 72
 *                 title: "Rare Digital Art Auction"
 *                 description: "Bidding starts at 0.1 MATIC with 1.0 MATIC reserve"
 *             dutchAuction:
 *               summary: Dutch Auction (Decreasing Price)
 *               value:
 *                 nftId: "nft_789012"
 *                 auctionType: "dutch"
 *                 startPrice: "5.0"
 *                 endPrice: "0.5"
 *                 duration: 24
 *                 title: "Dutch Auction - Price Drops Every Hour"
 *                 description: "Starts at 5 MATIC, drops to 0.5 MATIC over 24 hours"
 *             reserveAuction:
 *               summary: Reserve Auction (Minimum Price)
 *               value:
 *                 nftId: "nft_345678"
 *                 auctionType: "reserve"
 *                 startPrice: "0.01"
 *                 reservePrice: "2.5"
 *                 duration: 168
 *                 title: "Premium Collection - Reserve Auction"
 *                 description: "7-day auction with 2.5 MATIC reserve price"
 *     responses:
 *       201:
 *         description: Auction created successfully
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
 *                         auction:
 *                           $ref: '#/components/schemas/Auction'
 *                         smartContractTransaction:
 *                           type: object
 *                           properties:
 *                             transactionHash:
 *                               type: string
 *                               example: "0xabcdef123456..."
 *                             status:
 *                               type: string
 *                               example: "pending"
 *                             estimatedConfirmation:
 *                               type: string
 *                               example: "2-5 minutes"
 *       400:
 *         $ref: '#/components/responses/ValidationError'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       403:
 *         $ref: '#/components/responses/Forbidden'
 */
// Create new auction
router.post(
  '/',
  authenticate,
  requireNFTCreator,
  validate(auctionSchemas.createAuction),
  auctionController.createAuction
);

/**
 * @swagger
 * /api/v1/auctions/{id}/bids:
 *   post:
 *     summary: 💰 Place Bid on Auction
 *     description: |
 *       Place a bid on an active auction with real-time validation.
 *       
 *       **Bidding Rules:**
 *       - Bid must be higher than current highest bid + minimum increment
 *       - English auctions: Must exceed current bid by at least 5%
 *       - Reserve auctions: No bidding below reserve price
 *       - Dutch auctions: First bid wins at current price
 *       - Automatic bid confirmation via blockchain
 *       
 *       **Features:**
 *       - Real-time bid validation
 *       - Automatic outbid notifications
 *       - Time extension (10min) if bid placed in last 10 minutes
 *       - Instant bid history update
 *     tags: [⚡ Auctions]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         description: Auction unique identifier
 *         schema:
 *           type: string
 *           example: "auction_123456"
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [bidAmount]
 *             properties:
 *               bidAmount:
 *                 type: string
 *                 description: Bid amount in MATIC
 *                 example: "2.5"
 *               maxBid:
 *                 type: string
 *                 description: Maximum autobid amount (optional)
 *                 example: "5.0"
 *               message:
 *                 type: string
 *                 description: Optional message with bid
 *                 maxLength: 200
 *                 example: "Love this piece! Hope I win!"
 *           examples:
 *             standardBid:
 *               summary: Standard Bid
 *               value:
 *                 bidAmount: "2.5"
 *                 message: "Beautiful artwork!"
 *             autobidBid:
 *               summary: Autobid with Maximum
 *               value:
 *                 bidAmount: "1.5"
 *                 maxBid: "5.0"
 *                 message: "Auto-bidding up to 5 MATIC"
 *     responses:
 *       200:
 *         description: Bid placed successfully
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
 *                         bid:
 *                           $ref: '#/components/schemas/Bid'
 *                         auction:
 *                           type: object
 *                           properties:
 *                             currentBid:
 *                               type: string
 *                               example: "2.5"
 *                             bidCount:
 *                               type: integer
 *                               example: 7
 *                             timeExtended:
 *                               type: boolean
 *                               example: true
 *                             newEndTime:
 *                               type: string
 *                               format: date-time
 *                         isWinning:
 *                           type: boolean
 *                           example: true
 *                         nextMinimumBid:
 *                           type: string
 *                           example: "2.63"
 *       400:
 *         description: Invalid bid amount or auction status
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               bidTooLow:
 *                 summary: Bid amount too low
 *                 value:
 *                   success: false
 *                   error:
 *                     code: "BID_TOO_LOW"
 *                     message: "Bid must be at least 2.63 MATIC (5% above current bid)"
 *               auctionEnded:
 *                 summary: Auction has ended
 *                 value:
 *                   success: false
 *                   error:
 *                     code: "AUCTION_ENDED"
 *                     message: "This auction has already ended"
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
// Place bid on auction
router.post(
  '/:id/bids',
  authenticate,
  validate({
    params: paramSchemas.id,
    body: auctionSchemas.placeBid.body
  }),
  auctionController.placeBid
);

// Cancel auction (only if no bids)
router.delete(
  '/:id/cancel',
  authenticate,
  validate({ params: paramSchemas.id }),
  auctionController.cancelAuction
);

/**
 * @swagger
 * /api/v1/auctions/{id}/finalize:
 *   post:
 *     summary: 🏁 Finalize Auction
 *     description: |
 *       Manually finalize an ended auction and process the sale.
 *       Typically used for testing or emergency auction resolution.
 *       
 *       **Finalization Process:**
 *       - Validate auction has ended and has valid bids
 *       - Transfer NFT to winning bidder
 *       - Process payment distribution to seller
 *       - Distribute creator royalties and marketplace fees
 *       - Update all auction records to completed status
 *       - Send notifications to all participants
 *       
 *       **Requirements:**
 *       - Auction must be ended (past end time)
 *       - Must have at least one valid bid
 *       - Reserve price must be met (if applicable)
 *       - Caller must be auction owner or admin
 *       
 *       **Safety Features:**
 *       - Prevents double-finalization
 *       - Validates all blockchain transactions
 *       - Rolls back on any failure
 *       - Comprehensive audit trail
 *     tags: [⚡ Auctions]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         description: Auction unique identifier to finalize
 *         schema:
 *           type: string
 *           example: "auction_123456"
 *     responses:
 *       200:
 *         description: Auction finalized successfully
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
 *                         auction:
 *                           type: object
 *                           properties:
 *                             id:
 *                               type: string
 *                             status:
 *                               type: string
 *                               example: "completed"
 *                             finalizedAt:
 *                               type: string
 *                               format: date-time
 *                         sale:
 *                           type: object
 *                           properties:
 *                             winningBid:
 *                               type: object
 *                               properties:
 *                                 amount:
 *                                   type: string
 *                                   example: "5.8"
 *                                 currency:
 *                                   type: string
 *                                   example: "MATIC"
 *                                 bidder:
 *                                   type: object
 *                                   properties:
 *                                     id:
 *                                       type: string
 *                                     username:
 *                                       type: string
 *                                     walletAddress:
 *                                       type: string
 *                             seller:
 *                               type: object
 *                               properties:
 *                                 id:
 *                                   type: string
 *                                 username:
 *                                   type: string
 *                                 walletAddress:
 *                                   type: string
 *                         transaction:
 *                           type: object
 *                           properties:
 *                             nftTransfer:
 *                               type: object
 *                               properties:
 *                                 transactionHash:
 *                                   type: string
 *                                   example: "0xnft_transfer_hash"
 *                                 status:
 *                                   type: string
 *                                   example: "confirmed"
 *                             paymentDistribution:
 *                               type: object
 *                               properties:
 *                                 sellerReceives:
 *                                   type: string
 *                                   example: "4.93"
 *                                 creatorRoyalty:
 *                                   type: string
 *                                   example: "0.58"
 *                                 marketplaceFee:
 *                                   type: string
 *                                   example: "0.29"
 *                                 transactionHash:
 *                                   type: string
 *                                   example: "0xpayment_hash"
 *                         notifications:
 *                           type: object
 *                           properties:
 *                             winnerNotified:
 *                               type: boolean
 *                               example: true
 *                             sellerNotified:
 *                               type: boolean
 *                               example: true
 *                             otherBiddersNotified:
 *                               type: integer
 *                               example: 7
 *       400:
 *         description: Cannot finalize auction
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               auctionActive:
 *                 summary: Auction still active
 *                 value:
 *                   success: false
 *                   error:
 *                     code: "AUCTION_STILL_ACTIVE"
 *                     message: "Auction has not ended yet"
 *               noBids:
 *                 summary: No valid bids
 *                 value:
 *                   success: false
 *                   error:
 *                     code: "NO_VALID_BIDS"
 *                     message: "Auction cannot be finalized without valid bids"
 *               reserveNotMet:
 *                 summary: Reserve price not met
 *                 value:
 *                   success: false
 *                   error:
 *                     code: "RESERVE_NOT_MET"
 *                     message: "Reserve price was not met, auction cannot be finalized"
 *               alreadyFinalized:
 *                 summary: Already finalized
 *                 value:
 *                   success: false
 *                   error:
 *                     code: "ALREADY_FINALIZED"
 *                     message: "This auction has already been finalized"
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       403:
 *         description: Not authorized to finalize this auction
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               success: false
 *               error:
 *                 code: "NOT_AUCTION_OWNER"
 *                 message: "Only the auction owner can manually finalize"
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
// Finalize auction (manual trigger for testing)
router.post(
  '/:id/finalize',
  authenticate,
  validate({ params: paramSchemas.id }),
  auctionController.finalizeAuction
);

// ================================
// USER-SPECIFIC ROUTES
// ================================

/**
 * @swagger
 * /api/v1/auctions/my/selling:
 *   get:
 *     summary: 🏪 Get My Selling Auctions
 *     description: |
 *       Get all auctions where the authenticated user is the seller.
 *       Perfect for managing your auction portfolio and tracking performance.
 *       
 *       **Features:**
 *       - All your auctions (active, completed, cancelled)
 *       - Real-time bid activity and notifications
 *       - Revenue tracking and analytics
 *       - Performance metrics per auction
 *       - Auction management actions
 *       - Winner contact information
 *       
 *       **Auction Management:**
 *       - Monitor bid activity and competition
 *       - View auction performance metrics
 *       - Access winner details for completed auctions
 *       - Track total revenue and fees
 *       - Manage auction settings and updates
 *     tags: [⚡ Auctions]
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: User selling auctions retrieved successfully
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
 *                         auctions:
 *                           type: array
 *                           items:
 *                             allOf:
 *                               - $ref: '#/components/schemas/Auction'
 *                               - type: object
 *                                 properties:
 *                                   performance:
 *                                     type: object
 *                                     properties:
 *                                       currentBid:
 *                                         type: string
 *                                         example: "2.8"
 *                                       bidCount:
 *                                         type: integer
 *                                         example: 12
 *                                       viewCount:
 *                                         type: integer
 *                                         example: 247
 *                                       watchCount:
 *                                         type: integer
 *                                         example: 23
 *                                       competitionLevel:
 *                                         type: string
 *                                         enum: [low, moderate, high, intense]
 *                                         example: "high"
 *                                   revenue:
 *                                     type: object
 *                                     properties:
 *                                       potentialEarnings:
 *                                         type: string
 *                                         example: "2.38"
 *                                       marketplaceFee:
 *                                         type: string
 *                                         example: "0.14"
 *                                       creatorRoyalty:
 *                                         type: string
 *                                         example: "0.28"
 *                                       netEarnings:
 *                                         type: string
 *                                         example: "1.96"
 *                                   timeRemaining:
 *                                     type: string
 *                                     example: "1 day 12 hours"
 *                                   canEdit:
 *                                     type: boolean
 *                                     example: true
 *                                   canCancel:
 *                                     type: boolean
 *                                     example: true
 *                         summary:
 *                           type: object
 *                           properties:
 *                             totalAuctions:
 *                               type: integer
 *                               example: 24
 *                             activeAuctions:
 *                               type: integer
 *                               example: 8
 *                             completedAuctions:
 *                               type: integer
 *                               example: 15
 *                             totalRevenue:
 *                               type: string
 *                               example: "47.82"
 *                             avgSalePrice:
 *                               type: string
 *                               example: "3.19"
 *                             successRate:
 *                               type: string
 *                               example: "87.5%"
 *                         recentActivity:
 *                           type: array
 *                           items:
 *                             type: object
 *                             properties:
 *                               auctionId:
 *                                 type: string
 *                               type:
 *                                 type: string
 *                                 enum: [new_bid, auction_won, auction_ended]
 *                                 example: "new_bid"
 *                               message:
 *                                 type: string
 *                                 example: "New bid of 2.8 MATIC on Digital Landscape #42"
 *                               timestamp:
 *                                 type: string
 *                                 format: date-time
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 */
// Get user's selling auctions
router.get(
  '/my/selling',
  authenticate,
  auctionController.getUserSellingAuctions
);

/**
 * @swagger
 * /api/v1/auctions/my/bidding:
 *   get:
 *     summary: 🎯 Get My Bidding Auctions
 *     description: |
 *       Get all auctions where the authenticated user has placed bids.
 *       Perfect for tracking your bidding activity and managing active bids.
 *       
 *       **Features:**
 *       - All auctions you've bid on (active and completed)
 *       - Current bid status and position
 *       - Win/loss tracking and statistics
 *       - Outbid notifications and alerts
 *       - Bidding strategy insights
 *       - Investment performance analysis
 *       
 *       **Bidding Intelligence:**
 *       - Track your bid position in each auction
 *       - Monitor competition and bid activity
 *       - Get notifications when outbid
 *       - Analyze your bidding patterns and success rate
 *       - Manage active bids and strategy adjustments
 *     tags: [⚡ Auctions]
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: User bidding auctions retrieved successfully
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
 *                         auctions:
 *                           type: array
 *                           items:
 *                             allOf:
 *                               - $ref: '#/components/schemas/Auction'
 *                               - type: object
 *                                 properties:
 *                                   yourBid:
 *                                     type: object
 *                                     properties:
 *                                       amount:
 *                                         type: string
 *                                         example: "2.5"
 *                                       isWinning:
 *                                         type: boolean
 *                                         example: false
 *                                       rank:
 *                                         type: integer
 *                                         description: Your bid rank (1 = highest)
 *                                         example: 2
 *                                       bidTime:
 *                                         type: string
 *                                         format: date-time
 *                                       outbidBy:
 *                                         type: string
 *                                         example: "0.3"
 *                                   currentBid:
 *                                     type: object
 *                                     properties:
 *                                       amount:
 *                                         type: string
 *                                         example: "2.8"
 *                                       isYours:
 *                                         type: boolean
 *                                         example: false
 *                                       leadingBidder:
 *                                         type: string
 *                                         example: "CryptoCollector"
 *                                   competition:
 *                                     type: object
 *                                     properties:
 *                                       totalBids:
 *                                         type: integer
 *                                         example: 15
 *                                       uniqueBidders:
 *                                         type: integer
 *                                         example: 8
 *                                       yourBidCount:
 *                                         type: integer
 *                                         example: 3
 *                                       competitionLevel:
 *                                         type: string
 *                                         enum: [low, moderate, high, intense]
 *                                         example: "high"
 *                                   strategy:
 *                                     type: object
 *                                     properties:
 *                                       suggestedNextBid:
 *                                         type: string
 *                                         example: "2.9"
 *                                       recommendedAction:
 *                                         type: string
 *                                         example: "Consider bidding soon - auction ending in 2 hours"
 *                                       winChance:
 *                                         type: string
 *                                         example: "medium"
 *                                   timeRemaining:
 *                                     type: string
 *                                     example: "2 hours 15 minutes"
 *                                   status:
 *                                     type: string
 *                                     enum: [winning, outbid, won, lost, active]
 *                                     example: "outbid"
 *                         summary:
 *                           type: object
 *                           properties:
 *                             totalBids:
 *                               type: integer
 *                               example: 47
 *                             activeAuctions:
 *                               type: integer
 *                               example: 12
 *                             winningBids:
 *                               type: integer
 *                               example: 3
 *                             completedAuctions:
 *                               type: integer
 *                               example: 18
 *                             totalInvested:
 *                               type: string
 *                               example: "28.74"
 *                             totalWon:
 *                               type: string
 *                               example: "15.32"
 *                             winRate:
 *                               type: string
 *                               example: "38.9%"
 *                             avgBidAmount:
 *                               type: string
 *                               example: "2.41"
 *                         notifications:
 *                           type: object
 *                           properties:
 *                             outbidAlerts:
 *                               type: integer
 *                               example: 5
 *                             endingSoon:
 *                               type: integer
 *                               example: 3
 *                             auctionWon:
 *                               type: integer
 *                               example: 1
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 */
// Get user's bidding auctions
router.get(
  '/my/bidding',
  authenticate,
  auctionController.getUserBiddingAuctions
);

// ================================
// ADMIN ROUTES
// ================================

// Auto-finalize expired auctions (admin/cron job)
router.post(
  '/admin/auto-finalize',
  authenticate,
  requireSuperAdmin,
  auctionController.autoFinalizeAuctions
);

// ================================
// ADVANCED AUCTION FEATURES (Future enhancement)
// ================================

// Create batch auctions
// router.post(
//   '/batch',
//   authenticate,
//   requireNFTCreator,
//   validate({
//     body: Joi.object({
//       auctions: Joi.array().items(
//         Joi.object({
//           nftId: commonSchemas.id,
//           auctionType: Joi.string().valid('english', 'dutch', 'reserve').required(),
//           startPrice: commonSchemas.price,
//           reservePrice: commonSchemas.optionalPrice,
//           duration: Joi.number().integer().min(1).max(7).required()
//         })
//       ).min(1).max(20).required()
//     })
//   }),
//   auctionController.createBatchAuctions
// );

// Set auction alerts/notifications
// router.post(
//   '/:id/alerts',
//   authenticate,
//   validate({
//     params: paramSchemas.id,
//     body: Joi.object({
//       alertType: Joi.string().valid('outbid', 'ending_soon', 'won', 'lost').required(),
//       enabled: Joi.boolean().required(),
//       threshold: Joi.number().optional() // For price-based alerts
//     })
//   }),
//   auctionController.setAuctionAlert
// );

// Get auction recommendations
// router.get(
//   '/recommendations',
//   authenticate,
//   validate({
//     query: Joi.object({
//       based_on: Joi.string().valid('bidding_history', 'collections', 'price_range').default('bidding_history'),
//       limit: Joi.number().integer().min(1).max(50).default(10)
//     })
//   }),
//   auctionController.getAuctionRecommendations
// );

// ================================
// MARKETPLACE INTEGRATION ROUTES
// ================================

// Convert fixed price listing to auction
// router.post(
//   '/convert-listing/:listingId',
//   authenticate,
//   validate({
//     params: Joi.object({
//       listingId: commonSchemas.id
//     }),
//     body: Joi.object({
//       auctionType: Joi.string().valid('english', 'dutch', 'reserve').required(),
//       startPrice: commonSchemas.price,
//       reservePrice: commonSchemas.optionalPrice,
//       duration: Joi.number().integer().min(1).max(7).required()
//     })
//   }),
//   auctionController.convertListingToAuction
// );

// ================================
// SPECIAL AUCTION TYPES (Future enhancement)
// ================================

// Create multi-NFT bundle auction
// router.post(
//   '/bundle',
//   authenticate,
//   requireNFTCreator,
//   validate({
//     body: Joi.object({
//       name: Joi.string().min(1).max(100).required(),
//       description: Joi.string().max(500).optional(),
//       nftIds: Joi.array().items(commonSchemas.id).min(2).max(20).required(),
//       auctionType: Joi.string().valid('english', 'dutch').required(),
//       startPrice: commonSchemas.price,
//       duration: Joi.number().integer().min(1).max(7).required()
//     })
//   }),
//   auctionController.createBundleAuction
// );

// Create charity auction (with donation percentage)
// router.post(
//   '/charity',
//   authenticate,
//   requireNFTCreator,
//   validate({
//     body: Joi.object({
//       nftId: commonSchemas.id,
//       charityAddress: commonSchemas.ethereumAddress,
//       donationPercentage: Joi.number().min(1).max(100).required(),
//       auctionType: Joi.string().valid('english', 'reserve').required(),
//       startPrice: commonSchemas.price,
//       reservePrice: commonSchemas.optionalPrice,
//       duration: Joi.number().integer().min(1).max(7).required()
//     })
//   }),
//   auctionController.createCharityAuction
// );

export default router;