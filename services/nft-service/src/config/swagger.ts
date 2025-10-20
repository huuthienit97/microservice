/**
 * Swagger Configuration for NFT Service
 * 
 * OpenAPI 3.0 specification for comprehensive NFT Marketplace & Auction API documentation
 */

import swaggerJsdoc from 'swagger-jsdoc';
import swaggerUi, { SwaggerUiOptions } from 'swagger-ui-express';
import { Application } from 'express';
import config from './index';

const options: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'NFT Service API',
      version: '1.0.0',
      description: `
        🎨 **NFT Marketplace & Auction Service API**
        
        A comprehensive NFT service supporting multi-media NFTs on Polygon blockchain.
        
        **Key Features:**
        - 🎯 Multi-media NFT support (Image, Video, Audio, Document, 3D Model)
        - 🏪 Advanced marketplace with buy/sell operations
        - ⚡ Real-time auction system with bidding
        - 📁 Collection management with royalties
        - 💾 IPFS integration for decentralized storage
        - 🔗 Polygon blockchain integration
        - 📊 Comprehensive analytics and activity tracking
        
        **Technology Stack:**
        - Node.js, Express, TypeScript
        - Prisma ORM with PostgreSQL
        - Web3.js & Ethers.js for blockchain
        - IPFS/Pinata for media storage
        - JWT authentication & RBAC
        
        **Database:**
        16 comprehensive tables covering all NFT marketplace needs
        
        **Blockchain:**
        Polygon Mainnet (Chain ID: 137) & Mumbai Testnet (Chain ID: 80001)
      `,
      contact: {
        name: '🎨 NFT Service Development Team',
        email: 'nft-support@microservice.dev',
        url: 'https://github.com/microservice-project/nft-service'
      },
      license: {
        name: 'MIT',
        url: 'https://opensource.org/licenses/MIT'
      },
      termsOfService: 'https://microservice.dev/terms'
    },
    servers: [
      {
        url: `http://localhost:${config.PORT}`,
        description: 'Development Server'
      },
      {
        url: `https://nft-api.microservice.dev`,
        description: 'Production Server'
      },
      {
        url: `https://staging-nft-api.microservice.dev`,
        description: 'Staging Server'
      }
    ],
    tags: [
      {
        name: '💚 Health',
        description: 'Service health monitoring and status endpoints'
      },
      {
        name: '🎨 NFT Management',
        description: 'NFT creation, minting, and management operations'
      },
      {
        name: '📁 Collections',
        description: 'NFT collection creation and management'
      },
      {
        name: '🏪 Marketplace',
        description: 'Buy/sell operations, listings, and offers'
      },
      {
        name: '⚡ Auctions',
        description: 'Auction creation, bidding, and management'
      },
      {
        name: '📱 Media Upload',
        description: 'Multi-media file upload and IPFS storage'
      },
      {
        name: '🔍 Search & Discovery',
        description: 'NFT search, filtering, and discovery endpoints'
      },
      {
        name: '📊 Analytics',
        description: 'Analytics, statistics, and activity tracking'
      }
    ],
    components: {
      securitySchemes: {
        BearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'JWT token obtained from Auth Service'
        },
        ServiceToken: {
          type: 'apiKey',
          in: 'header',
          name: 'X-Service-Token',
          description: 'Inter-service communication token'
        }
      },
      schemas: {
        // ================================
        // SUCCESS RESPONSE SCHEMAS
        // ================================
        SuccessResponse: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: true },
            data: { type: 'object' },
            message: { type: 'string', example: 'Operation completed successfully' },
            timestamp: { type: 'string', format: 'date-time', example: '2024-01-20T10:30:00.000Z' }
          }
        },
        ErrorResponse: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: false },
            error: {
              type: 'object',
              properties: {
                code: { type: 'string', example: 'VALIDATION_ERROR' },
                message: { type: 'string', example: 'Validation failed' },
                details: { type: 'object' }
              }
            },
            timestamp: { type: 'string', format: 'date-time' }
          }
        },
        
        // ================================
        // NFT SCHEMAS
        // ================================
        NFT: {
          type: 'object',
          properties: {
            id: { type: 'string', example: 'nft_123456789' },
            tokenId: { type: 'string', example: '1' },
            contractAddress: { type: 'string', example: '0x742d35Cc6629C0532425ea8526a65Cd8E2e9b1c9' },
            collectionId: { type: 'string', example: 'collection_123' },
            ownerId: { type: 'string', example: 'user_123' },
            creatorId: { type: 'string', example: 'user_456' },
            name: { type: 'string', example: 'Amazing Digital Art #1' },
            description: { type: 'string', example: 'A beautiful piece of digital art created with love' },
            mediaType: { 
              type: 'string', 
              enum: ['image', 'video', 'audio', 'document', '3d_model'],
              example: 'image'
            },
            imageUrl: { type: 'string', example: 'https://gateway.pinata.cloud/ipfs/QmHash123' },
            mediaUrl: { type: 'string', example: 'https://gateway.pinata.cloud/ipfs/QmHash456' },
            animationUrl: { type: 'string', example: 'https://gateway.pinata.cloud/ipfs/QmHash789' },
            fileSize: { type: 'integer', example: 2048000 },
            fileFormat: { type: 'string', example: 'png' },
            duration: { type: 'integer', example: 120 },
            dimensions: { type: 'string', example: '1920x1080' },
            metadataUri: { type: 'string', example: 'https://gateway.pinata.cloud/ipfs/QmMetadata123' },
            metadataHash: { type: 'string', example: 'QmMetadata123' },
            mediaIpfsHash: { type: 'string', example: 'QmMedia456' },
            blockchain: { type: 'string', example: 'polygon' },
            tokenStandard: { type: 'string', example: 'ERC721' },
            mintTransactionHash: { type: 'string', example: '0xabcd1234...' },
            blockNumber: { type: 'string', example: '45123456' },
            currentPrice: { type: 'string', example: '1.5' },
            lastSalePrice: { type: 'string', example: '1.0' },
            isForSale: { type: 'boolean', example: true },
            isAuctionActive: { type: 'boolean', example: false },
            isExplicit: { type: 'boolean', example: false },
            isFlagged: { type: 'boolean', example: false },
            moderationStatus: { 
              type: 'string', 
              enum: ['pending', 'approved', 'rejected'],
              example: 'approved'
            },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' },
            attributes: {
              type: 'array',
              items: { $ref: '#/components/schemas/NFTAttribute' }
            },
            collection: { $ref: '#/components/schemas/CollectionSummary' },
            _count: {
              type: 'object',
              properties: {
                likes: { type: 'integer', example: 25 },
                views: { type: 'integer', example: 150 }
              }
            }
          }
        },
        
        CreateNFTRequest: {
          type: 'object',
          required: ['name', 'mediaType', 'imageUrl', 'mediaUrl', 'metadataUri'],
          properties: {
            name: { type: 'string', example: 'My Amazing NFT' },
            description: { type: 'string', example: 'A beautiful digital artwork' },
            collectionId: { type: 'string', example: 'collection_123' },
            mediaType: { 
              type: 'string', 
              enum: ['image', 'video', 'audio', 'document', '3d_model'],
              example: 'image'
            },
            imageUrl: { type: 'string', example: 'https://gateway.pinata.cloud/ipfs/QmHash123' },
            mediaUrl: { type: 'string', example: 'https://gateway.pinata.cloud/ipfs/QmHash456' },
            animationUrl: { type: 'string', example: 'https://gateway.pinata.cloud/ipfs/QmHash789' },
            fileSize: { type: 'integer', example: 2048000 },
            fileFormat: { type: 'string', example: 'png' },
            duration: { type: 'integer', example: 120 },
            dimensions: { type: 'string', example: '1920x1080' },
            metadataUri: { type: 'string', example: 'https://gateway.pinata.cloud/ipfs/QmMetadata123' },
            metadataHash: { type: 'string', example: 'QmMetadata123' },
            mediaIpfsHash: { type: 'string', example: 'QmMedia456' },
            attributes: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  traitType: { type: 'string', example: 'Background' },
                  value: { type: 'string', example: 'Blue' },
                  displayType: { type: 'string', example: 'string' },
                  maxValue: { type: 'string', example: '100' }
                }
              }
            },
            royaltyPercentage: { type: 'number', example: 5.0 }
          }
        },
        
        NFTAttribute: {
          type: 'object',
          properties: {
            id: { type: 'string', example: 'attr_123' },
            traitType: { type: 'string', example: 'Background' },
            value: { type: 'string', example: 'Blue' },
            displayType: { type: 'string', example: 'string' },
            maxValue: { type: 'string', example: '100' }
          }
        },
        
        // ================================
        // COLLECTION SCHEMAS
        // ================================
        Collection: {
          type: 'object',
          properties: {
            id: { type: 'string', example: 'collection_123' },
            name: { type: 'string', example: 'Digital Art Collection' },
            description: { type: 'string', example: 'A curated collection of digital artworks' },
            symbol: { type: 'string', example: 'DAC' },
            contractAddress: { type: 'string', example: '0x742d35Cc6629C0532425ea8526a65Cd8E2e9b1c9' },
            creatorId: { type: 'string', example: 'user_123' },
            ownerId: { type: 'string', example: 'user_123' },
            imageUrl: { type: 'string', example: 'https://gateway.pinata.cloud/ipfs/QmCollection123' },
            bannerUrl: { type: 'string', example: 'https://gateway.pinata.cloud/ipfs/QmBanner123' },
            websiteUrl: { type: 'string', example: 'https://digitalart.com' },
            maxSupply: { type: 'integer', example: 10000 },
            mintPrice: { type: 'string', example: '0.1' },
            royaltyPercentage: { type: 'string', example: '5.00' },
            isPublic: { type: 'boolean', example: true },
            isVerified: { type: 'boolean', example: false },
            totalVolume: { type: 'string', example: '150.75' },
            floorPrice: { type: 'string', example: '0.5' },
            itemCount: { type: 'integer', example: 1500 },
            ownerCount: { type: 'integer', example: 750 },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' }
          }
        },
        
        CollectionSummary: {
          type: 'object',
          properties: {
            id: { type: 'string', example: 'collection_123' },
            name: { type: 'string', example: 'Digital Art Collection' },
            symbol: { type: 'string', example: 'DAC' },
            imageUrl: { type: 'string', example: 'https://gateway.pinata.cloud/ipfs/QmCollection123' }
          }
        },
        
        CreateCollectionRequest: {
          type: 'object',
          required: ['name', 'symbol'],
          properties: {
            name: { type: 'string', example: 'My NFT Collection' },
            description: { type: 'string', example: 'A collection of amazing NFTs' },
            symbol: { type: 'string', example: 'MNC' },
            imageUrl: { type: 'string', example: 'https://gateway.pinata.cloud/ipfs/QmCollection123' },
            bannerUrl: { type: 'string', example: 'https://gateway.pinata.cloud/ipfs/QmBanner123' },
            websiteUrl: { type: 'string', example: 'https://mynftcollection.com' },
            maxSupply: { type: 'integer', example: 5000 },
            mintPrice: { type: 'string', example: '0.05' },
            royaltyPercentage: { type: 'number', example: 2.5 }
          }
        },
        
        // ================================
        // MARKETPLACE SCHEMAS
        // ================================
        MarketplaceListing: {
          type: 'object',
          properties: {
            id: { type: 'string', example: 'listing_123' },
            nftId: { type: 'string', example: 'nft_123' },
            sellerId: { type: 'string', example: 'user_123' },
            price: { type: 'string', example: '1.5' },
            currency: { type: 'string', example: 'MATIC' },
            listingType: { 
              type: 'string', 
              enum: ['fixed_price', 'auction', 'best_offer'],
              example: 'fixed_price'
            },
            status: { 
              type: 'string', 
              enum: ['active', 'sold', 'cancelled', 'expired'],
              example: 'active'
            },
            startTime: { type: 'string', format: 'date-time' },
            endTime: { type: 'string', format: 'date-time' },
            soldTo: { type: 'string', example: 'user_456' },
            soldPrice: { type: 'string', example: '1.5' },
            soldAt: { type: 'string', format: 'date-time' },
            transactionHash: { type: 'string', example: '0xabcd1234...' },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' },
            nft: { $ref: '#/components/schemas/NFT' }
          }
        },
        
        CreateListingRequest: {
          type: 'object',
          required: ['nftId', 'price'],
          properties: {
            nftId: { type: 'string', example: 'nft_123' },
            price: { type: 'string', example: '1.5' },
            currency: { type: 'string', example: 'MATIC' },
            listingType: { 
              type: 'string', 
              enum: ['fixed_price', 'auction', 'best_offer'],
              example: 'fixed_price'
            },
            endTime: { type: 'string', format: 'date-time' }
          }
        },
        
        Offer: {
          type: 'object',
          properties: {
            id: { type: 'string', example: 'offer_123' },
            nftId: { type: 'string', example: 'nft_123' },
            listingId: { type: 'string', example: 'listing_123' },
            offererId: { type: 'string', example: 'user_456' },
            amount: { type: 'string', example: '1.2' },
            currency: { type: 'string', example: 'MATIC' },
            status: { 
              type: 'string', 
              enum: ['pending', 'accepted', 'rejected', 'expired', 'cancelled'],
              example: 'pending'
            },
            expiresAt: { type: 'string', format: 'date-time' },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' },
            respondedAt: { type: 'string', format: 'date-time' }
          }
        },
        
        // ================================
        // AUCTION SCHEMAS
        // ================================
        Auction: {
          type: 'object',
          properties: {
            id: { type: 'string', example: 'auction_123' },
            nftId: { type: 'string', example: 'nft_123' },
            sellerId: { type: 'string', example: 'user_123' },
            auctionType: { 
              type: 'string', 
              enum: ['english', 'dutch', 'reserve'],
              example: 'english'
            },
            startPrice: { type: 'string', example: '0.5' },
            reservePrice: { type: 'string', example: '1.0' },
            currentPrice: { type: 'string', example: '1.8' },
            startTime: { type: 'string', format: 'date-time' },
            endTime: { type: 'string', format: 'date-time' },
            duration: { type: 'integer', example: 86400 },
            status: { 
              type: 'string', 
              enum: ['active', 'ended', 'cancelled'],
              example: 'active'
            },
            isExtended: { type: 'boolean', example: false },
            winnerId: { type: 'string', example: 'user_789' },
            winningBid: { type: 'string', example: '1.8' },
            finalizedAt: { type: 'string', format: 'date-time' },
            transactionHash: { type: 'string', example: '0xabcd1234...' },
            bidCount: { type: 'integer', example: 15 },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' },
            nft: { $ref: '#/components/schemas/NFT' },
            bids: {
              type: 'array',
              items: { $ref: '#/components/schemas/Bid' }
            }
          }
        },
        
        CreateAuctionRequest: {
          type: 'object',
          required: ['nftId', 'startPrice', 'duration'],
          properties: {
            nftId: { type: 'string', example: 'nft_123' },
            auctionType: { 
              type: 'string', 
              enum: ['english', 'dutch', 'reserve'],
              example: 'english'
            },
            startPrice: { type: 'string', example: '0.5' },
            reservePrice: { type: 'string', example: '1.0' },
            duration: { type: 'integer', example: 86400 },
            startTime: { type: 'string', format: 'date-time' }
          }
        },
        
        Bid: {
          type: 'object',
          properties: {
            id: { type: 'string', example: 'bid_123' },
            auctionId: { type: 'string', example: 'auction_123' },
            nftId: { type: 'string', example: 'nft_123' },
            bidderId: { type: 'string', example: 'user_456' },
            amount: { type: 'string', example: '1.5' },
            currency: { type: 'string', example: 'MATIC' },
            status: { 
              type: 'string', 
              enum: ['active', 'outbid', 'won', 'cancelled'],
              example: 'active'
            },
            isWinning: { type: 'boolean', example: true },
            createdAt: { type: 'string', format: 'date-time' },
            expiresAt: { type: 'string', format: 'date-time' }
          }
        },
        
        PlaceBidRequest: {
          type: 'object',
          required: ['amount'],
          properties: {
            amount: { type: 'string', example: '1.5' },
            currency: { type: 'string', example: 'MATIC' }
          }
        },
        
        // ================================
        // MEDIA & FILE SCHEMAS
        // ================================
        MediaUploadResponse: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: true },
            data: {
              type: 'object',
              properties: {
                ipfsHash: { type: 'string', example: 'QmHash123456' },
                ipfsUrl: { type: 'string', example: 'https://gateway.pinata.cloud/ipfs/QmHash123456' },
                originalFileName: { type: 'string', example: 'artwork.png' },
                fileSize: { type: 'integer', example: 2048000 },
                mimeType: { type: 'string', example: 'image/png' },
                mediaType: { type: 'string', example: 'image' },
                dimensions: { type: 'string', example: '1920x1080' },
                duration: { type: 'integer', example: 120 },
                thumbnails: {
                  type: 'object',
                  properties: {
                    small: { type: 'string', example: 'https://gateway.pinata.cloud/ipfs/QmThumb150' },
                    medium: { type: 'string', example: 'https://gateway.pinata.cloud/ipfs/QmThumb300' },
                    large: { type: 'string', example: 'https://gateway.pinata.cloud/ipfs/QmThumb600' }
                  }
                }
              }
            }
          }
        },
        
        // ================================
        // ANALYTICS & STATS SCHEMAS
        // ================================
        NFTAnalytics: {
          type: 'object',
          properties: {
            nftId: { type: 'string', example: 'nft_123' },
            views: { type: 'integer', example: 1250 },
            likes: { type: 'integer', example: 45 },
            shares: { type: 'integer', example: 12 },
            totalSaleVolume: { type: 'string', example: '15.75' },
            averagePrice: { type: 'string', example: '3.15' },
            saleCount: { type: 'integer', example: 5 },
            lastSalePrice: { type: 'string', example: '2.8' },
            priceHistory: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  price: { type: 'string', example: '2.5' },
                  date: { type: 'string', format: 'date-time' },
                  transactionHash: { type: 'string', example: '0xabcd1234...' }
                }
              }
            }
          }
        },
        
        MarketplaceStats: {
          type: 'object',
          properties: {
            totalNFTs: { type: 'integer', example: 15420 },
            totalCollections: { type: 'integer', example: 850 },
            totalVolume: { type: 'string', example: '125487.65' },
            activeListings: { type: 'integer', example: 3420 },
            activeAuctions: { type: 'integer', example: 156 },
            averagePrice: { type: 'string', example: '2.35' },
            floorPrice: { type: 'string', example: '0.1' },
            topSale: { type: 'string', example: '150.0' },
            last24hVolume: { type: 'string', example: '2547.85' },
            last24hSales: { type: 'integer', example: 142 }
          }
        },
        
        // ================================
        // PAGINATION & SEARCH SCHEMAS
        // ================================
        PaginationMeta: {
          type: 'object',
          properties: {
            page: { type: 'integer', example: 1 },
            limit: { type: 'integer', example: 20 },
            total: { type: 'integer', example: 1500 },
            totalPages: { type: 'integer', example: 75 },
            hasNext: { type: 'boolean', example: true },
            hasPrev: { type: 'boolean', example: false }
          }
        },
        
        SearchFilters: {
          type: 'object',
          properties: {
            search: { type: 'string', example: 'digital art' },
            mediaType: { 
              type: 'string', 
              enum: ['image', 'video', 'audio', 'document', '3d_model'],
              example: 'image'
            },
            priceMin: { type: 'string', example: '0.1' },
            priceMax: { type: 'string', example: '10.0' },
            collectionId: { type: 'string', example: 'collection_123' },
            creatorId: { type: 'string', example: 'user_123' },
            isForSale: { type: 'boolean', example: true },
            category: { type: 'string', example: 'art' },
            sortBy: { 
              type: 'string', 
              enum: ['price', 'created', 'likes', 'views', 'name'],
              example: 'created'
            },
            sortOrder: { 
              type: 'string', 
              enum: ['asc', 'desc'],
              example: 'desc'
            }
          }
        }
      },
      parameters: {
        NFTId: {
          name: 'id',
          in: 'path',
          required: true,
          description: 'NFT unique identifier',
          schema: { type: 'string', example: 'nft_123456789' }
        },
        CollectionId: {
          name: 'id',
          in: 'path',
          required: true,
          description: 'Collection unique identifier',
          schema: { type: 'string', example: 'collection_123456' }
        },
        AuctionId: {
          name: 'id',
          in: 'path',
          required: true,
          description: 'Auction unique identifier',
          schema: { type: 'string', example: 'auction_123456' }
        },
        ListingId: {
          name: 'id',
          in: 'path',
          required: true,
          description: 'Marketplace listing unique identifier',
          schema: { type: 'string', example: 'listing_123456' }
        },
        Page: {
          name: 'page',
          in: 'query',
          description: 'Page number for pagination',
          schema: { type: 'integer', minimum: 1, default: 1, example: 1 }
        },
        Limit: {
          name: 'limit',
          in: 'query',
          description: 'Number of items per page',
          schema: { type: 'integer', minimum: 1, maximum: 100, default: 20, example: 20 }
        }
      },
      responses: {
        Unauthorized: {
          description: 'Authentication required',
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/ErrorResponse' },
              example: {
                success: false,
                error: {
                  code: 'UNAUTHORIZED',
                  message: 'Authentication token required'
                },
                timestamp: '2024-01-20T10:30:00.000Z'
              }
            }
          }
        },
        Forbidden: {
          description: 'Insufficient permissions',
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/ErrorResponse' },
              example: {
                success: false,
                error: {
                  code: 'FORBIDDEN',
                  message: 'Insufficient permissions for this operation'
                },
                timestamp: '2024-01-20T10:30:00.000Z'
              }
            }
          }
        },
        NotFound: {
          description: 'Resource not found',
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/ErrorResponse' },
              example: {
                success: false,
                error: {
                  code: 'NOT_FOUND',
                  message: 'The requested resource was not found'
                },
                timestamp: '2024-01-20T10:30:00.000Z'
              }
            }
          }
        },
        ValidationError: {
          description: 'Validation error',
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/ErrorResponse' },
              example: {
                success: false,
                error: {
                  code: 'VALIDATION_ERROR',
                  message: 'Validation failed',
                  details: {
                    field: 'name',
                    message: 'Name is required'
                  }
                },
                timestamp: '2024-01-20T10:30:00.000Z'
              }
            }
          }
        },
        ServerError: {
          description: 'Internal server error',
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/ErrorResponse' },
              example: {
                success: false,
                error: {
                  code: 'INTERNAL_ERROR',
                  message: 'An unexpected error occurred'
                },
                timestamp: '2024-01-20T10:30:00.000Z'
              }
            }
          }
        }
      }
    },
    security: [
      { BearerAuth: [] }
    ]
  },
  apis: [
    './src/routes/*.ts',
    './src/controllers/*.ts',
    './src/services/*.ts',
    './src/types/*.ts'
  ]
};

export const specs = swaggerJsdoc(options) as any;

export const setupSwagger = (app: Application): void => {
  const swaggerOptions: SwaggerUiOptions = {
    explorer: true,
    customCss: `
      .swagger-ui .topbar { display: none }
      .swagger-ui .info .title { color: #8b5cf6; font-weight: bold; font-size: 2.5rem; }
      .swagger-ui .info .description { margin: 20px 0; line-height: 1.6; }
      .swagger-ui .scheme-container { 
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); 
        color: white;
        padding: 20px; 
        border-radius: 8px; 
        margin: 20px 0;
      }
      .swagger-ui .auth-wrapper { 
        margin: 20px 0; 
        padding: 15px;
        border: 2px solid #8b5cf6;
        border-radius: 8px;
        background: #f8fafc;
      }
      .swagger-ui .opblock.opblock-post { border-color: #10b981; }
      .swagger-ui .opblock.opblock-get { border-color: #3b82f6; }
      .swagger-ui .opblock.opblock-put { border-color: #f59e0b; }
      .swagger-ui .opblock.opblock-delete { border-color: #ef4444; }
      .swagger-ui .tag-operations { margin-bottom: 30px; }
      .swagger-ui .tag { 
        font-size: 1.5rem; 
        font-weight: bold;
        color: #4c1d95;
        margin: 20px 0;
      }
      .swagger-ui .opblock-summary { font-weight: 600; }
      .swagger-ui .parameters-col_description { width: 40%; }
      .swagger-ui .response-col_description { width: 40%; }
      .swagger-ui .btn.authorize { 
        background: #8b5cf6; 
        border-color: #8b5cf6;
        font-weight: bold;
      }
      .swagger-ui .btn.authorize:hover { 
        background: #7c3aed; 
        border-color: #7c3aed;
      }
    `,
    customSiteTitle: '🎨 NFT Service API Documentation',
    customfavIcon: '/favicon.ico',
    swaggerOptions: {
      persistAuthorization: true,
      displayRequestDuration: true,
      filter: true,
      tryItOutEnabled: true,
      supportedSubmitMethods: ['get', 'post', 'put', 'delete', 'patch'],
      docExpansion: 'list',
      defaultModelsExpandDepth: 2,
      defaultModelExpandDepth: 2,
      operationsSorter: 'alpha',
      tagsSorter: 'alpha',
      requestInterceptor: (request: any) => {
        // Auto-add service token for development
        if (config.NODE_ENV === 'development') {
          request.headers['X-Service-Token'] = 'development-nft-service-token';
        }
        return request;
      },
      responseInterceptor: (response: any) => {
        // Log API responses in development
        if (config.DEBUG_MODE) {
          console.log('📡 API Response:', response.status, response.url);
        }
        return response;
      }
    }
  };
  
  // Mount Swagger UI
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(specs, swaggerOptions));
  
  // JSON endpoint for API specification
  app.get('/api-docs.json', (req, res) => {
    res.setHeader('Content-Type', 'application/json');
    res.send(specs);
  });
  
  // Health endpoint for documentation service
  app.get('/api-docs/health', (req, res) => {
    res.json({
      success: true,
      data: {
        service: 'nft-swagger-docs',
        status: 'healthy',
        version: '1.0.0',
        endpoints: {
          docs: '/api-docs',
          json: '/api-docs.json',
          health: '/api-docs/health'
        },
        totalEndpoints: Object.keys((specs as any).paths || {}).length,
        totalSchemas: Object.keys((specs as any).components?.schemas || {}).length,
        lastUpdated: new Date().toISOString()
      }
    });
  });
  
  console.log('🎨 NFT Service Swagger documentation available at http://localhost:7010/api-docs');
  console.log('📄 OpenAPI JSON specification available at http://localhost:7010/api-docs.json');
  console.log('💚 Documentation health check available at http://localhost:7010/api-docs/health');
};

export default { specs, setupSwagger };