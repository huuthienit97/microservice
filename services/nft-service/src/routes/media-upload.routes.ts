/**
 * @swagger
 * tags:
 *   name: 📱 Media Upload
 *   description: IPFS media upload and processing operations
 */

// Media Upload Routes - API endpoints for IPFS media upload
import { Router } from 'express';
import multer from 'multer';
import mediaUploadController from '../controllers/media-upload.controller';
import { authenticate, requireNFTCreator } from '../middleware/auth.middleware';
import { validate, paramSchemas, commonSchemas } from '../middleware/validation.middleware';
import Joi from 'joi';
import config from '../config';

const router = Router();

// Configure multer for file uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 100 * 1024 * 1024, // 100MB max file size
    files: 10 // Max 10 files per upload
  },
  fileFilter: (req, file, cb) => {
    // Allowed file types
    const allowedTypes = [
      'image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp',
      'video/mp4', 'video/quicktime', 'video/x-msvideo', 'video/webm',
      'audio/mpeg', 'audio/wav', 'audio/flac', 'audio/aac',
      'application/pdf',
      'model/obj', 'model/gltf+json'
    ];

    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error(`Unsupported file type: ${file.mimetype}`));
    }
  }
});

// Media upload validation schemas
const uploadSchemas = {
  singleUpload: {
    body: Joi.object({
      name: Joi.string().min(1).max(100).optional(),
      description: Joi.string().max(1000).optional(),
      attributes: Joi.string().optional(), // JSON string
      generateThumbnail: Joi.string().valid('true', 'false').default('true'),
      thumbnailSize: Joi.string().optional(), // JSON string like '{"width":300,"height":300}'
      createMetadata: Joi.string().valid('true', 'false').default('true'),
      pin: Joi.string().valid('true', 'false').default('true')
    })
  },

  metadataUpload: {
    body: Joi.object({
      metadata: Joi.object().required().messages({
        'any.required': 'Metadata object is required'
      }),
      filename: Joi.string().optional().default('metadata.json')
    })
  }
};

// ================================
// PUBLIC ROUTES (No authentication required)
// ================================

/**
 * @swagger
 * /api/v1/media/status:
 *   get:
 *     summary: 📊 Get IPFS Service Status
 *     description: |
 *       Check the status and health of IPFS service and Pinata integration.
 *       Provides real-time information about service availability and performance.
 *     tags: [📱 Media Upload]
 *     security: []
 *     responses:
 *       200:
 *         description: IPFS service status retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 ipfs:
 *                   type: object
 *                   properties:
 *                     status:
 *                       type: string
 *                       example: "healthy"
 *                     connected:
 *                       type: boolean
 *                       example: true
 *                     responseTime:
 *                       type: number
 *                       example: 123
 *                 pinata:
 *                   type: object
 *                   properties:
 *                     status:
 *                       type: string
 *                       example: "operational"
 *                     apiKeyValid:
 *                       type: boolean
 *                       example: true
 *                     storageUsed:
 *                       type: string
 *                       example: "2.5GB"
 *                     totalPins:
 *                       type: integer
 *                       example: 1247
 *       503:
 *         description: IPFS service is unavailable
 */
// Get IPFS service status
router.get(
  '/status',
  mediaUploadController.getIPFSStatus
);

/**
 * @swagger
 * /api/v1/media/file/{hash}:
 *   get:
 *     summary: 📄 Get File from IPFS
 *     description: |
 *       Retrieve a file directly from IPFS using its hash.
 *       Perfect for accessing uploaded media files for NFT display and verification.
 *       
 *       **Features:**
 *       - Direct IPFS file retrieval
 *       - Support for all media types (images, videos, audio, documents)
 *       - Automatic content-type detection
 *       - Optimized streaming for large files
 *       - Cache-friendly response headers
 *       - CDN compatibility for fast delivery
 *       
 *       **Use Cases:**  
 *       - NFT media display in galleries
 *       - Preview generation and thumbnails
 *       - File validation and verification
 *       - Content moderation review
 *       - Backup and archival access
 *     tags: [📱 Media Upload]
 *     security: []
 *     parameters:
 *       - name: hash
 *         in: path
 *         required: true
 *         description: IPFS hash of the file to retrieve
 *         schema:
 *           type: string
 *           pattern: '^Qm[1-9A-HJ-NP-Za-km-z]{44}|b[A-Za-z2-7]{58}|B[A-Z2-7]{58}|z[1-9A-HJ-NP-Za-km-z]{48}|f[0-9a-f]{50}$'
 *           example: "QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG"
 *     responses:
 *       200:
 *         description: File retrieved successfully
 *         content:
 *           image/*:
 *             schema:
 *               type: string
 *               format: binary
 *           video/*:
 *             schema:
 *               type: string
 *               format: binary
 *           audio/*:
 *             schema:
 *               type: string
 *               format: binary
 *           application/json:
 *             schema:
 *               type: object
 *           application/pdf:
 *             schema:
 *               type: string
 *               format: binary
 *         headers:
 *           Content-Type:
 *             description: MIME type of the retrieved file
 *             schema:
 *               type: string
 *               example: "image/jpeg"
 *           Content-Length:
 *             description: Size of the file in bytes
 *             schema:
 *               type: integer
 *               example: 524288
 *           Cache-Control:
 *             description: Cache control headers for CDN optimization
 *             schema:
 *               type: string
 *               example: "public, max-age=31536000, immutable"
 *           ETag:
 *             description: Entity tag for cache validation
 *             schema:
 *               type: string
 *               example: "\"QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG\""
 *       400:
 *         description: Invalid IPFS hash format
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               success: false
 *               error:
 *                 code: "INVALID_IPFS_HASH"
 *                 message: "Provided hash does not match valid IPFS hash format"
 *       404:
 *         description: File not found on IPFS
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               success: false
 *               error:
 *                 code: "FILE_NOT_FOUND"
 *                 message: "File with this hash was not found on IPFS network"
 *       503:
 *         description: IPFS service unavailable
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               success: false
 *               error:
 *                 code: "IPFS_SERVICE_UNAVAILABLE"
 *                 message: "IPFS service is currently unavailable. Please try again later"
 */
// Get file from IPFS by hash
router.get(
  '/file/:hash',
  validate({ params: paramSchemas.hash }),
  mediaUploadController.getFile
);

/**
 * @swagger
 * /api/v1/media/info/{hash}:
 *   get:
 *     summary: ℹ️ Get Media Information
 *     description: |
 *       Get comprehensive metadata and information about a media file stored on IPFS.
 *       Perfect for understanding file properties before using in NFTs.
 *       
 *       **Information Provided:**
 *       - File type, size, and format details
 *       - Media dimensions (width/height for images/videos)
 *       - Duration for audio/video files
 *       - IPFS pinning status and availability
 *       - Creation timestamp and upload history
 *       - Content hash verification
 *       
 *       **Technical Details:**
 *       - Supports all major media formats
 *       - Real-time IPFS network status
 *       - Performance metrics and access statistics
 *       - Security scan results
 *       - Compatibility information
 *       
 *       **Use Cases:**
 *       - Pre-upload validation and verification
 *       - NFT metadata generation
 *       - Content moderation and review
 *       - Performance optimization
 *       - Quality assurance checks
 *     tags: [📱 Media Upload]
 *     security: []
 *     parameters:
 *       - name: hash
 *         in: path
 *         required: true
 *         description: IPFS hash of the media file
 *         schema:
 *           type: string
 *           pattern: '^Qm[1-9A-HJ-NP-Za-km-z]{44}|b[A-Za-z2-7]{58}|B[A-Z2-7]{58}|z[1-9A-HJ-NP-Za-km-z]{48}|f[0-9a-f]{50}$'
 *           example: "QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG"
 *     responses:
 *       200:
 *         description: Media information retrieved successfully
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
 *                         hash:
 *                           type: string
 *                           example: "QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG"
 *                         fileInfo:
 *                           type: object
 *                           properties:
 *                             name:
 *                               type: string
 *                               example: "digital-landscape-042.jpg"
 *                             type:
 *                               type: string
 *                               example: "image/jpeg"
 *                             size:
 *                               type: integer
 *                               example: 524288
 *                               description: "File size in bytes"
 *                             format:
 *                               type: string
 *                               example: "JPEG"
 *                         mediaProperties:
 *                           type: object
 *                           properties:
 *                             mediaType:
 *                               type: string
 *                               enum: [image, video, audio, document, model_3d]
 *                               example: "image"
 *                             dimensions:
 *                               type: object
 *                               properties:
 *                                 width:
 *                                   type: integer
 *                                   example: 1920
 *                                 height:
 *                                   type: integer
 *                                   example: 1080
 *                                 aspectRatio:
 *                                   type: string
 *                                   example: "16:9"
 *                             duration:
 *                               type: number
 *                               example: 0
 *                               description: "Duration in seconds (0 for images)"
 *                             quality:
 *                               type: object
 *                               properties:
 *                                 resolution:
 *                                   type: string
 *                                   example: "Full HD (1080p)"
 *                                 bitrate:
 *                                   type: integer
 *                                   example: 8000000
 *                                 colorSpace:
 *                                   type: string
 *                                   example: "sRGB"
 *                         ipfsStatus:
 *                           type: object
 *                           properties:
 *                             pinned:
 *                               type: boolean
 *                               example: true
 *                             available:
 *                               type: boolean
 *                               example: true
 *                             nodes:
 *                               type: integer
 *                               example: 12
 *                               description: "Number of IPFS nodes hosting this file"
 *                             lastAccessed:
 *                               type: string
 *                               format: date-time
 *                         uploadInfo:
 *                           type: object
 *                           properties:
 *                             createdAt:
 *                               type: string
 *                               format: date-time
 *                             uploadedBy:
 *                               type: string
 *                               example: "user_123456"
 *                             originalName:
 *                               type: string
 *                               example: "my-artwork.jpg"
 *                             uploadMethod:
 *                               type: string
 *                               enum: [single, batch, metadata]
 *                               example: "single"
 *                         security:
 *                           type: object
 *                           properties:
 *                             scanned:
 *                               type: boolean
 *                               example: true
 *                             safe:
 *                               type: boolean
 *                               example: true
 *                             scanDate:
 *                               type: string
 *                               format: date-time
 *                         usage:
 *                           type: object
 *                           properties:
 *                             accessCount:
 *                               type: integer
 *                               example: 1247
 *                             usedInNFTs:
 *                               type: integer
 *                               example: 3
 *                             lastViewed:
 *                               type: string
 *                               format: date-time
 *       400:
 *         description: Invalid IPFS hash format
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               success: false
 *               error:
 *                 code: "INVALID_IPFS_HASH"
 *                 message: "Provided hash does not match valid IPFS hash format"
 *       404:
 *         description: Media file not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               success: false
 *               error:
 *                 code: "MEDIA_NOT_FOUND"
 *                 message: "Media file with this hash was not found"
 *       503:
 *         description: IPFS service unavailable
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               success: false
 *               error:
 *                 code: "IPFS_SERVICE_UNAVAILABLE"
 *                 message: "IPFS service is currently unavailable"
 */
// Get media info from hash
router.get(
  '/info/:hash',
  validate({ params: paramSchemas.hash }),
  mediaUploadController.getMediaInfo
);

/**
 * @swagger
 * /api/v1/media/validate/{hash}:
 *   get:
 *     summary: ✅ Validate IPFS Hash
 *     description: |
 *       Validate an IPFS hash and check file availability across the network.
 *       Essential for ensuring NFT media integrity and accessibility.
 *       
 *       **Validation Checks:**
 *       - Hash format validation (multiple IPFS versions)
 *       - Network availability verification
 *       - File accessibility testing
 *       - Content integrity verification
 *       - Performance benchmarking
 *       - Security scanning results
 *       
 *       **Features:**
 *       - Support for all IPFS hash formats (v0, v1, CIDv1)
 *       - Real-time network connectivity testing
 *       - Multiple node verification
 *       - Content type detection
 *       - Performance metrics
 *       - Comprehensive report generation
 *       
 *       **Use Cases:**
 *       - Pre-NFT minting validation
 *       - Content integrity verification
 *       - Network availability monitoring
 *       - Quality assurance testing  
 *       - Migration preparation
 *       - Troubleshooting and debugging
 *     tags: [📱 Media Upload]
 *     security: []
 *     parameters:
 *       - name: hash
 *         in: path
 *         required: true
 *         description: IPFS hash to validate
 *         schema:
 *           type: string
 *           pattern: '^Qm[1-9A-HJ-NP-Za-km-z]{44}|b[A-Za-z2-7]{58}|B[A-Z2-7]{58}|z[1-9A-HJ-NP-Za-km-z]{48}|f[0-9a-f]{50}$'
 *           example: "QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG"
 *     responses:
 *       200:
 *         description: Hash validation completed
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
 *                         hash:
 *                           type: string
 *                           example: "QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG"
 *                         validation:
 *                           type: object
 *                           properties:
 *                             isValid:
 *                               type: boolean
 *                               example: true
 *                             hashFormat:
 *                               type: string
 *                               enum: [CIDv0, CIDv1]
 *                               example: "CIDv0"
 *                             hashVersion:
 *                               type: string
 *                               example: "sha2-256"
 *                         availability:
 *                           type: object
 *                           properties:
 *                             accessible:
 *                               type: boolean
 *                               example: true
 *                             nodeCount:
 *                               type: integer
 *                               example: 15
 *                               description: "Number of IPFS nodes hosting this content"
 *                             regions:
 *                               type: array
 *                               items:
 *                                 type: string
 *                               example: ["North America", "Europe", "Asia"]
 *                             lastVerified:
 *                               type: string
 *                               format: date-time
 *                         content:
 *                           type: object
 *                           properties:
 *                             exists:
 *                               type: boolean
 *                               example: true
 *                             size:
 *                               type: integer
 *                               example: 524288
 *                               description: "File size in bytes"
 *                             type:
 *                               type: string
 *                               example: "image/jpeg"
 *                             checksum:
 *                               type: string
 *                               example: "d4f5e6a7b8c9d0e1f2a3b4c5d6e7f8a9"
 *                         performance:
 *                           type: object
 *                           properties:
 *                             responseTime:
 *                               type: number
 *                               example: 142.5
 *                               description: "Average response time in milliseconds"
 *                             downloadSpeed:
 *                               type: number
 *                               example: 3.7
 *                               description: "Download speed in MB/s"
 *                             reliability:
 *                               type: string
 *                               enum: [excellent, good, fair, poor]
 *                               example: "excellent"
 *                         security:
 *                           type: object
 *                           properties:
 *                             scanned:
 *                               type: boolean
 *                               example: true
 *                             safe:
 *                               type: boolean
 *                               example: true
 *                             threatLevel:
 *                               type: string
 *                               enum: [none, low, medium, high, critical]
 *                               example: "none"
 *                             scanDate:
 *                               type: string
 *                               format: date-time
 *                         recommendations:
 *                           type: array
 *                           items:
 *                             type: string
 *                           example: ["Consider pinning for better availability", "File is ready for NFT minting"]
 *       400:
 *         description: Invalid hash format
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
 *                         hash:
 *                           type: string
 *                         validation:
 *                           type: object
 *                           properties:
 *                             isValid:
 *                               type: boolean
 *                               example: false
 *                             error:
 *                               type: string
 *                               example: "Invalid hash format: does not match any known IPFS hash pattern"
 *                             suggestions:
 *                               type: array
 *                               items:
 *                                 type: string
 *                               example: ["Check hash format", "Ensure complete hash string", "Verify hash source"]
 *       503:
 *         description: IPFS service unavailable
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               success: false
 *               error:
 *                 code: "IPFS_SERVICE_UNAVAILABLE"
 *                 message: "Unable to connect to IPFS network for validation"
 */
// Validate IPFS hash
router.get(
  '/validate/:hash',
  validate({ params: paramSchemas.hash }),
  mediaUploadController.validateHash
);

// ================================
// AUTHENTICATED ROUTES
// ================================

/**
 * @swagger
 * /api/v1/media/upload:
 *   post:
 *     summary: 📤 Upload Single Media File
 *     description: |
 *       Upload a single media file to IPFS with comprehensive processing and metadata generation.
 *       Perfect for individual NFT creation and high-quality media management.
 *       
 *       **Supported Media Types:**
 *       - 🖼️ **Images**: JPEG, PNG, GIF, WebP, SVG (up to 50MB)
 *       - 🎥 **Videos**: MP4, WebM, MOV, AVI (up to 500MB)
 *       - 🎵 **Audio**: MP3, WAV, FLAC, OGG (up to 100MB)
 *       - 📄 **Documents**: PDF, TXT, JSON (up to 10MB)
 *       - 🎯 **3D Models**: GLB, GLTF, OBJ (up to 100MB)
 *       
 *       **Processing Features:**
 *       - Automatic IPFS upload and pinning
 *       - Smart thumbnail generation
 *       - Metadata extraction and validation
 *       - Content type detection
 *       - Quality optimization
 *       - Security scanning
 *       
 *       **Quality Enhancements:**
 *       - Image optimization and compression
 *       - Video transcoding for web compatibility
 *       - Audio normalization and format conversion
 *       - Progressive loading optimization
 *       - CDN-friendly formatting
 *     tags: [📱 Media Upload]
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - file
 *             properties:
 *               file:
 *                 type: string
 *                 format: binary
 *                 description: Media file to upload (max 500MB)
 *               name:
 *                 type: string
 *                 description: Custom name for the uploaded file
 *                 example: "Digital Landscape Masterpiece"
 *               description:
 *                 type: string
 *                 description: Description of the media content
 *                 example: "A stunning digital landscape featuring sunset mountains"
 *               generateThumbnail:
 *                 type: string
 *                 enum: ["true", "false"]
 *                 default: "true"
 *                 description: Whether to generate thumbnail automatically
 *               thumbnailSize:
 *                 type: string
 *                 enum: ["small", "medium", "large"]
 *                 default: "medium"
 *                 description: Thumbnail size preference
 *               pin:
 *                 type: string
 *                 enum: ["true", "false"]
 *                 default: "true"
 *                 description: Whether to pin the file on IPFS for persistence
 *               optimize:
 *                 type: string
 *                 enum: ["true", "false"]
 *                 default: "true"
 *                 description: Whether to optimize the file for web delivery
 *           examples:
 *             imageUpload:
 *               summary: Upload image with optimization
 *               value:
 *                 file: "[binary image data]"
 *                 name: "Sunset Landscape"
 *                 description: "Beautiful sunset over mountain landscape"
 *                 generateThumbnail: "true"
 *                 optimize: "true"
 *             videoUpload:
 *               summary: Upload video file
 *               value:
 *                 file: "[binary video data]"
 *                 name: "Nature Documentary Clip"
 *                 description: "Short nature documentary segment"
 *                 generateThumbnail: "true"
 *                 pin: "true"
 *     responses:
 *       200:
 *         description: File uploaded successfully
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
 *                         upload:
 *                           type: object
 *                           properties:
 *                             id:
 *                               type: string
 *                               example: "upload_123456789"
 *                             status:
 *                               type: string
 *                               enum: [completed, processing, failed]
 *                               example: "completed"
 *                         file:
 *                           type: object
 *                           properties:
 *                             hash:
 *                               type: string
 *                               example: "QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG"
 *                             name:
 *                               type: string
 *                               example: "Sunset Landscape"
 *                             originalName:
 *                               type: string
 *                               example: "sunset-landscape-4k.jpg"
 *                             type:
 *                               type: string
 *                               example: "image/jpeg"
 *                             size:
 *                               type: integer
 *                               example: 2048576
 *                             url:
 *                               type: string
 *                               example: "https://ipfs.io/ipfs/QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG"
 *                         processing:
 *                           type: object
 *                           properties:
 *                             thumbnail:
 *                               type: object
 *                               properties:
 *                                 generated:
 *                                   type: boolean
 *                                   example: true
 *                                 hash:
 *                                   type: string
 *                                   example: "QmThumbnailHashExample123456"
 *                                 url:
 *                                   type: string
 *                                   example: "https://ipfs.io/ipfs/QmThumbnailHashExample123456"
 *                                 dimensions:
 *                                   type: object
 *                                   properties:
 *                                     width:
 *                                       type: integer
 *                                       example: 300
 *                                     height:
 *                                       type: integer
 *                                       example: 200
 *                             optimization:
 *                               type: object
 *                               properties:
 *                                 applied:
 *                                   type: boolean
 *                                   example: true
 *                                 originalSize:
 *                                   type: integer
 *                                   example: 5242880
 *                                 optimizedSize:
 *                                   type: integer
 *                                   example: 2048576
 *                                 compressionRatio:
 *                                   type: string
 *                                   example: "60.9%"
 *                         ipfs:
 *                           type: object
 *                           properties:
 *                             pinned:
 *                               type: boolean
 *                               example: true
 *                             nodes:
 *                               type: integer
 *                               example: 8
 *                             uploadTime:
 *                               type: number
 *                               example: 2.34
 *                               description: "Upload time in seconds"
 *                         metadata:
 *                           type: object
 *                           properties:
 *                             extractedAt:
 *                               type: string
 *                               format: date-time
 *                             properties:
 *                               type: object
 *                               properties:
 *                                 dimensions:
 *                                   type: string
 *                                   example: "1920x1080"
 *                                 colorProfile:
 *                                   type: string
 *                                   example: "sRGB"
 *                                 hasAlpha:
 *                                   type: boolean
 *                                   example: false
 *       400:
 *         description: Invalid file or upload parameters
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               fileTooLarge:
 *                 summary: File size exceeds limit
 *                 value:
 *                   success: false
 *                   error:
 *                     code: "FILE_TOO_LARGE"
 *                     message: "File size (600MB) exceeds maximum limit (500MB)"
 *               unsupportedFormat:
 *                 summary: Unsupported file format
 *                 value:
 *                   success: false
 *                   error:
 *                     code: "UNSUPPORTED_FORMAT"
 *                     message: "File format .xyz is not supported"
 *               missingFile:
 *                 summary: No file provided
 *                 value:
 *                   success: false
 *                   error:
 *                     code: "MISSING_FILE"
 *                     message: "No file was provided in the request"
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
 *                 code: "INSUFFICIENT_PERMISSIONS"
 *                 message: "NFT Creator permission required for media upload"
 *       413:
 *         description: File too large
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               success: false
 *               error:
 *                 code: "PAYLOAD_TOO_LARGE"
 *                 message: "File size exceeds server upload limit"
 *       503:
 *         description: Upload service unavailable
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               success: false
 *               error:
 *                 code: "UPLOAD_SERVICE_UNAVAILABLE"
 *                 message: "File upload service is temporarily unavailable"
 */
// Upload single media file
router.post(
  '/upload',
  authenticate,
  requireNFTCreator,
  upload.single('file'),
  validate(uploadSchemas.singleUpload),
  mediaUploadController.uploadMedia
);

/**
 * @swagger
 * /api/v1/media/upload/batch:
 *   post:
 *     summary: 📚 Batch Upload Media Files
 *     description: |
 *       Upload multiple media files to IPFS in a single operation.
 *       Ideal for creating collections or uploading multiple assets efficiently.
 *       
 *       **Features:**
 *       - Upload up to 10 files simultaneously
 *       - Individual metadata for each file
 *       - Batch processing with progress tracking
 *       - Atomic operation - all files succeed or all fail
 *     tags: [📱 Media Upload]
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               files:
 *                 type: array
 *                 items:
 *                   type: string
 *                   format: binary
 *                 description: Array of media files to upload (max 10)
 *               generateThumbnail:
 *                 type: string
 *                 enum: ["true", "false"]
 *                 default: "true"
 *               createMetadata:
 *                 type: string
 *                 enum: ["true", "false"]
 *                 default: "true"
 *               pin:
 *                 type: string
 *                 enum: ["true", "false"]
 *                 default: "true"
 *               name_0:
 *                 type: string
 *                 description: Name for first file
 *               description_0:
 *                 type: string
 *                 description: Description for first file
 *               name_1:
 *                 type: string
 *                 description: Name for second file
 *     responses:
 *       200:
 *         description: Batch upload completed successfully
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
 *                         uploads:
 *                           type: array
 *                           items:
 *                             $ref: '#/components/schemas/MediaUploadResponse'
 *                         batchId:
 *                           type: string
 *                           example: "batch_123456"
 *                         totalFiles:
 *                           type: integer
 *                           example: 5
 *                         totalSize:
 *                           type: integer
 *                           example: 52428800
 *       400:
 *         $ref: '#/components/responses/ValidationError'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       413:
 *         description: Total batch size too large
 */
// Upload multiple media files
router.post(
  '/upload/batch',
  authenticate,
  requireNFTCreator,
  upload.array('files', 10),
  validate({
    body: Joi.object({
      generateThumbnail: Joi.string().valid('true', 'false').default('true'),
      thumbnailSize: Joi.string().optional(),
      createMetadata: Joi.string().valid('true', 'false').default('true'),
      pin: Joi.string().valid('true', 'false').default('true')
    }).unknown(true) // Allow dynamic fields like name_0, description_0, etc.
  }),
  mediaUploadController.uploadBatch
);

/**
 * @swagger
 * /api/v1/media/metadata:
 *   post:
 *     summary: 📋 Upload Metadata Only
 *     description: |
 *       Upload JSON metadata to IPFS without media files. Perfect for NFT metadata management.
 *       
 *       **Use Cases:**
 *       - NFT metadata creation and updates
 *       - Collection metadata management
 *       - Token URI generation
 *       - Metadata standardization
 *       
 *       **Features:**
 *       - OpenSea-compatible metadata format
 *       - Automatic JSON validation
 *       - IPFS storage and pinning
 *       - Metadata versioning support
 *     tags: [📱 Media Upload]
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - metadata
 *             properties:
 *               metadata:
 *                 type: object
 *                 description: NFT metadata object
 *               pin:
 *                 type: boolean
 *                 default: true
 *           examples:
 *             nftMetadata:
 *               summary: NFT metadata example
 *               value:
 *                 metadata:
 *                   name: "Digital Landscape #42"
 *                   description: "A stunning digital landscape featuring sunset mountains"
 *                   image: "ipfs://QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG"
 *                   attributes:
 *                     - trait_type: "Background"
 *                       value: "Sunset"
 *                     - trait_type: "Rarity"
 *                       value: "Epic"
 *                 pin: true
 *     responses:
 *       200:
 *         description: Metadata uploaded successfully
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
 *                         hash:
 *                           type: string
 *                           example: "QmMetadataHashExample123456"
 *                         url:
 *                           type: string  
 *                           example: "https://ipfs.io/ipfs/QmMetadataHashExample123456"
 *                         pinned:
 *                           type: boolean
 *                           example: true
 *       400:
 *         description: Invalid metadata format
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               success: false
 *               error:
 *                 code: "INVALID_METADATA"
 *                 message: "Metadata does not conform to NFT standard format"
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 */
// Upload metadata only
router.post(
  '/metadata',
  authenticate,
  validate(uploadSchemas.metadataUpload),
  mediaUploadController.uploadMetadata
);

/**
 * @swagger
 * /api/v1/media/progress/{uploadId}:
 *   get:
 *     summary: 📊 Get Upload Progress
 *     description: |
 *       Track real-time progress of media upload and processing operations.
 *       Perfect for showing upload progress to users.
 *     tags: [📱 Media Upload]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - name: uploadId
 *         in: path
 *         required: true
 *         description: Upload operation unique identifier
 *         schema:
 *           type: string
 *           format: uuid
 *           example: "123e4567-e89b-12d3-a456-426614174000"
 *     responses:
 *       200:
 *         description: Upload progress retrieved successfully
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
 *                         uploadId:
 *                           type: string
 *                           format: uuid
 *                         status:
 *                           type: string
 *                           enum: [uploading, processing, completed, failed]
 *                           example: "processing"
 *                         progress:
 *                           type: object
 *                           properties:
 *                             percentage:
 *                               type: number
 *                               example: 75.5
 *                             currentStep:
 *                               type: string
 *                               example: "Generating thumbnail"
 *                             totalSteps:
 *                               type: integer
 *                               example: 4
 *                             completedSteps:
 *                               type: integer
 *                               example: 3
 *                         steps:
 *                           type: array
 *                           items:
 *                             type: object
 *                             properties:
 *                               name:
 *                                 type: string
 *                               status:
 *                                 type: string
 *                                 enum: [pending, in_progress, completed, failed]
 *                               duration:
 *                                 type: number
 *                                 description: "Duration in seconds"
 *                           example:
 *                             - name: "File validation"
 *                               status: "completed"
 *                               duration: 0.5
 *                             - name: "IPFS upload"
 *                               status: "completed"
 *                               duration: 2.3
 *                             - name: "Generating thumbnail"
 *                               status: "in_progress"
 *                               duration: null
 *                             - name: "Metadata extraction"
 *                               status: "pending"
 *                               duration: null
 *                         result:
 *                           type: object
 *                           properties:
 *                             hash:
 *                               type: string
 *                               example: "QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG"
 *                             url:
 *                               type: string
 *                               example: "https://ipfs.io/ipfs/QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG"
 *       404:
 *         description: Upload not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               success: false
 *               error:
 *                 code: "UPLOAD_NOT_FOUND"
 *                 message: "Upload with this ID was not found"
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 */
// Get upload progress
router.get(
  '/progress/:uploadId',
  authenticate,
  validate({ 
    params: Joi.object({
      uploadId: Joi.string().uuid().required()
    })
  }),
  mediaUploadController.getUploadProgress
);

/**
 * @swagger
 * /api/v1/media/my-uploads:
 *   get:
 *     summary: 📂 Get My Upload History
 *     description: |
 *       Get comprehensive upload history for the authenticated user.
 *       Perfect for managing uploaded media and tracking usage.
 *     tags: [📱 Media Upload]
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: Upload history retrieved successfully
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
 *                         uploads:
 *                           type: array
 *                           items:
 *                             type: object
 *                             properties:
 *                               id:
 *                                 type: string
 *                               hash:
 *                                 type: string
 *                               name:
 *                                 type: string
 *                               type:
 *                                 type: string
 *                               size:
 *                                 type: integer
 *                               uploadedAt:
 *                                 type: string
 *                                 format: date-time
 *                               status:
 *                                 type: string
 *                                 enum: [completed, processing, failed]
 *                               usedInNFTs:
 *                                 type: integer
 *                         summary:
 *                           type: object
 *                           properties:
 *                             totalUploads:
 *                               type: integer
 *                               example: 47
 *                             totalSize:
 *                               type: integer
 *                               example: 524288000
 *                             storageUsed:
 *                               type: string
 *                               example: "500 MB"
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 */
// Get user's upload history
router.get(
  '/my-uploads',
  authenticate,
  mediaUploadController.getUserUploads
);

// ================================
// IPFS MANAGEMENT ROUTES
// ================================

/**
 * @swagger
 * /api/v1/media/pin/{hash}:
 *   post:
 *     summary: 📌 Pin File to IPFS
 *     description: |
 *       Pin an existing file to IPFS for persistent storage and improved availability.
 *       Essential for ensuring NFT media files remain accessible long-term.
 *     tags: [📱 Media Upload]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - name: hash
 *         in: path
 *         required: true
 *         description: IPFS hash of the file to pin
 *         schema:
 *           type: string
 *           pattern: '^Qm[1-9A-HJ-NP-Za-km-z]{44}|b[A-Za-z2-7]{58}|B[A-Z2-7]{58}|z[1-9A-HJ-NP-Za-km-z]{48}|f[0-9a-f]{50}$'
 *           example: "QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG"
 *     responses:
 *       200:
 *         description: File pinned successfully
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
 *                         hash:
 *                           type: string
 *                           example: "QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG"
 *                         pinned:
 *                           type: boolean
 *                           example: true
 *                         pinnedAt:
 *                           type: string
 *                           format: date-time
 *                         nodes:
 *                           type: integer
 *                           example: 5
 *                           description: "Number of IPFS nodes now hosting this file"
 *       400:
 *         description: Invalid hash or already pinned
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               success: false
 *               error:
 *                 code: "ALREADY_PINNED"
 *                 message: "File is already pinned to IPFS"
 *       404:
 *         description: File not found on IPFS
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               success: false
 *               error:
 *                 code: "FILE_NOT_FOUND"
 *                 message: "File with this hash was not found on IPFS network"
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 */
// Pin existing hash
router.post(
  '/pin/:hash',
  authenticate,
  validate({ params: paramSchemas.hash }),
  mediaUploadController.pinHash
);

/**
 * @swagger
 * /api/v1/media/pin/{hash}:
 *   delete:
 *     summary: 📌❌ Unpin File from IPFS
 *     description: |
 *       Remove pin from an IPFS file. Use with caution as this may affect file availability.
 *       Only unpin files that are no longer needed or have alternative storage.
 *     tags: [📱 Media Upload]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - name: hash
 *         in: path
 *         required: true
 *         description: IPFS hash of the file to unpin
 *         schema:
 *           type: string
 *           pattern: '^Qm[1-9A-HJ-NP-Za-km-z]{44}|b[A-Za-z2-7]{58}|B[A-Z2-7]{58}|z[1-9A-HJ-NP-Za-km-z]{48}|f[0-9a-f]{50}$'
 *           example: "QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG"
 *     responses:
 *       200:
 *         description: File unpinned successfully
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
 *                         hash:
 *                           type: string
 *                           example: "QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG"
 *                         unpinned:
 *                           type: boolean
 *                           example: true
 *                         unpinnedAt:
 *                           type: string
 *                           format: date-time
 *                         warning:
 *                           type: string
 *                           example: "File availability may be reduced after unpinning"
 *       400:
 *         description: File not pinned or cannot be unpinned
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               notPinned:
 *                 summary: File is not pinned
 *                 value:
 *                   success: false
 *                   error:
 *                     code: "NOT_PINNED"
 *                     message: "File is not currently pinned"
 *               usedInNFTs:
 *                 summary: File used in active NFTs
 *                 value:
 *                   success: false
 *                   error:
 *                     code: "FILE_IN_USE"
 *                     message: "Cannot unpin file that is used in active NFTs"
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       404:
 *         description: File not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               success: false
 *               error:
 *                 code: "FILE_NOT_FOUND"
 *                 message: "File with this hash was not found"
 */
// Unpin hash
router.delete(
  '/pin/:hash',
  authenticate,
  validate({ params: paramSchemas.hash }),
  mediaUploadController.unpinHash
);

/**
 * @swagger
 * /api/v1/media/thumbnail/{hash}:
 *   post:
 *     summary: 🖼️ Generate Thumbnail
 *     description: |
 *       Generate a thumbnail for an existing image stored on IPFS.
 *       Perfect for creating preview images and optimizing display performance.
 *       
 *       **Features:**
 *       - Custom dimensions (50px - 2048px)
 *       - Maintains aspect ratio option
 *       - Multiple output formats (JPEG, PNG, WebP)
 *       - Quality optimization
 *       - Automatic IPFS upload and pinning
 *     tags: [📱 Media Upload]
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - name: hash
 *         in: path
 *         required: true
 *         description: IPFS hash of the image file
 *         schema:
 *           type: string
 *           pattern: '^Qm[1-9A-HJ-NP-Za-km-z]{44}|b[A-Za-z2-7]{58}|B[A-Z2-7]{58}|z[1-9A-HJ-NP-Za-km-z]{48}|f[0-9a-f]{50}$'
 *           example: "QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG"
 *       - name: width
 *         in: query
 *         description: Thumbnail width in pixels
 *         schema:
 *           type: integer
 *           minimum: 50
 *           maximum: 2048
 *           default: 300
 *           example: 300
 *       - name: height
 *         in: query
 *         description: Thumbnail height in pixels
 *         schema:
 *           type: integer
 *           minimum: 50
 *           maximum: 2048
 *           default: 300
 *           example: 300
 *       - name: format
 *         in: query
 *         description: Output format for thumbnail
 *         schema:
 *           type: string
 *           enum: [jpeg, png, webp]
 *           default: jpeg
 *           example: "jpeg"
 *       - name: quality
 *         in: query
 *         description: Image quality (1-100, JPEG only)
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 85
 *           example: 85
 *       - name: maintainAspectRatio
 *         in: query
 *         description: Whether to maintain original aspect ratio
 *         schema:
 *           type: boolean
 *           default: true
 *           example: true
 *     responses:
 *       200:
 *         description: Thumbnail generated successfully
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
 *                         original:
 *                           type: object
 *                           properties:
 *                             hash:
 *                               type: string
 *                               example: "QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG"
 *                             dimensions:
 *                               type: object
 *                               properties:
 *                                 width:
 *                                   type: integer
 *                                   example: 1920
 *                                 height:
 *                                   type: integer
 *                                   example: 1080
 *                         thumbnail:
 *                           type: object
 *                           properties:
 *                             hash:
 *                               type: string
 *                               example: "QmThumbnailHashExample123456"
 *                             url:
 *                               type: string
 *                               example: "https://ipfs.io/ipfs/QmThumbnailHashExample123456"
 *                             dimensions:
 *                               type: object
 *                               properties:
 *                                 width:
 *                                   type: integer
 *                                   example: 300
 *                                 height:
 *                                   type: integer
 *                                   example: 169
 *                             format:
 *                               type: string
 *                               example: "jpeg"
 *                             size:
 *                               type: integer
 *                               example: 25600
 *                               description: "File size in bytes"
 *                             quality:
 *                               type: integer
 *                               example: 85
 *                         processing:
 *                           type: object
 *                           properties:
 *                             processingTime:
 *                               type: number
 *                               example: 1.23
 *                               description: "Processing time in seconds"
 *                             compressionRatio:
 *                               type: string
 *                               example: "92.5%"
 *                             pinned:
 *                               type: boolean
 *                               example: true
 *       400:
 *         description: Invalid parameters or unsupported image
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               notAnImage:
 *                 summary: File is not an image
 *                 value:
 *                   success: false
 *                   error:
 *                     code: "NOT_AN_IMAGE"
 *                     message: "File is not a supported image format"
 *               invalidDimensions:
 *                 summary: Invalid thumbnail dimensions
 *                 value:
 *                   success: false
 *                   error:
 *                     code: "INVALID_DIMENSIONS"
 *                     message: "Thumbnail dimensions must be between 50px and 2048px"
 *       404:
 *         description: Image not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               success: false
 *               error:
 *                 code: "IMAGE_NOT_FOUND"
 *                 message: "Image with this hash was not found on IPFS"
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       503:
 *         description: Image processing service unavailable
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               success: false
 *               error:
 *                 code: "PROCESSING_SERVICE_UNAVAILABLE"
 *                 message: "Image processing service is temporarily unavailable"
 */
// Generate thumbnail for existing image
router.post(
  '/thumbnail/:hash',
  authenticate,
  validate({
    params: paramSchemas.hash,
    query: Joi.object({
      width: Joi.number().integer().min(50).max(2048).default(300),
      height: Joi.number().integer().min(50).max(2048).default(300)
    })
  }),
  mediaUploadController.generateThumbnail
);

// ================================
// ADMIN ROUTES
// ================================

// Clean up old uploads (admin only)
router.post(
  '/admin/cleanup',
  authenticate,
  // requireSuperAdmin, // Uncomment when admin middleware is available
  mediaUploadController.cleanupUploads
);

// ================================
// ADVANCED UPLOAD FEATURES (Future enhancement)
// ================================

// Upload with progress tracking (for large files)
// router.post(
//   '/upload/resumable',
//   authenticate,
//   requireNFTCreator,
//   upload.single('chunk'),
//   validate({
//     body: Joi.object({
//       chunkIndex: Joi.number().integer().min(0).required(),
//       totalChunks: Joi.number().integer().min(1).required(),
//       fileName: Joi.string().required(),
//       fileSize: Joi.number().integer().min(1).required(),
//       chunkSize: Joi.number().integer().min(1).required()
//     })
//   }),
//   mediaUploadController.uploadResumable
// );

// Batch processing with queue
// router.post(
//   '/upload/queue',
//   authenticate,
//   requireNFTCreator,
//   upload.array('files', 50),
//   validate({
//     body: Joi.object({
//       priority: Joi.string().valid('low', 'normal', 'high').default('normal'),
//       processAsync: Joi.boolean().default(true),
//       notifyWhenComplete: Joi.boolean().default(true)
//     })
//   }),
//   mediaUploadController.queueBatchUpload
// );

// ================================
// MEDIA PROCESSING ROUTES
// ================================

// Convert image format
// router.post(
//   '/convert/:hash',
//   authenticate,
//   validate({
//     params: paramSchemas.hash,
//     body: Joi.object({
//       format: Joi.string().valid('jpeg', 'png', 'webp', 'gif').required(),
//       quality: Joi.number().integer().min(1).max(100).default(85),
//       width: Joi.number().integer().min(1).max(4096).optional(),
//       height: Joi.number().integer().min(1).max(4096).optional()
//     })
//   }),
//   mediaUploadController.convertImage
// );

// Compress media
// router.post(
//   '/compress/:hash',
//   authenticate,
//   validate({
//     params: paramSchemas.hash,
//     body: Joi.object({
//       compressionLevel: Joi.string().valid('low', 'medium', 'high').default('medium'),
//       targetSize: Joi.number().integer().min(1024).optional() // Target size in bytes
//     })
//   }),
//   mediaUploadController.compressMedia
// );

export default router;