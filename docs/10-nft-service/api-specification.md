# API Specification - NFT Service

## 🌐 API Overview

**Base URL**: `http://localhost:7010`  
**API Version**: v1  
**Documentation**: `http://localhost:7010/api-docs` (Swagger UI)  
**Authentication**: JWT Bearer Token  
**Content-Type**: `application/json`

## 📊 Endpoint Summary

| Module | Endpoints | Description |
|--------|-----------|-------------|
| **Health & Info** | 2 | Service health và system info |
| **NFT Management** | 15 | CRUD operations cho NFTs |
| **Collections** | 12 | Collection management |
| **Marketplace** | 12 | Buy/sell operations |
| **Auctions** | 10 | Auction system |
| **Offers** | 8 | Direct offer system |
| **Analytics** | 8 | Market analytics |
| **User Portfolio** | 6 | User NFT management |
| **Admin** | 5 | Admin operations |

**Tổng cộng: 78 API endpoints**

## 🔐 Authentication

### JWT Token Structure
```json
{
  "header": {
    "alg": "HS256",
    "typ": "JWT"
  },
  "payload": {
    "userId": "uuid",
    "role": "user|creator|admin",
    "permissions": ["read", "write", "admin"],
    "walletAddress": "0x...",
    "exp": 1234567890
  }
}
```

### Authorization Levels
- **Public**: No authentication required
- **User**: Valid JWT token
- **Creator**: Creator role + wallet verification
- **Admin**: Admin role + specific permissions

## 🏥 1. Health & System Info

### 1.1 Health Check
```http
GET /health
```
**Public endpoint**

**Response:**
```json
{
  "status": "healthy",
  "service": "nft-service",
  "version": "1.0.0",
  "timestamp": "2024-01-15T10:30:00Z",
  "uptime": 86400,
  "database": {
    "status": "connected",
    "responseTime": "12ms"
  },
  "blockchain": {
    "polygon": {
      "status": "connected",
      "blockNumber": 52847392,
      "gasPrice": "30 gwei"
    }
  },
  "ipfs": {
    "status": "connected",
    "gateway": "https://gateway.pinata.cloud"
  }
}
```

### 1.2 System Information
```http
GET /api/v1/info
```
**Public endpoint**

**Response:**
```json
{
  "success": true,
  "data": {
    "totalNFTs": 15847,
    "totalCollections": 892,
    "totalTransactions": 45623,
    "totalVolume": "1,250,000.50",
    "activeListings": 3421,
    "activeAuctions": 156,
    "topCollections": [
      {
        "id": "uuid",
        "name": "CryptoPunks Polygon",
        "volume24h": "15000.00",
        "floorPrice": "0.5"
      }
    ],
    "stats": {
      "last24h": {
        "sales": 234,
        "volume": "45000.00",
        "averagePrice": "192.31"
      }
    }
  }
}
```

## 🎨 2. NFT Management (15 endpoints)

### 2.1 Get All NFTs
```http
GET /api/v1/nfts?page=1&limit=20&category=art&collection=uuid&owner=address&status=active&sort=price_asc
```
**Public endpoint**

**Query Parameters:**
- `page` (int): Page number (default: 1)
- `limit` (int): Items per page (max: 100, default: 20)
- `category` (string): Filter by category slug
- `collection` (uuid): Filter by collection ID
- `owner` (address): Filter by owner wallet address
- `creator` (address): Filter by creator wallet address
- `status` (enum): active, sold, burned
- `sort` (enum): created_desc, created_asc, price_desc, price_asc, name_asc
- `search` (string): Search in name and description
- `min_price` (decimal): Minimum price filter
- `max_price` (decimal): Maximum price filter

**Response:**
```json
{
  "success": true,
  "data": {
    "nfts": [
      {
        "id": "uuid",
        "tokenId": "12345",
        "contractAddress": "0x...",
        "name": "Awesome NFT #1",
        "description": "A unique digital collectible",
        "image": "https://ipfs.io/ipfs/...",
        "metadataUri": "ipfs://...",
        "owner": {
          "id": "uuid", 
          "walletAddress": "0x...",
          "username": "creator123"
        },
        "creator": {
          "id": "uuid",
          "walletAddress": "0x...", 
          "username": "artist1"
        },
        "collection": {
          "id": "uuid",
          "name": "Art Collection",
          "slug": "art-collection"
        },
        "category": "art",
        "attributes": [
          {
            "traitType": "Background",
            "value": "Blue",
            "rarity": 15.5
          }
        ],
        "currentPrice": "1.5",
        "currency": "MATIC",
        "lastSalePrice": "1.2",
        "status": "active",
        "blockchain": "polygon",
        "isMinted": true,
        "viewCount": 1250,
        "favoriteCount": 89,
        "createdAt": "2024-01-15T10:30:00Z",
        "mintedAt": "2024-01-15T10:35:00Z"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 15847,
      "totalPages": 793,
      "hasNext": true,
      "hasPrev": false
    },
    "filters": {
      "categories": ["art", "gaming", "music"],
      "collections": [
        {"id": "uuid", "name": "Art Collection", "count": 500}
      ],
      "priceRange": {
        "min": "0.01",
        "max": "1000.00"
      }
    }
  }
}
```

### 2.2 Get NFT by ID
```http
GET /api/v1/nfts/:id
```
**Public endpoint**

**Response:**
```json
{
  "success": true,
  "data": {
    "nft": {
      "id": "uuid",
      "tokenId": "12345",
      "contractAddress": "0x...",
      "name": "Awesome NFT #1",
      "description": "A unique digital collectible",
      "image": "https://ipfs.io/ipfs/...",
      "metadataUri": "ipfs://...",
      "metadataHash": "0x...",
      "owner": {
        "id": "uuid",
        "walletAddress": "0x...",
        "username": "creator123",
        "avatar": "https://..."
      },
      "creator": {
        "id": "uuid", 
        "walletAddress": "0x...",
        "username": "artist1",
        "avatar": "https://...",
        "isVerified": true
      },
      "collection": {
        "id": "uuid",
        "name": "Art Collection",
        "slug": "art-collection",
        "contractAddress": "0x...",
        "royaltyPercentage": 10.0,
        "isVerified": true
      },
      "category": {
        "id": "uuid",
        "name": "Digital Art", 
        "slug": "art"
      },
      "attributes": [
        {
          "traitType": "Background",
          "value": "Blue",
          "displayType": "string",
          "rarity": 15.5,
          "occurrenceCount": 234
        }
      ],
      "pricing": {
        "currentPrice": "1.5",
        "currency": "MATIC",
        "lastSalePrice": "1.2",
        "priceHistory": [
          {
            "price": "1.0",
            "timestamp": "2024-01-10T10:00:00Z",
            "type": "mint"
          }
        ]
      },
      "blockchain": {
        "network": "polygon",
        "tokenStandard": "ERC721",
        "mintTransactionHash": "0x..."
      },
      "status": "active",
      "metrics": {
        "viewCount": 1250,
        "favoriteCount": 89,
        "shareCount": 23
      },
      "marketplaceInfo": {
        "isListed": true,
        "listingPrice": "1.5",
        "listingExpiry": "2024-02-15T10:30:00Z"
      },
      "auctionInfo": {
        "isInAuction": false
      },
      "timestamps": {
        "createdAt": "2024-01-15T10:30:00Z",
        "mintedAt": "2024-01-15T10:35:00Z",
        "updatedAt": "2024-01-16T14:20:00Z"
      }
    },
    "relatedNFTs": [
      {
        "id": "uuid",
        "name": "Awesome NFT #2",
        "image": "https://...",
        "currentPrice": "1.8"
      }
    ],
    "activities": [
      {
        "id": "uuid",
        "type": "sale",
        "price": "1.2",
        "from": "0x...",
        "to": "0x...",
        "transactionHash": "0x...",
        "timestamp": "2024-01-16T09:15:00Z"
      }
    ]
  }
}
```

### 2.3 Create/Mint NFT
```http
POST /api/v1/nfts
```
**Auth required: Creator**

**Content-Type**: `multipart/form-data` for file uploads

**Request Body (Form Data):**
```javascript
{
  // Basic NFT Information
  "collectionId": "uuid",
  "name": "My New NFT",  
  "description": "A unique digital artwork",
  "categoryId": "uuid",
  
  // Media Files (Required)
  "mediaFile": File, // Primary media file (image/video/audio/document)
  "mediaType": "image|video|audio|document|3d_model",
  
  // Optional Files
  "thumbnailImage": File, // Custom thumbnail (auto-generated if not provided)
  "coverImage": File, // Cover image for videos/audio
  
  // Media Properties
  "fileFormat": "jpg|png|gif|mp4|mov|mp3|wav|pdf|glb|gltf",
  "duration": 120, // For video/audio (seconds)
  "dimensions": "1920x1080", // For images/videos
  
  // NFT Attributes
  "attributes": JSON.stringify([
    {
      "traitType": "Background",
      "value": "Blue", 
      "displayType": "string"
    },
    {
      "traitType": "Duration",
      "value": "2:00",
      "displayType": "string" 
    }
  ]),
  
  // Minting Options
  "royaltyPercentage": 10.0,
  "mintToWallet": true, // false = lazy mint
  "price": "1.0", // Optional initial listing price
  "currency": "MATIC"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "nft": {
      "id": "uuid",
      "tokenId": "12346",
      "name": "My New NFT",
      "mediaType": "video",
      "mediaUrl": "https://ipfs.io/ipfs/QmMediaFile...",
      "imageUrl": "https://ipfs.io/ipfs/QmThumbnail...", // Thumbnail
      "animationUrl": "https://ipfs.io/ipfs/QmMediaFile...", // For videos/animations
      "metadataUri": "ipfs://QmMetadata...",
      "fileSize": 15728640, // 15MB in bytes
      "fileFormat": "mp4",
      "duration": 120, // 2 minutes
      "dimensions": "1920x1080",
      "status": "pending_mint",
      "processingStatus": {
        "mediaUpload": "completed",
        "thumbnailGeneration": "completed", 
        "metadataCreation": "completed",
        "blockchainMinting": "pending"
      },
      "transactionHash": "0x...",
      "estimatedConfirmation": "2024-01-15T10:35:00Z"
    },
    "message": "NFT creation initiated. Processing media files and minting in progress..."
  }
}
```

### 2.4 Update NFT
```http
PUT /api/v1/nfts/:id
```
**Auth required: Owner or Creator**

**Request Body:**
```json
{
  "name": "Updated NFT Name",
  "description": "Updated description",
  "categoryId": "uuid",
  "attributes": [
    {
      "traitType": "Updated Trait",
      "value": "New Value"
    }
  ]
}
```

### 2.5 Delete/Burn NFT
```http
DELETE /api/v1/nfts/:id
```
**Auth required: Owner**

**Response:**
```json
{
  "success": true,
  "data": {
    "message": "NFT burn initiated",
    "transactionHash": "0x...",
    "estimatedConfirmation": "2024-01-15T10:35:00Z"
  }
}
```

### 2.6 Transfer NFT
```http
POST /api/v1/nfts/:id/transfer
```
**Auth required: Owner**

**Request Body:**
```json
{
  "toAddress": "0x...",
  "message": "Gift for you!"
}
```

### 2.7 Get NFT Metadata
```http
GET /api/v1/nfts/:id/metadata
```
**Public endpoint**

**Response (OpenSea Compatible):**
```json
{
  "name": "Awesome NFT #1",
  "description": "A unique digital collectible",
  "image": "https://ipfs.io/ipfs/QmThumbnail...", // Always present (thumbnail)
  "external_url": "https://marketplace.com/nft/...",
  
  // Media URLs based on type
  "animation_url": "https://ipfs.io/ipfs/QmVideo...", // For videos/animations
  "audio_url": "https://ipfs.io/ipfs/QmAudio...", // For audio files
  "model_url": "https://ipfs.io/ipfs/QmModel...", // For 3D models
  
  // Media properties
  "media_type": "video", // image, video, audio, document, 3d_model
  "file_format": "mp4",
  "file_size": 15728640,
  "duration": 120, // For video/audio
  "dimensions": "1920x1080", // For images/videos
  
  // Standard attributes
  "attributes": [
    {
      "trait_type": "Background",
      "value": "Blue"
    },
    {
      "trait_type": "Duration", 
      "value": "2:00",
      "display_type": "string"
    },
    {
      "trait_type": "Resolution",
      "value": "1920x1080",
      "display_type": "string"
    }
  ],
  
  // Additional metadata for different media types
  "properties": {
    "media": {
      "type": "video/mp4",
      "size": 15728640,
      "duration": 120,
      "codec": "H.264",
      "bitrate": "5000 kbps"
    },
    "creator": {
      "address": "0x...",
      "name": "Artist Name"
    }
  }
}
```

### 2.8 Add to Favorites
```http
POST /api/v1/nfts/:id/favorite
```
**Auth required: User**

### 2.9 Remove from Favorites
```http
DELETE /api/v1/nfts/:id/favorite
```
**Auth required: User**

### 2.10 Get NFT Activities
```http
GET /api/v1/nfts/:id/activities?page=1&limit=20&type=sale
```
**Public endpoint**

**Query Parameters:**
- `type` (enum): mint, transfer, sale, bid, offer, list, delist

### 2.11 Get NFT Price History
```http
GET /api/v1/nfts/:id/price-history?period=7d
```
**Public endpoint**

**Query Parameters:**
- `period` (enum): 24h, 7d, 30d, 90d, 1y, all

### 2.12 Refresh NFT Metadata
```http
POST /api/v1/nfts/:id/refresh-metadata
```
**Auth required: Owner or Creator**

### 2.13 Get Similar NFTs
```http
GET /api/v1/nfts/:id/similar?limit=10
```
**Public endpoint**

### 2.14 Report NFT
```http
POST /api/v1/nfts/:id/report
```
**Auth required: User**

**Request Body:**
```json
{
  "reason": "copyright_infringement|inappropriate_content|spam|fake",
  "description": "Detailed description of the issue"
}
```

### 2.15 Get NFT Valuation
```http
GET /api/v1/nfts/:id/valuation
```
**Auth required: User**

**Response:**
```json
{
  "success": true,
  "data": {
    "estimatedValue": {
      "min": "1.2",
      "max": "1.8",
      "average": "1.5",
      "currency": "MATIC"
    },
    "factors": {
      "collectionFloor": "1.0",
      "rarityScore": 85.5,
      "recentSales": 12,
      "marketTrend": "bullish"
    },
    "confidence": 78.5,
    "lastUpdated": "2024-01-15T10:30:00Z"
  }
}
```

### 2.16 Upload Media for NFT
```http
POST /api/v1/nfts/upload-media
```
**Auth required: Creator**
**Content-Type**: `multipart/form-data`

**Request Body:**
```javascript
{
  "mediaFile": File, // Primary media file
  "mediaType": "image|video|audio|document|3d_model",
  "generateThumbnail": true, // Auto-generate thumbnail
  "compressionLevel": "medium", // low, medium, high
  "thumbnailSize": "300x300" // Custom thumbnail dimensions
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "uploadId": "uuid",
    "mediaUrl": "https://ipfs.io/ipfs/QmMediaFile...",
    "thumbnailUrl": "https://ipfs.io/ipfs/QmThumbnail...",
    "fileInfo": {
      "originalName": "video.mp4",
      "size": 15728640,
      "format": "mp4",
      "duration": 120,
      "dimensions": "1920x1080",
      "codec": "H.264"
    },
    "ipfsHashes": {
      "media": "QmMediaFile...",
      "thumbnail": "QmThumbnail..."
    },
    "processingStatus": "completed"
  }
}
```

### 2.17 Get Media Processing Status
```http
GET /api/v1/nfts/upload-status/:uploadId
```
**Auth required: Creator**

**Response:**
```json
{
  "success": true,
  "data": {
    "uploadId": "uuid",
    "status": "processing", // uploading, processing, completed, failed
    "progress": 75, // 0-100%
    "steps": {
      "fileValidation": "completed",
      "ipfsUpload": "completed", 
      "thumbnailGeneration": "processing",
      "videoCompression": "pending",
      "metadataCreation": "pending"
    },
    "estimatedCompletion": "2024-01-15T10:35:00Z",
    "error": null
  }
}
```

## 📚 3. Collection Management (12 endpoints)

### 3.1 Get All Collections
```http
GET /api/v1/collections?page=1&limit=20&category=art&verified=true&sort=volume_desc
```
**Public endpoint**

**Query Parameters:**
- `page`, `limit`: Pagination
- `category` (string): Filter by category
- `verified` (boolean): Show only verified collections
- `creator` (address): Filter by creator wallet
- `sort` (enum): created_desc, volume_desc, floor_asc, name_asc
- `search` (string): Search collections

### 3.2 Get Collection by ID
```http
GET /api/v1/collections/:id
```
**Public endpoint**

**Response:**
```json
{
  "success": true,
  "data": {
    "collection": {
      "id": "uuid",
      "name": "Art Collection",
      "symbol": "ART",
      "description": "A curated collection of digital art",
      "slug": "art-collection",
      "image": "https://ipfs.io/ipfs/...",
      "banner": "https://ipfs.io/ipfs/...",
      "creator": {
        "id": "uuid",
        "walletAddress": "0x...",
        "username": "artist1",
        "isVerified": true
      },
      "blockchain": "polygon",
      "contractAddress": "0x...",
      "category": {
        "id": "uuid",
        "name": "Digital Art",
        "slug": "art"
      },
      "supply": {
        "maxSupply": 10000,
        "totalSupply": 5420,
        "currentSupply": 5420
      },
      "pricing": {
        "floorPrice": "0.5",
        "currency": "MATIC",
        "volumeTraded": "125000.50",
        "volume24h": "5420.80",
        "volume7d": "35670.25"
      },
      "royalty": {
        "percentage": 10.0,
        "recipient": "0x..."
      },
      "stats": {
        "ownersCount": 3240,
        "listedCount": 890,
        "soldCount": 4530
      },
      "social": {
        "website": "https://...",
        "twitter": "https://twitter.com/...",
        "discord": "https://discord.gg/..."
      },
      "status": "active",
      "isVerified": true,
      "isFeatured": false,
      "createdAt": "2024-01-01T00:00:00Z",
      "launchedAt": "2024-01-05T10:00:00Z"
    },
    "recentSales": [
      {
        "nftId": "uuid",
        "name": "Art #123",
        "price": "1.5",
        "timestamp": "2024-01-15T09:30:00Z"
      }
    ],
    "topOwners": [
      {
        "walletAddress": "0x...",
        "username": "collector1",
        "nftCount": 25
      }
    ]
  }
}
```

### 3.3 Create Collection
```http
POST /api/v1/collections
```
**Auth required: Creator**

**Request Body:**
```json
{
  "name": "My Art Collection",
  "symbol": "MAC",
  "description": "A collection of my digital artworks",
  "categoryId": "uuid",
  "maxSupply": 10000,
  "royaltyPercentage": 10.0,
  "image": "data:image/png;base64,...", // or file upload
  "banner": "data:image/png;base64,...",
  "social": {
    "website": "https://mysite.com",
    "twitter": "https://twitter.com/myhandle",
    "discord": "https://discord.gg/mycommunity"
  }
}
```

### 3.4 Update Collection
```http
PUT /api/v1/collections/:id
```
**Auth required: Creator/Owner**

### 3.5 Get Collection NFTs
```http
GET /api/v1/collections/:id/nfts?page=1&limit=20&status=active&sort=token_id_asc
```
**Public endpoint**

### 3.6 Get Collection Statistics
```http
GET /api/v1/collections/:id/stats?period=7d
```
**Public endpoint**

**Response:**
```json
{
  "success": true,
  "data": {
    "volume": {
      "total": "125000.50",
      "period": "35670.25",
      "change": "+15.5%"
    },
    "sales": {
      "total": 4530,
      "period": 234,
      "change": "+8.2%"
    },
    "floor": {
      "current": "0.5",
      "change": "-5.0%"
    },
    "owners": {
      "total": 3240,
      "change": "+12.1%"
    },
    "listings": {
      "active": 890,
      "change": "+3.5%"
    }
  }
}
```

### 3.7 Get Collection Activities
```http
GET /api/v1/collections/:id/activities?page=1&limit=50&type=sale
```
**Public endpoint**

### 3.8 Follow Collection
```http
POST /api/v1/collections/:id/follow
```
**Auth required: User**

### 3.9 Unfollow Collection
```http
DELETE /api/v1/collections/:id/follow
```
**Auth required: User**

### 3.10 Get Collection Analytics
```http
GET /api/v1/collections/:id/analytics?period=30d
```
**Auth required: Creator/Owner**

### 3.11 Deploy Collection Contract
```http
POST /api/v1/collections/:id/deploy
```
**Auth required: Creator/Owner**

### 3.12 Verify Collection
```http
POST /api/v1/collections/:id/verify
```
**Auth required: Admin**

## 🛒 4. Marketplace Operations (12 endpoints)

### 4.1 Get All Listings
```http
GET /api/v1/marketplace/listings?page=1&limit=20&collection=uuid&min_price=0.1&max_price=10&status=active
```
**Public endpoint**

### 4.2 Create Listing
```http
POST /api/v1/marketplace/listings
```
**Auth required: Owner**

**Request Body:**
```json
{
  "nftId": "uuid",
  "price": "1.5",
  "currency": "MATIC",
  "duration": 604800, // 7 days in seconds
  "isNegotiable": false,
  "reservePrice": "1.0" // Optional
}
```

### 4.3 Update Listing
```http
PUT /api/v1/marketplace/listings/:id
```
**Auth required: Seller**

### 4.4 Cancel Listing
```http
DELETE /api/v1/marketplace/listings/:id
```
**Auth required: Seller**

### 4.5 Buy NFT
```http
POST /api/v1/marketplace/listings/:id/buy
```
**Auth required: User**

**Request Body:**
```json
{
  "paymentMethod": "wallet|card",
  "buyerMessage": "Thank you for this amazing piece!"
}
```

### 4.6 Get Purchase History
```http
GET /api/v1/marketplace/purchases?page=1&limit=20&user=uuid
```
**Auth required: User (own purchases) or Admin**

### 4.7 Get Sales History
```http
GET /api/v1/marketplace/sales?page=1&limit=20&seller=uuid
```
**Auth required: User (own sales) or Admin**

### 4.8 Get Listing Details
```http
GET /api/v1/marketplace/listings/:id
```
**Public endpoint**

### 4.9 Get Market Statistics
```http
GET /api/v1/marketplace/stats?period=24h
```
**Public endpoint**

### 4.10 Get Trending NFTs
```http
GET /api/v1/marketplace/trending?period=24h&limit=10&category=art
```
**Public endpoint**

### 4.11 Get Recently Listed
```http
GET /api/v1/marketplace/recent?limit=20&collection=uuid
```
**Public endpoint**

### 4.12 Search Marketplace
```http
GET /api/v1/marketplace/search?q=crypto+punk&category=art&min_price=1&max_price=100
```
**Public endpoint**

## 🎯 5. Auction System (10 endpoints)

### 5.1 Get All Auctions
```http
GET /api/v1/auctions?page=1&limit=20&status=active&type=english&ending_soon=true
```
**Public endpoint**

**Query Parameters:**
- `status` (enum): scheduled, active, ended, cancelled
- `type` (enum): english, dutch
- `ending_soon` (boolean): Ending within 24 hours
- `collection`, `category`: Filters

### 5.2 Create Auction
```http
POST /api/v1/auctions
```
**Auth required: Owner**

**Request Body:**
```json
{
  "nftId": "uuid",
  "auctionType": "english",
  "startingPrice": "1.0",
  "reservePrice": "1.5",
  "buyoutPrice": "10.0", // Optional instant buy
  "duration": 86400, // 24 hours in seconds
  "bidIncrement": "0.1",
  "autoExtendMinutes": 10,
  "currency": "MATIC"
}
```

### 5.3 Place Bid
```http
POST /api/v1/auctions/:id/bids
```
**Auth required: User**

**Request Body:**
```json
{
  "amount": "2.5",
  "maxAutoBid": "5.0", // Optional auto-bidding
  "currency": "MATIC"
}
```

### 5.4 Get Auction Details
```http
GET /api/v1/auctions/:id
```
**Public endpoint**

**Response:**
```json
{
  "success": true,
  "data": {
    "auction": {
      "id": "uuid",
      "nft": {
        "id": "uuid",
        "name": "Awesome NFT #1",
        "image": "https://...",
        "collection": {
          "name": "Art Collection"
        }
      },
      "auctioneer": {
        "walletAddress": "0x...",
        "username": "seller1"
      },
      "type": "english",
      "pricing": {
        "startingPrice": "1.0",
        "reservePrice": "1.5",
        "currentBid": "2.5",
        "buyoutPrice": "10.0",
        "bidIncrement": "0.1",
        "currency": "MATIC"
      },
      "timing": {
        "startTime": "2024-01-15T10:00:00Z",
        "endTime": "2024-01-16T10:00:00Z",
        "timeRemaining": 43200, // seconds
        "autoExtendMinutes": 10
      },
      "bidding": {
        "totalBids": 15,
        "uniqueBidders": 8,
        "highestBidder": {
          "walletAddress": "0x...",
          "username": "bidder1"
        }
      },
      "status": "active",
      "createdAt": "2024-01-15T09:00:00Z"
    },
    "bidHistory": [
      {
        "id": "uuid",
        "bidder": {
          "walletAddress": "0x...",
          "username": "bidder1"
        },
        "amount": "2.5",
        "isWinning": true,
        "timestamp": "2024-01-15T14:30:00Z",
        "transactionHash": "0x..."
      }
    ]
  }
}
```

### 5.5 Get Auction Bids
```http
GET /api/v1/auctions/:id/bids?page=1&limit=20
```
**Public endpoint**

### 5.6 End Auction
```http
POST /api/v1/auctions/:id/end
```
**Auth required: Auctioneer or System**

### 5.7 Cancel Auction
```http
DELETE /api/v1/auctions/:id
```
**Auth required: Auctioneer (if no bids)**

### 5.8 Claim NFT (Winner)
```http
POST /api/v1/auctions/:id/claim
```
**Auth required: Winning Bidder**

### 5.9 Withdraw Bid
```http
POST /api/v1/auctions/:id/withdraw-bid
```
**Auth required: Bidder (non-winning bids)**

### 5.10 Get User Auctions
```http
GET /api/v1/auctions/user/:userId?status=active&role=seller
```
**Auth required: User (own auctions) or Admin**

**Query Parameters:**
- `role` (enum): seller, bidder
- `status`: Filter by status

## 💰 6. Offer System (8 endpoints)

### 6.1 Make Offer
```http
POST /api/v1/offers
```
**Auth required: User**

**Request Body:**
```json
{
  "nftId": "uuid",
  "price": "1.2",
  "currency": "MATIC",
  "duration": 604800, // 7 days
  "message": "I love this piece and would like to add it to my collection"
}
```

### 6.2 Get NFT Offers
```http
GET /api/v1/nfts/:id/offers?status=pending&page=1&limit=10
```
**Auth required: Owner (to see received offers)**

### 6.3 Accept Offer
```http
POST /api/v1/offers/:id/accept
```
**Auth required: NFT Owner**

### 6.4 Reject Offer
```http
POST /api/v1/offers/:id/reject
```
**Auth required: NFT Owner**

**Request Body:**
```json
{
  "message": "Thank you for your interest, but I'm looking for a higher price"
}
```

### 6.5 Cancel Offer
```http
DELETE /api/v1/offers/:id
```
**Auth required: Offer Maker**

### 6.6 Get User Offers
```http
GET /api/v1/offers/user?type=made&status=pending&page=1&limit=20
```
**Auth required: User**

**Query Parameters:**
- `type` (enum): made, received
- `status` (enum): pending, accepted, rejected, expired, cancelled

### 6.7 Counter Offer
```http
POST /api/v1/offers/:id/counter
```
**Auth required: NFT Owner**

**Request Body:**
```json
{
  "price": "1.8",
  "message": "I appreciate your offer. Would you consider this price?"
}
```

### 6.8 Get Offer Details
```http
GET /api/v1/offers/:id
```
**Auth required: Offer Maker or NFT Owner**

## 📊 7. Analytics & Statistics (8 endpoints)

### 7.1 Market Overview
```http
GET /api/v1/analytics/market?period=24h
```
**Public endpoint**

**Response:**
```json
{
  "success": true,
  "data": {
    "volume": {
      "total": "45000.50",
      "change": "+15.5%",
      "currency": "MATIC"
    },
    "sales": {
      "count": 234,
      "change": "+8.2%"
    },
    "averagePrice": {
      "value": "192.31",
      "change": "+6.8%"
    },
    "activeListings": 3421,
    "activeUsers": 892,
    "topCollections": [
      {
        "id": "uuid",
        "name": "CryptoPunks Polygon",
        "volume": "15000.00",
        "change": "+25.0%"
      }
    ]
  }
}
```

### 7.2 Collection Analytics
```http
GET /api/v1/analytics/collections/:id?period=7d
```
**Public endpoint**

### 7.3 User Analytics
```http
GET /api/v1/analytics/users/:userId?period=30d
```
**Auth required: User (own analytics) or Admin**

### 7.4 Price Analytics
```http
GET /api/v1/analytics/prices?collection=uuid&period=30d&interval=1d
```
**Public endpoint**

### 7.5 Trading Volume
```http
GET /api/v1/analytics/volume?period=90d&interval=1d&collection=uuid
```
**Public endpoint**

### 7.6 Top Traders
```http
GET /api/v1/analytics/top-traders?period=7d&type=volume&limit=10
```
**Public endpoint**

### 7.7 Market Trends
```http
GET /api/v1/analytics/trends?categories=art,gaming&period=30d
```
**Public endpoint**

### 7.8 Platform Metrics
```http
GET /api/v1/analytics/platform?period=30d
```
**Auth required: Admin**

## 👤 8. User Portfolio (6 endpoints)

### 8.1 Get User Portfolio
```http
GET /api/v1/users/:userId/portfolio?category=art&status=owned
```
**Auth required: User (own portfolio) or Public (if public profile)**

**Response:**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "uuid",
      "walletAddress": "0x...",
      "username": "collector1",
      "avatar": "https://...",
      "isVerified": true
    },
    "stats": {
      "totalNFTs": 156,
      "collectionsCount": 12,
      "totalValue": "1250.50",
      "totalSpent": "1100.00",
      "totalEarned": "1350.75"
    },
    "nfts": {
      "owned": [
        {
          "id": "uuid",
          "name": "Awesome NFT #1",
          "image": "https://...",
          "collection": "Art Collection",
          "currentValue": "1.5",
          "purchasePrice": "1.2",
          "pnl": "+25.0%"
        }
      ],
      "created": [
        // NFTs created by user
      ],
      "favorited": [
        // User's favorite NFTs
      ]
    },
    "activities": [
      {
        "type": "purchase",
        "nft": "Awesome NFT #1",
        "price": "1.2",
        "timestamp": "2024-01-15T10:30:00Z"
      }
    ]
  }
}
```

### 8.2 Get Portfolio Value
```http
GET /api/v1/users/:userId/portfolio/value?period=30d
```
**Auth required: User (own portfolio)**

### 8.3 Get Portfolio Performance
```http
GET /api/v1/users/:userId/portfolio/performance?period=90d
```
**Auth required: User (own portfolio)**

### 8.4 Get User Activities
```http
GET /api/v1/users/:userId/activities?type=all&page=1&limit=20
```
**Auth required: User (own activities) or Public**

### 8.5 Get User Stats
```http
GET /api/v1/users/:userId/stats
```
**Public endpoint**

### 8.6 Get User Collections
```http
GET /api/v1/users/:userId/collections?status=active
```
**Public endpoint**

## 🛡️ 9. Admin Operations (5 endpoints)

### 9.1 Platform Statistics
```http
GET /api/v1/admin/stats?period=30d
```
**Auth required: Admin**

### 9.2 User Management
```http
GET /api/v1/admin/users?status=active&verified=false&page=1&limit=50
POST /api/v1/admin/users/:id/verify
POST /api/v1/admin/users/:id/ban
```
**Auth required: Admin**

### 9.3 Content Moderation
```http
GET /api/v1/admin/reports?status=pending&type=nft
POST /api/v1/admin/reports/:id/resolve
POST /api/v1/admin/nfts/:id/hide
```
**Auth required: Admin**

### 9.4 Collection Management
```http
POST /api/v1/admin/collections/:id/verify
POST /api/v1/admin/collections/:id/feature
POST /api/v1/admin/collections/:id/delist
```
**Auth required: Admin**

### 9.5 System Configuration
```http
GET /api/v1/admin/config
PUT /api/v1/admin/config
```
**Auth required: Super Admin**

## 🚨 Error Responses

### Error Format
```json
{
  "success": false,
  "error": {
    "code": "NFT_NOT_FOUND",
    "message": "The requested NFT could not be found",
    "details": "NFT with ID 'uuid' does not exist",
    "field": "nftId", // If field-specific error
    "timestamp": "2024-01-15T10:30:00Z"
  }
}
```

### Common Error Codes
- `UNAUTHORIZED` (401): Authentication required
- `FORBIDDEN` (403): Insufficient permissions
- `NOT_FOUND` (404): Resource not found
- `VALIDATION_ERROR` (400): Invalid input data
- `INSUFFICIENT_BALANCE` (400): Not enough funds
- `NFT_NOT_OWNED` (403): User doesn't own the NFT
- `AUCTION_ENDED` (400): Auction has already ended
- `BID_TOO_LOW` (400): Bid amount too low
- `LISTING_EXPIRED` (400): Listing has expired
- `BLOCKCHAIN_ERROR` (500): Blockchain transaction failed
- `IPFS_ERROR` (500): IPFS upload/retrieval failed

## 📝 Rate Limiting

### Rate Limits by Endpoint Type
- **Public endpoints**: 100 requests/minute
- **Authenticated endpoints**: 300 requests/minute  
- **Trading endpoints**: 50 requests/minute
- **Admin endpoints**: 1000 requests/minute

### Rate Limit Headers
```http
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 95
X-RateLimit-Reset: 1642234800
```

## 🔄 Webhooks

### Available Events
- `nft.minted`
- `nft.transferred`
- `listing.created`
- `listing.sold`
- `auction.created`
- `auction.bid_placed`
- `auction.ended`
- `offer.made`
- `offer.accepted`

### Webhook Payload Example
```json
{
  "event": "listing.sold",
  "timestamp": "2024-01-15T10:30:00Z",
  "data": {
    "listingId": "uuid",
    "nftId": "uuid",
    "seller": "0x...",
    "buyer": "0x...",
    "price": "1.5",
    "currency": "MATIC",
    "transactionHash": "0x..."
  }
}
```

---

*API này được thiết kế để scale với millions of NFTs và thousands of concurrent users, với comprehensive error handling và rate limiting.*