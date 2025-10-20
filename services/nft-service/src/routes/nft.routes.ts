/**
 * @swagger
 * tags:
 *   name: 🎨 NFT Management
 *   description: NFT creation, minting, and management operations
 */

// NFT Routes - API endpoints for NFT operations
import { Router } from 'express';
import nftController from '../controllers/nft.controller';
import { authenticate, optionalAuth, requireNFTCreator, requireOwnershipOrAdmin } from '../middleware/auth.middleware';
import { validate, paramSchemas, nftSchemas, marketplaceSchemas } from '../middleware/validation.middleware';

const router = Router();

// ================================
// PUBLIC ROUTES (No authentication required)
// ================================

/**
 * @swagger
 * /api/v1/nfts/{id}/metadata:
 *   get:
 *     summary: 🔗 Get NFT Metadata (OpenSea Compatible)
 *     description: |
 *       Get OpenSea-compatible metadata for an NFT. This endpoint returns metadata in the standard format
 *       expected by OpenSea and other NFT marketplaces.
 *       
 *       **OpenSea Metadata Standard:**
 *       - Name, description, image
 *       - Attributes array with trait_type and value
 *       - Animation_url for videos/interactive content
 *       - External_url for additional links
 *     tags: [🎨 NFT Management]
 *     parameters:
 *       - $ref: '#/components/parameters/NFTId'
 *     responses:
 *       200:
 *         description: NFT metadata retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 name:
 *                   type: string
 *                   example: "Digital Sunrise #001"
 *                 description:
 *                   type: string
 *                   example: "A beautiful digital artwork representing the sunrise"
 *                 image:
 *                   type: string
 *                   example: "https://gateway.pinata.cloud/ipfs/QmHash123"
 *                 animation_url:
 *                   type: string
 *                   example: "https://gateway.pinata.cloud/ipfs/QmVideo456"
 *                 external_url:
 *                   type: string
 *                   example: "https://mynftmarketplace.com/nft/123"
 *                 attributes:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       trait_type:
 *                         type: string
 *                         example: "Background"
 *                       value:
 *                         type: string
 *                         example: "Sunset"
 *                       display_type:
 *                         type: string
 *                         example: "string"
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
// Get NFT metadata (OpenSea compatible)
router.get(
  '/:id/metadata',
  validate({ params: paramSchemas.id }),
  nftController.getNFTMetadata
);

/**
 * @swagger
 * /api/v1/nfts/search:
 *   get:
 *     summary: 🔍 Advanced NFT Search
 *     description: |
 *       Powerful search functionality with comprehensive filtering options.
 *       
 *       **Search Capabilities:**
 *       - Full-text search across name and description
 *       - Filter by media type, price range, collection
 *       - Filter by creator, sale status, attributes
 *       - Sort by price, creation date, popularity, trending
 *       - Pagination for large result sets
 *       
 *       **Authentication:** Optional - provides personalized results if authenticated
 *     tags: [🎨 NFT Management]
 *     security: []
 *     parameters:
 *       - $ref: '#/components/parameters/Page'
 *       - $ref: '#/components/parameters/Limit'
 *       - name: q
 *         in: query
 *         description: Search query for NFT name and description
 *         schema:
 *           type: string
 *           example: "digital art sunset"
 *       - name: mediaType
 *         in: query
 *         description: Filter by media type
 *         schema:
 *           type: string
 *           enum: [image, video, audio, document, 3d_model]
 *           example: "image"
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
 *           example: "10.0"
 *       - name: collectionId
 *         in: query
 *         description: Filter by collection
 *         schema:
 *           type: string
 *           example: "collection_123"
 *       - name: creatorId
 *         in: query
 *         description: Filter by creator
 *         schema:
 *           type: string
 *           example: "user_456"
 *       - name: isForSale
 *         in: query
 *         description: Filter by sale status
 *         schema:
 *           type: boolean
 *           example: true
 *       - name: sortBy
 *         in: query
 *         description: Sort field
 *         schema:
 *           type: string
 *           enum: [price, created, likes, views, name, trending]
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
 *         description: Search results retrieved successfully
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
 *                             $ref: '#/components/schemas/NFT'
 *                         pagination:
 *                           $ref: '#/components/schemas/PaginationMeta'
 *                         totalResults:
 *                           type: integer
 *                           example: 1250
 *                         searchQuery:
 *                           type: string
 *                           example: "digital art sunset"
 *                         appliedFilters:
 *                           type: object
 *       400:
 *         $ref: '#/components/responses/ValidationError'
 */
// Search NFTs (with optional auth for personalized results)
router.get(
  '/search',
  optionalAuth,
  validate({ query: marketplaceSchemas.searchNFTs.query }),
  nftController.searchNFTs
);

/**
 * @swagger
 * /api/v1/nfts/trending:
 *   get:
 *     summary: 🔥 Get Trending NFTs
 *     description: |
 *       Get currently trending NFTs based on activity, views, likes, and trading volume.
 *       
 *       **Trending Algorithm considers:**
 *       - Recent view and like activity (last 24-48h)
 *       - Trading volume and price increases
 *       - Social engagement metrics
 *       - Collection popularity
 *       
 *       **Authentication:** Optional - provides personalized trending if authenticated
 *     tags: [🎨 NFT Management]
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
 *       - name: mediaType
 *         in: query
 *         description: Filter trending by media type
 *         schema:
 *           type: string
 *           enum: [image, video, audio, document, 3d_model]
 *           example: "image"
 *     responses:
 *       200:
 *         description: Trending NFTs retrieved successfully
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
 *                                   trendingScore:
 *                                     type: number
 *                                     example: 85.5
 *                                   trendingRank:
 *                                     type: integer
 *                                     example: 3
 *                                   activityChange:
 *                                     type: string
 *                                     example: "+125%"
 *                         pagination:
 *                           $ref: '#/components/schemas/PaginationMeta'
 *                         timeframe:
 *                           type: string
 *                           example: "24h"
 */
// Get trending NFTs
router.get(
  '/trending',
  optionalAuth,
  validate({ query: marketplaceSchemas.searchNFTs.query }),
  nftController.getTrendingNFTs
);

/**
 * @swagger
 * /api/v1/nfts/recent:
 *   get:
 *     summary: ⏰ Get Recently Created NFTs
 *     description: |
 *       Get the most recently created NFTs, sorted by creation date.
 *       Perfect for discovering new content and fresh drops.
 *       
 *       **Features:**
 *       - Sorted by creation date (newest first)
 *       - Filter by media type and other criteria
 *       - Pagination support for browsing
 *       - Optional authentication for personalized results
 *     tags: [🎨 NFT Management]
 *     security: []
 *     parameters:
 *       - $ref: '#/components/parameters/Page'
 *       - $ref: '#/components/parameters/Limit'
 *       - name: mediaType
 *         in: query
 *         description: Filter by media type
 *         schema:
 *           type: string
 *           enum: [image, video, audio, document, 3d_model]
 *           example: "video"
 *       - name: collectionId
 *         in: query
 *         description: Filter by specific collection
 *         schema:
 *           type: string
 *           example: "collection_123"
 *       - name: creatorId
 *         in: query
 *         description: Filter by specific creator
 *         schema:
 *           type: string
 *           example: "user_456"
 *     responses:
 *       200:
 *         description: Recent NFTs retrieved successfully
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
 *                             $ref: '#/components/schemas/NFT'
 *                         pagination:
 *                           $ref: '#/components/schemas/PaginationMeta'
 *                         oldestDate:
 *                           type: string
 *                           format: date-time
 *                           example: "2024-01-15T10:30:00.000Z"
 *                         newestDate:
 *                           type: string
 *                           format: date-time
 *                           example: "2024-01-20T15:45:00.000Z"
 */
// Get recent NFTs
router.get(
  '/recent',
  optionalAuth,
  validate({ query: marketplaceSchemas.searchNFTs.query }),
  nftController.getRecentNFTs
);

/**
 * @swagger
 * /api/v1/nfts/for-sale:
 *   get:
 *     summary: 💰 Get NFTs For Sale
 *     description: |
 *       Get all NFTs currently listed for sale on the marketplace.
 *       Perfect for browsing available NFTs for purchase.
 *       
 *       **Features:**
 *       - Only shows NFTs with active listings
 *       - Price filtering and sorting capabilities
 *       - Filter by media type, collection, and creator
 *       - Real-time availability status
 *     tags: [🎨 NFT Management]
 *     security: []
 *     parameters:
 *       - $ref: '#/components/parameters/Page'
 *       - $ref: '#/components/parameters/Limit'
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
 *           example: "50.0"
 *       - name: mediaType
 *         in: query
 *         description: Filter by media type
 *         schema:
 *           type: string
 *           enum: [image, video, audio, document, 3d_model]
 *       - name: sortBy
 *         in: query
 *         description: Sort by price or date
 *         schema:
 *           type: string
 *           enum: [price, listingDate, popularity]
 *           default: listingDate
 *     responses:
 *       200:
 *         description: NFTs for sale retrieved successfully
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
 *                                     type: object
 *                                     properties:
 *                                       price:
 *                                         type: string
 *                                         example: "1.5"
 *                                       currency:
 *                                         type: string
 *                                         example: "MATIC"
 *                                       listingDate:
 *                                         type: string
 *                                         format: date-time
 *                         pagination:
 *                           $ref: '#/components/schemas/PaginationMeta'
 *                         priceRange:
 *                           type: object
 *                           properties:
 *                             min:
 *                               type: string
 *                               example: "0.01"
 *                             max:
 *                               type: string
 *                               example: "100.0"
 */
// Get NFTs for sale
router.get(
  '/for-sale',
  optionalAuth,
  validate({ query: marketplaceSchemas.searchNFTs.query }),
  nftController.getNFTsForSale
);

// Get NFTs by media type
router.get(
  '/media/:mediaType',
  optionalAuth,
  validate({ 
    params: paramSchemas.mediaType,
    query: marketplaceSchemas.searchNFTs.query 
  }),
  nftController.getNFTsByMediaType
);

/**
 * @swagger
 * /api/v1/nfts/{id}:
 *   get:
 *     summary: 🎯 Get Single NFT Details
 *     description: |
 *       Get comprehensive details about a specific NFT by its ID.
 *       Includes ownership, metadata, pricing, and activity information.
 *       
 *       **Features:**
 *       - Complete NFT information with relationships
 *       - View tracking (if authenticated)
 *       - Collection and creator details
 *       - Current marketplace status
 *       - Like and view counts
 *       - Attribute and rarity information
 *     tags: [🎨 NFT Management]
 *     security: []
 *     parameters:
 *       - $ref: '#/components/parameters/NFTId'
 *     responses:
 *       200:
 *         description: NFT details retrieved successfully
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
 *                         isLikedByUser:
 *                           type: boolean
 *                           example: false
 *                         isOwnedByUser:
 *                           type: boolean
 *                           example: false
 *                         priceHistory:
 *                           type: array
 *                           items:
 *                             type: object
 *                             properties:
 *                               price:
 *                                 type: string
 *                                 example: "1.2"
 *                               date:
 *                                 type: string
 *                                 format: date-time
 *                               transactionType:
 *                                 type: string
 *                                 example: "sale"
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
// Get single NFT (with optional auth for view tracking)
router.get(
  '/:id',
  optionalAuth,
  validate({ params: paramSchemas.id }),
  nftController.getNFT
);

// ================================
// AUTHENTICATED ROUTES
// ================================

/**
 * @swagger
 * /api/v1/nfts:
 *   post:
 *     summary: 🎨 Create New NFT
 *     description: |
 *       Create a new NFT with comprehensive metadata and multi-media support.
 *       
 *       **Process:**
 *       1. Upload media files using `/api/v1/media/upload` first
 *       2. Use the returned IPFS URLs in this endpoint
 *       3. NFT metadata will be stored on IPFS automatically
 *       4. Smart contract minting will be initiated (if deployed)
 *       
 *       **Supported Media Types:**
 *       - 🖼️ Image: JPG, PNG, GIF, WebP, SVG
 *       - 🎬 Video: MP4, AVI, MOV, WebM
 *       - 🎵 Audio: MP3, WAV, AAC, FLAC
 *       - 📄 Document: PDF, TXT, DOC
 *       - 🎲 3D Model: GLB, GLTF, OBJ, FBX
 *     tags: [🎨 NFT Management]
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/CreateNFTRequest'
 *           examples:
 *             imageNFT:
 *               summary: Digital Art Image
 *               value:
 *                 name: "Digital Sunset #001"
 *                 description: "A beautiful digital artwork capturing the essence of a perfect sunset"
 *                 mediaType: "image"
 *                 imageUrl: "https://gateway.pinata.cloud/ipfs/QmImageHash123"
 *                 mediaUrl: "https://gateway.pinata.cloud/ipfs/QmImageHash123"
 *                 metadataUri: "https://gateway.pinata.cloud/ipfs/QmMetadataHash456"
 *                 fileFormat: "png"
 *                 dimensions: "1920x1080"
 *                 fileSize: 2048000
 *                 attributes: [
 *                   { traitType: "Style", value: "Digital Art" },
 *                   { traitType: "Rarity", value: "Rare" },
 *                   { traitType: "Background", value: "Sunset" }
 *                 ]
 *                 royaltyPercentage: 5.0
 *             videoNFT:
 *               summary: Motion Graphics Video
 *               value:
 *                 name: "Animated Loop #042"
 *                 description: "Mesmerizing motion graphics with seamless loop"
 *                 mediaType: "video"
 *                 imageUrl: "https://gateway.pinata.cloud/ipfs/QmThumbnailHash789"
 *                 mediaUrl: "https://gateway.pinata.cloud/ipfs/QmVideoHash012"
 *                 animationUrl: "https://gateway.pinata.cloud/ipfs/QmVideoHash012"
 *                 metadataUri: "https://gateway.pinata.cloud/ipfs/QmMetadataHash345"
 *                 fileFormat: "mp4"
 *                 dimensions: "1080x1080"
 *                 duration: 30
 *                 fileSize: 15728640
 *                 attributes: [
 *                   { traitType: "Type", value: "Motion Graphics" },
 *                   { traitType: "Duration", value: "30", displayType: "number" },
 *                   { traitType: "Quality", value: "4K" }
 *                 ]
 *             audioNFT:
 *               summary: Music Track NFT
 *               value:
 *                 name: "Electronic Dreams"
 *                 description: "An original electronic music composition"
 *                 mediaType: "audio"
 *                 imageUrl: "https://gateway.pinata.cloud/ipfs/QmAlbumCoverHash"
 *                 mediaUrl: "https://gateway.pinata.cloud/ipfs/QmAudioHash678"
 *                 metadataUri: "https://gateway.pinata.cloud/ipfs/QmAudioMetadata"
 *                 fileFormat: "mp3"
 *                 duration: 240
 *                 fileSize: 9830400
 *                 attributes: [
 *                   { traitType: "Genre", value: "Electronic" },
 *                   { traitType: "BPM", value: "128", displayType: "number" },
 *                   { traitType: "Key", value: "C Major" }
 *                 ]
 *     responses:
 *       201:
 *         description: NFT created successfully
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
 *                         mintingStatus:
 *                           type: object
 *                           properties:
 *                             status:
 *                               type: string
 *                               enum: [pending, minting, completed, failed]
 *                               example: "pending"
 *                             transactionHash:
 *                               type: string
 *                               example: "0xabcd1234..."
 *                             estimatedTime:
 *                               type: string
 *                               example: "2-5 minutes"
 *       400:
 *         $ref: '#/components/responses/ValidationError'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       403:
 *         $ref: '#/components/responses/Forbidden'
 */
// Create new NFT (requires NFT creator permission)
router.post(
  '/',
  authenticate,
  requireNFTCreator,
  validate(nftSchemas.createNFT),
  nftController.createNFT
);

/**
 * @swagger
 * /api/v1/nfts/{id}:
 *   put:
 *     summary: ✏️ Update NFT
 *     description: |
 *       Update NFT metadata, settings, and properties. Only NFT owners and admins can update.
 *       Perfect for fixing metadata, updating descriptions, or modifying NFT attributes.
 *       
 *       **Updatable Fields:**
 *       - Name and description
 *       - Media URLs (image, animation, audio)
 *       - Attributes and properties
 *       - External URLs and links
 *       - Royalty settings (if allowed)
 *       - Category and tags
 *       
 *       **Features:**
 *       - Selective field updates (partial updates supported)
 *       - Automatic metadata refresh on blockchain
 *       - Version history tracking
 *       - Activity feed notifications
 *       - SEO optimization updates
 *       - IPFS metadata regeneration
 *       
 *       **Use Cases:**
 *       - Fix typos or errors in metadata
 *       - Update media files (higher resolution)
 *       - Add missing attributes or properties
 *       - Update external links or social media
 *       - Modify royalty recipient addresses
 *     tags: [🎨 NFT Management]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         description: NFT unique identifier
 *         schema:
 *           type: string
 *           example: "nft_123456"
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/UpdateNFTRequest'
 *           examples:
 *             basicUpdate:
 *               summary: Basic metadata update
 *               value:
 *                 name: "Digital Landscape #42 (Enhanced)"
 *                 description: "Updated description with better details and enhanced metadata"
 *                 externalUrl: "https://mywebsite.com/nft/42"
 *             mediaUpdate:
 *               summary: Update media files
 *               value:
 *                 imageUrl: "https://ipfs.io/ipfs/QmNewImageHash"
 *                 animationUrl: "https://ipfs.io/ipfs/QmNewAnimationHash"
 *             attributesUpdate:
 *               summary: Update NFT attributes
 *               value:
 *                 attributes:
 *                   - trait_type: "Background"
 *                     value: "Sunset Sky"
 *                   - trait_type: "Rarity"
 *                     value: "Epic"
 *                     display_type: "boost_number"
 *     responses:
 *       200:
 *         description: NFT updated successfully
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
 *                         updates:
 *                           type: object
 *                           properties:
 *                             fieldsUpdated:
 *                               type: array
 *                               items:
 *                                 type: string
 *                               example: ["name", "description", "attributes"]
 *                             metadataUpdated:
 *                               type: boolean
 *                               example: true
 *                             blockchainSynced:
 *                               type: boolean
 *                               example: true
 *                             ipfsUpdated:
 *                               type: boolean
 *                               example: true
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
 *               invalidMetadata:
 *                 summary: Invalid metadata format
 *                 value:
 *                   success: false
 *                   error:
 *                     code: "INVALID_METADATA"
 *                     message: "NFT metadata does not conform to standard format"
 *               invalidAttribute:
 *                 summary: Invalid attribute values
 *                 value:
 *                   success: false
 *                   error:
 *                     code: "INVALID_ATTRIBUTES"
 *                     message: "Attribute values must be strings or numbers"
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       403:
 *         description: Not authorized to update this NFT
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               success: false
 *               error:
 *                 code: "NOT_NFT_OWNER"
 *                 message: "Only NFT owners and admins can update NFT metadata"
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
// Update NFT (requires ownership or admin)
router.put(
  '/:id',
  authenticate,
  requireOwnershipOrAdmin('nft'),
  validate(nftSchemas.updateNFT),
  nftController.updateNFT
);

/**
 * @swagger
 * /api/v1/nfts/{id}:
 *   delete:
 *     summary: 🔥 Delete/Burn NFT
 *     description: |
 *       Permanently delete (burn) an NFT from the blockchain and platform.
 *       **WARNING: This action is irreversible!**
 *       
 *       **Deletion Process:**
 *       - Validates NFT ownership or admin privileges
 *       - Checks for active marketplace listings (must be cancelled first)
 *       - Removes NFT from blockchain (burns token)
 *       - Cleans up associated metadata and media files
 *       - Updates collection statistics
 *       - Sends deletion confirmation notifications
 *       - Creates audit trail for compliance
 *       
 *       **Safety Requirements:**
 *       - NFT must not be listed for sale
 *       - No active auctions or offers
 *       - Must be NFT owner or super admin
 *       - Confirmation timestamp within last 5 minutes
 *       
 *       **Data Cleanup:**
 *       - Token burned on blockchain (supply reduced)
 *       - Metadata removed from IPFS (optional)
 *       - Activity history maintained for auditing
 *       - Collection floor price recalculated
 *       - Creator earnings data preserved
 *     tags: [🎨 NFT Management]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         description: NFT unique identifier to delete/burn
 *         schema:
 *           type: string
 *           example: "nft_123456"
 *     responses:
 *       200:
 *         description: NFT deleted/burned successfully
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
 *                         deletedNFT:
 *                           type: object
 *                           properties:
 *                             id:
 *                               type: string
 *                             name:
 *                               type: string
 *                               example: "Digital Landscape #42"
 *                             tokenId:
 *                               type: string
 *                               example: "42"
 *                             deletedAt:
 *                               type: string
 *                               format: date-time
 *                         blockchain:
 *                           type: object
 *                           properties:
 *                             tokenBurned:
 *                               type: boolean
 *                               example: true
 *                             transactionHash:
 *                               type: string
 *                               example: "0xabcdef123456..."
 *                             gasUsed:
 *                               type: string
 *                               example: "0.045"
 *                             supplyReduced:
 *                               type: boolean
 *                               example: true
 *                         cleanup:
 *                           type: object
 *                           properties:
 *                             metadataRemoved:
 *                               type: boolean
 *                               example: true
 *                             mediaFilesRemoved:
 *                               type: boolean
 *                               example: true
 *                             collectionStatsUpdated:
 *                               type: boolean
 *                               example: true
 *                         auditTrail:
 *                           type: object
 *                           properties:
 *                             deletionId:
 *                               type: string
 *                             deletedBy:
 *                               type: string
 *                               example: "owner_user_123"
 *                             reason:
 *                               type: string
 *                               example: "Owner request"
 *                             confirmationCode:
 *                               type: string
 *                               example: "BURN_NFT_789456"
 *       400:
 *         description: Cannot delete NFT
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               activeListing:
 *                 summary: NFT has active listing
 *                 value:
 *                   success: false
 *                   error:
 *                     code: "ACTIVE_LISTING_EXISTS"
 *                     message: "Cannot delete NFT with active marketplace listing. Cancel listing first."
 *               activeAuction:
 *                 summary: NFT in active auction
 *                 value:
 *                   success: false
 *                   error:
 *                     code: "ACTIVE_AUCTION_EXISTS"
 *                     message: "Cannot delete NFT that is currently in auction"
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       403:
 *         description: Not authorized to delete this NFT
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               success: false
 *               error:
 *                 code: "INSUFFICIENT_PERMISSIONS"
 *                 message: "Only NFT owners and super admins can delete NFTs"
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
// Delete NFT (requires ownership or admin)
router.delete(
  '/:id',
  authenticate,
  requireOwnershipOrAdmin('nft'),
  validate({ params: paramSchemas.id }),
  nftController.deleteNFT
);

/**
 * @swagger
 * /api/v1/nfts/{id}/like:
 *   post:
 *     summary: ❤️ Toggle NFT Like
 *     description: |
 *       Like or unlike an NFT. This is a toggle action - if already liked, it will unlike.
 *       Helps track user preferences and popular NFTs.
 *       
 *       **Features:**
 *       - Toggle like/unlike in single action
 *       - Updates like count in real-time
 *       - Tracks user engagement metrics
 *       - Affects trending algorithm
 *     tags: [🎨 NFT Management]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - $ref: '#/components/parameters/NFTId'
 *     responses:
 *       200:
 *         description: Like status toggled successfully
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
 *                         liked:
 *                           type: boolean
 *                           example: true
 *                         totalLikes:
 *                           type: integer
 *                           example: 47
 *                         action:
 *                           type: string
 *                           enum: [liked, unliked]
 *                           example: "liked"
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
// Like/Unlike NFT
router.post(
  '/:id/like',
  authenticate,
  validate({ params: paramSchemas.id }),
  nftController.toggleLike
);

/**
 * @swagger
 * /api/v1/nfts/{id}/stats:
 *   get:
 *     summary: 📊 Get NFT Statistics
 *     description: |
 *       Get comprehensive statistics and analytics for a specific NFT.
 *       Includes view counts, like history, price trends, and activity metrics.
 *     tags: [🎨 NFT Management]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - $ref: '#/components/parameters/NFTId'
 *     responses:
 *       200:
 *         description: NFT statistics retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       $ref: '#/components/schemas/NFTAnalytics'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
// Get NFT statistics
router.get(
  '/:id/stats',
  authenticate,
  validate({ params: paramSchemas.id }),
  nftController.getNFTStats
);

// ================================
// USER-SPECIFIC ROUTES
// ================================

/**
 * @swagger
 * /api/v1/nfts/user/{userId}:
 *   get:
 *     summary: 👤 Get User's NFTs
 *     description: |
 *       Get all NFTs associated with a specific user - owned, created, and liked NFTs.
 *       Supports filtering and pagination for large collections.
 *     tags: [🎨 NFT Management]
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
 *       - name: type
 *         in: query
 *         description: Filter by NFT relationship type
 *         schema:
 *           type: string
 *           enum: [owned, created, liked]
 *           example: "owned"
 *       - name: mediaType
 *         in: query
 *         schema:
 *           type: string
 *           enum: [image, video, audio, document, 3d_model]
 *     responses:
 *       200:
 *         description: User NFTs retrieved successfully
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
 *                             $ref: '#/components/schemas/NFT'
 *                         pagination:
 *                           $ref: '#/components/schemas/PaginationMeta'
 *                         summary:
 *                           type: object
 *                           properties:
 *                             totalOwned:
 *                               type: integer
 *                               example: 25
 *                             totalCreated:
 *                               type: integer
 *                               example: 12
 *                             totalLiked:
 *                               type: integer
 *                               example: 48
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
// Get user's NFTs (owned, created, liked)
router.get(
  '/user/:userId',
  optionalAuth, // Optional to allow public profile viewing
  validate({ 
    params: paramSchemas.userId,
    query: marketplaceSchemas.searchNFTs.query 
  }),
  nftController.getUserNFTs
);

// ================================
// COLLECTION-SPECIFIC ROUTES  
// ================================

/**
 * @swagger
 * /api/v1/nfts/collection/{collectionId}:
 *   get:
 *     summary: 📁 Get Collection NFTs
 *     description: |
 *       Get all NFTs belonging to a specific collection with advanced filtering and sorting.
 *       Perfect for browsing collection contents and discovering NFTs within a collection.
 *       
 *       **Features:**
 *       - Complete collection NFT browsing
 *       - Advanced filtering by attributes, price, rarity
 *       - Multiple sorting options (price, date, rarity, popularity)
 *       - Pagination for large collections
 *       - Real-time availability status
 *       - Owner information and verification
 *       
 *       **Filter Options:**
 *       - Price range filtering
 *       - Attribute-based filtering
 *       - Availability status (for sale, auction, owned)
 *       - Media type filtering
 *       - Rarity level filtering
 *       
 *       **Use Cases:**
 *       - Collection browsing and exploration
 *       - Finding specific NFTs within collections
 *       - Market analysis of collection items
 *       - Investment research and due diligence
 *       - Collection completion tracking
 *     tags: [🎨 NFT Management]
 *     security: []
 *     parameters:
 *       - name: collectionId
 *         in: path
 *         required: true
 *         description: Collection unique identifier
 *         schema:
 *           type: string
 *           example: "collection_123456"
 *       - $ref: '#/components/parameters/Page'
 *       - $ref: '#/components/parameters/Limit'
 *       - name: sortBy
 *         in: query
 *         description: Sort NFTs by specific criteria
 *         schema:
 *           type: string
 *           enum: [price_asc, price_desc, date_asc, date_desc, rarity_asc, rarity_desc, popularity]
 *           default: date_desc
 *           example: "price_asc"
 *       - name: priceMin
 *         in: query
 *         description: Minimum price filter (in MATIC)
 *         schema:
 *           type: string
 *           example: "0.1"
 *       - name: priceMax
 *         in: query
 *         description: Maximum price filter (in MATIC)
 *         schema:
 *           type: string
 *           example: "10.0"
 *       - name: availability
 *         in: query
 *         description: Filter by availability status
 *         schema:
 *           type: string
 *           enum: [all, for_sale, auction, not_for_sale]
 *           default: all
 *           example: "for_sale"
 *       - name: attributes
 *         in: query
 *         description: Filter by specific attributes (JSON format)
 *         schema:
 *           type: string
 *           example: '{"Background":"Sunset","Rarity":"Epic"}'
 *       - name: mediaType
 *         in: query
 *         description: Filter by media type
 *         schema:
 *           type: string
 *           enum: [image, video, audio, document, model_3d]
 *           example: "image"
 *     responses:
 *       200:
 *         description: Collection NFTs retrieved successfully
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
 *                         nfts:
 *                           type: array
 *                           items:
 *                             allOf:
 *                               - $ref: '#/components/schemas/NFT'
 *                               - type: object
 *                                 properties:
 *                                   availability:
 *                                     type: string
 *                                     enum: [not_for_sale, for_sale, auction]
 *                                     example: "for_sale"
 *                                   currentPrice:
 *                                     type: string
 *                                     example: "2.5"
 *                                   lastSalePrice:
 *                                     type: string
 *                                     example: "1.8"
 *                                   owner:
 *                                     type: object
 *                                     properties:
 *                                       id:
 *                                         type: string
 *                                       username:
 *                                         type: string
 *                                       verified:
 *                                         type: boolean
 *                         pagination:
 *                           $ref: '#/components/schemas/PaginationMeta'
 *                         filters:
 *                           type: object
 *                           properties:
 *                             appliedFilters:
 *                               type: object
 *                               properties:
 *                                 priceRange:
 *                                   type: string
 *                                   example: "0.1 - 10.0 MATIC"
 *                                 availability:
 *                                   type: string
 *                                   example: "for_sale"
 *                             availableAttributes:
 *                               type: array
 *                               items:
 *                                 type: object
 *                                 properties:
 *                                   trait_type:
 *                                     type: string
 *                                     example: "Background"
 *                                   values:
 *                                     type: array
 *                                     items:
 *                                       type: string
 *                                     example: ["Sunset", "Ocean", "Mountain"]
 *                         summary:
 *                           type: object
 *                           properties:
 *                             totalNFTs:
 *                               type: integer
 *                               example: 4847
 *                             forSale:
 *                               type: integer
 *                               example: 234
 *                             inAuction:
 *                               type: integer
 *                               example: 12
 *                             floorPrice:
 *                               type: string
 *                               example: "0.45"
 *                             priceRange:
 *                               type: string
 *                               example: "0.45 - 12.8 MATIC"
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
// Get NFTs from a specific collection
router.get(
  '/collection/:collectionId',
  optionalAuth,
  validate({ 
    params: paramSchemas.collectionId,
    query: marketplaceSchemas.searchNFTs.query 
  }),
  nftController.getCollectionNFTs
);

// ================================
// BATCH OPERATIONS (Future enhancement)
// ================================

// Batch create NFTs (for mass minting)
// router.post(
//   '/batch',
//   authenticate,
//   requireNFTCreator,
//   validate(nftSchemas.batchCreateNFT),
//   nftController.batchCreateNFTs
// );

// Batch update NFTs
// router.put(
//   '/batch',
//   authenticate,
//   validate(nftSchemas.batchUpdateNFT),
//   nftController.batchUpdateNFTs
// );

export default router;