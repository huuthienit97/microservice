// Validation Middleware using Joi
import { Request, Response, NextFunction } from 'express';
import Joi from 'joi';
import { ValidationError } from './error.middleware';

// Validation wrapper
export const validate = (schema: {
  body?: Joi.ObjectSchema;
  params?: Joi.ObjectSchema;
  query?: Joi.ObjectSchema;
  files?: Joi.ObjectSchema;
}) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const errors: string[] = [];

    // Validate request body
    if (schema.body) {
      const { error } = schema.body.validate(req.body, { abortEarly: false });
      if (error) {
        errors.push(...error.details.map(detail => detail.message));
      }
    }

    // Validate request params
    if (schema.params) {
      const { error } = schema.params.validate(req.params, { abortEarly: false });
      if (error) {
        errors.push(...error.details.map(detail => detail.message));
      }
    }

    // Validate query parameters
    if (schema.query) {
      const { error } = schema.query.validate(req.query, { abortEarly: false });
      if (error) {
        errors.push(...error.details.map(detail => detail.message));
      }
    }

    // Validate uploaded files
    if (schema.files && req.files) {
      const { error } = schema.files.validate(req.files, { abortEarly: false });
      if (error) {
        errors.push(...error.details.map(detail => detail.message));
      }
    }

    if (errors.length > 0) {
      return next(new ValidationError(errors.join('; ')));
    }

    next();
  };
};

// Common validation schemas
export const commonSchemas = {
  // MongoDB-style ID validation
  id: Joi.string().required().messages({
    'string.empty': 'ID is required',
    'any.required': 'ID is required'
  }),

  // Ethereum address validation
  ethereumAddress: Joi.string()
    .pattern(/^0x[a-fA-F0-9]{40}$/)
    .required()
    .messages({
      'string.pattern.base': 'Invalid Ethereum address format',
      'any.required': 'Ethereum address is required'
    }),

  // Optional Ethereum address
  optionalEthereumAddress: Joi.string()
    .pattern(/^0x[a-fA-F0-9]{40}$/)
    .optional()
    .messages({
      'string.pattern.base': 'Invalid Ethereum address format'
    }),

  // Pagination
  pagination: Joi.object({
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(20),
    sortBy: Joi.string().optional(),
    sortOrder: Joi.string().valid('asc', 'desc').default('desc')
  }),

  // Price validation (for crypto amounts)
  price: Joi.string()
    .pattern(/^\d+(\.\d{1,18})?$/)
    .required()
    .messages({
      'string.pattern.base': 'Invalid price format (max 18 decimals)',
      'any.required': 'Price is required'
    }),

  // Optional price
  optionalPrice: Joi.string()
    .pattern(/^\d+(\.\d{1,18})?$/)
    .optional()
    .messages({
      'string.pattern.base': 'Invalid price format (max 18 decimals)'
    }),

  // Media type validation
  mediaType: Joi.string()
    .valid('image', 'video', 'audio', 'document', '3d_model')
    .required()
    .messages({
      'any.only': 'Media type must be one of: image, video, audio, document, 3d_model',
      'any.required': 'Media type is required'
    }),

  // File format validation
  fileFormat: Joi.string()
    .pattern(/^[a-zA-Z0-9]+$/)
    .max(10)
    .optional()
    .messages({
      'string.pattern.base': 'Invalid file format',
      'string.max': 'File format too long (max 10 characters)'
    }),

  // URL validation
  url: Joi.string().uri().optional().messages({
    'string.uri': 'Invalid URL format'
  }),

  // Required URL
  requiredUrl: Joi.string().uri().required().messages({
    'string.uri': 'Invalid URL format',
    'any.required': 'URL is required'
  })
};

// Param validation schemas
export const paramSchemas = {
  id: Joi.object({
    id: commonSchemas.id
  }),
  
  userId: Joi.object({
    userId: commonSchemas.id
  }),
  
  collectionId: Joi.object({
    collectionId: commonSchemas.id
  }),
  
  mediaType: Joi.object({
    mediaType: commonSchemas.mediaType
  }),

  hash: Joi.object({
    hash: Joi.string().min(46).max(100).required().messages({
      'string.min': 'IPFS hash must be at least 46 characters',
      'string.max': 'IPFS hash cannot exceed 100 characters',
      'any.required': 'IPFS hash is required'
    })
  })
};

// NFT validation schemas
export const nftSchemas = {
  // Create NFT validation
  createNFT: {
    body: Joi.object({
      name: Joi.string().min(1).max(100).required().messages({
        'string.min': 'NFT name must be at least 1 character',
        'string.max': 'NFT name must be less than 100 characters',
        'any.required': 'NFT name is required'
      }),
      
      description: Joi.string().max(1000).optional().messages({
        'string.max': 'Description must be less than 1000 characters'
      }),
      
      collectionId: commonSchemas.id.optional(),
      
      mediaType: commonSchemas.mediaType,
      
      mediaUrl: commonSchemas.requiredUrl,
      
      imageUrl: commonSchemas.requiredUrl,
      
      animationUrl: commonSchemas.url,
      
      fileSize: Joi.number().integer().min(1).optional().messages({
        'number.min': 'File size must be greater than 0'
      }),
      
      fileFormat: commonSchemas.fileFormat,
      
      duration: Joi.number().integer().min(0).optional().messages({
        'number.min': 'Duration cannot be negative'
      }),
      
      dimensions: Joi.string()
        .pattern(/^\d+x\d+$/)
        .optional()
        .messages({
          'string.pattern.base': 'Dimensions must be in format "1920x1080"'
        }),
      
      attributes: Joi.array().items(
        Joi.object({
          traitType: Joi.string().required(),
          value: Joi.string().required(),
          displayType: Joi.string().valid('string', 'number', 'boost_percentage', 'boost_number', 'date').optional(),
          maxValue: Joi.string().optional()
        })
      ).optional(),
      
      royaltyPercentage: Joi.number().min(0).max(10).optional().messages({
        'number.min': 'Royalty percentage cannot be negative',
        'number.max': 'Royalty percentage cannot exceed 10%'
      })
    })
  },

  // Update NFT validation
  updateNFT: {
    params: Joi.object({
      id: commonSchemas.id
    }),
    body: Joi.object({
      name: Joi.string().min(1).max(100).optional(),
      description: Joi.string().max(1000).optional(),
      isForSale: Joi.boolean().optional(),
      currentPrice: commonSchemas.optionalPrice
    })
  },

  // NFT listing validation
  listNFT: {
    params: Joi.object({
      id: commonSchemas.id
    }),
    body: Joi.object({
      price: commonSchemas.price,
      currency: Joi.string().valid('MATIC', 'ETH', 'USDC').default('MATIC'),
      listingType: Joi.string().valid('fixed_price', 'auction', 'best_offer').required(),
      duration: Joi.number().integer().min(1).max(30).optional().messages({
        'number.min': 'Listing duration must be at least 1 day',
        'number.max': 'Listing duration cannot exceed 30 days'
      }),
      startTime: Joi.date().iso().optional(),
      endTime: Joi.date().iso().optional()
    })
  }
};

// Collection validation schemas
export const collectionSchemas = {
  // Create collection validation
  createCollection: {
    body: Joi.object({
      name: Joi.string().min(1).max(50).required().messages({
        'string.min': 'Collection name must be at least 1 character',
        'string.max': 'Collection name must be less than 50 characters',
        'any.required': 'Collection name is required'
      }),
      
      description: Joi.string().max(500).optional().messages({
        'string.max': 'Description must be less than 500 characters'
      }),
      
      symbol: Joi.string().min(1).max(10).required().messages({
        'string.min': 'Symbol must be at least 1 character',
        'string.max': 'Symbol must be less than 10 characters',
        'any.required': 'Symbol is required'
      }),
      
      imageUrl: commonSchemas.url,
      bannerUrl: commonSchemas.url,
      websiteUrl: commonSchemas.url,
      
      maxSupply: Joi.number().integer().min(1).optional().messages({
        'number.min': 'Max supply must be at least 1'
      }),
      
      mintPrice: commonSchemas.optionalPrice,
      
      royaltyPercentage: Joi.number().min(0).max(10).default(0).messages({
        'number.min': 'Royalty percentage cannot be negative',
        'number.max': 'Royalty percentage cannot exceed 10%'
      }),
      
      isPublic: Joi.boolean().default(true)
    })
  },

  // Update collection validation
  updateCollection: {
    params: Joi.object({
      id: commonSchemas.id
    }),
    body: Joi.object({
      name: Joi.string().min(1).max(50).optional(),
      description: Joi.string().max(500).optional(),
      imageUrl: commonSchemas.url,
      bannerUrl: commonSchemas.url,
      websiteUrl: commonSchemas.url,
      isPublic: Joi.boolean().optional()
    })
  }
};

// Marketplace validation schemas
export const marketplaceSchemas = {
  // Search/filter validation
  searchNFTs: {
    query: Joi.object({
      page: Joi.number().integer().min(1).default(1),
      limit: Joi.number().integer().min(1).max(100).default(20),
      sortBy: Joi.string().optional(),
      sortOrder: Joi.string().valid('asc', 'desc').default('desc'),
      search: Joi.string().max(100).optional(),
      mediaType: Joi.string().valid('image', 'video', 'audio', 'document', '3d_model').optional(),
      priceMin: commonSchemas.optionalPrice,
      priceMax: commonSchemas.optionalPrice,
      collectionId: commonSchemas.id.optional(),
      creatorId: commonSchemas.id.optional(),
      ownerId: commonSchemas.id.optional(),
      isForSale: Joi.boolean().optional(),
      category: Joi.string().optional(),
      type: Joi.string().optional()
    })
  },

  // Make offer validation
  makeOffer: {
    params: Joi.object({
      id: commonSchemas.id
    }),
    body: Joi.object({
      amount: commonSchemas.price,
      currency: Joi.string().valid('MATIC', 'ETH', 'USDC').default('MATIC'),
      expiresIn: Joi.number().integer().min(1).max(30).default(7).messages({
        'number.min': 'Offer must expire in at least 1 day',
        'number.max': 'Offer cannot expire in more than 30 days'
      })
    })
  }
};

// Auction validation schemas
export const auctionSchemas = {
  // Create auction validation
  createAuction: {
    body: Joi.object({
      nftId: commonSchemas.id,
      auctionType: Joi.string().valid('english', 'dutch', 'reserve').required(),
      startPrice: commonSchemas.price,
      reservePrice: commonSchemas.optionalPrice,
      duration: Joi.number().integer().min(1).max(7).required().messages({
        'number.min': 'Auction duration must be at least 1 day',
        'number.max': 'Auction duration cannot exceed 7 days'
      }),
      startTime: Joi.date().iso().min('now').optional().messages({
        'date.min': 'Start time cannot be in the past'
      })
    })
  },

  // Place bid validation
  placeBid: {
    params: Joi.object({
      id: commonSchemas.id
    }),
    body: Joi.object({
      amount: commonSchemas.price
    })
  }
};

// File upload validation
export const fileUploadSchemas = {
  uploadMedia: {
    body: Joi.object({
      mediaType: commonSchemas.mediaType,
      generateThumbnail: Joi.boolean().default(true),
      compressionLevel: Joi.string().valid('low', 'medium', 'high').default('medium'),
      thumbnailSize: Joi.string()
        .pattern(/^\d+x\d+$/)
        .default('300x300')
        .messages({
          'string.pattern.base': 'Thumbnail size must be in format "300x300"'
        })
    })
  }
};

// Wallet validation schemas
export const walletSchemas = {
  linkWallet: {
    body: Joi.object({
      walletAddress: commonSchemas.ethereumAddress,
      signature: Joi.string().required().messages({
        'any.required': 'Signature is required for wallet verification'
      }),
      message: Joi.string().optional()
    })
  },

  verifySignature: {
    body: Joi.object({
      message: Joi.string().required(),
      signature: Joi.string().required(),
      address: commonSchemas.ethereumAddress
    })
  }
};

export default {
  validate,
  commonSchemas,
  paramSchemas,
  nftSchemas,
  collectionSchemas,
  marketplaceSchemas,
  auctionSchemas,
  fileUploadSchemas,
  walletSchemas
};