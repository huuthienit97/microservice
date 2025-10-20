import { Router, Request, Response, NextFunction } from 'express';
import multer from 'multer';
import { StorageServiceClient } from '../services/storage-client.service';
import { AppError } from '../utils/AppError';
import { authMiddleware } from '../middleware/auth.middleware';

// Multer configuration for file uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB max file size
    files: 1, // Single file upload
  },
});

const router = Router();
const storageClient = new StorageServiceClient();

/**
 * @swagger
 * tags:
 *   name: Media Management
 *   description: Media file management endpoints (upload, download, sharing)
 */

/**
 * Simplified Media Routes for Blog Service
 * Focus on core functionality without complex type constraints
 */

/**
 * @swagger
 * /api/media/supported-types:
 *   get:
 *     tags: [Media Management]
 *     summary: Get supported media types
 *     description: Retrieve list of supported media file types and upload constraints
 *     responses:
 *       200:
 *         description: Supported media types retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     types:
 *                       type: object
 *                       properties:
 *                         images:
 *                           type: array
 *                           items:
 *                             type: string
 *                           example: ["jpg", "jpeg", "png", "gif", "webp", "svg"]
 *                         documents:
 *                           type: array
 *                           items:
 *                             type: string
 *                           example: ["pdf", "doc", "docx", "txt"]
 *                         videos:
 *                           type: array
 *                           items:
 *                             type: string
 *                           example: ["mp4", "webm", "mov"]
 *                         audio:
 *                           type: array
 *                           items:
 *                             type: string
 *                           example: ["mp3", "wav", "ogg"]
 *                     maxSize:
 *                       type: string
 *                       example: "50MB"
 *                     contexts:
 *                       type: array
 *                       items:
 *                         type: string
 *                       example: ["blog", "blog-draft", "blog-featured", "blog-thumbnail"]
 *                 message:
 *                   type: string
 *                   example: "Supported media types retrieved successfully"
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
// Public routes
router.get('/supported-types', (req: Request, res: Response) => {
  const supportedTypes = storageClient.getSupportedMediaTypes();
  
  res.json({
    success: true,
    data: {
      types: supportedTypes,
      maxSize: '50MB',
      contexts: ['blog', 'blog-draft', 'blog-featured', 'blog-thumbnail'],
    },
    message: 'Supported media types retrieved successfully',
  });
});

/**
 * @swagger
 * /api/media/health:
 *   get:
 *     tags: [Media Management]
 *     summary: Media service health check
 *     description: Check the health status of the storage service integration
 *     responses:
 *       200:
 *         description: Health check completed successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     storageService:
 *                       type: string
 *                       enum: [healthy, unhealthy]
 *                       example: "healthy"
 *                     timestamp:
 *                       type: string
 *                       format: date-time
 *                       example: "2024-01-15T10:30:00.000Z"
 *                 message:
 *                   type: string
 *                   example: "Storage service health check completed"
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get('/health', async (req: Request, res: Response) => {
  const isHealthy = await storageClient.healthCheck();
  
  res.json({
    success: true,
    data: {
      storageService: isHealthy ? 'healthy' : 'unhealthy',
      timestamp: new Date().toISOString(),
    },
    message: 'Storage service health check completed',
  });
});

// Protected routes
router.use(authMiddleware);

/**
 * @swagger
 * /api/media/upload:
 *   post:
 *     tags: [Media Management]
 *     summary: Upload media file
 *     description: Upload a media file to the storage service for use in blogs
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [file]
 *             properties:
 *               file:
 *                 type: string
 *                 format: binary
 *                 description: Media file to upload (max 50MB)
 *               context:
 *                 type: string
 *                 enum:
 *                   - blog
 *                   - blog-draft
 *                   - blog-featured
 *                   - blog-thumbnail
 *                 default: blog
 *                 description: Upload context for organizing files
 *               blogId:
 *                 type: string
 *                 description: Associated blog ID (optional)
 *               organizationId:
 *                 type: string
 *                 description: Organization ID for file association
 *           examples:
 *             blog_image:
 *               summary: Blog post image
 *               value:
 *                 context: "blog"
 *                 blogId: "123e4567-e89b-12d3-a456-426614174000"
 *             featured_image:
 *               summary: Blog featured image
 *               value:
 *                 context: "blog-featured"
 *                 blogId: "123e4567-e89b-12d3-a456-426614174000"
 *     responses:
 *       201:
 *         description: File uploaded successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: string
 *                       description: File ID
 *                     filename:
 *                       type: string
 *                       description: Original filename
 *                     mimeType:
 *                       type: string
 *                       example: "image/jpeg"
 *                     size:
 *                       type: integer
 *                       example: 2048576
 *                       description: File size in bytes
 *                     url:
 *                       type: string
 *                       description: File access URL
 *                     thumbnails:
 *                       type: object
 *                       properties:
 *                         small:
 *                           type: string
 *                         medium:
 *                           type: string
 *                         large:
 *                           type: string
 *                       description: Generated thumbnails (for images)
 *                     uploadedAt:
 *                       type: string
 *                       format: date-time
 *                 message:
 *                   type: string
 *                   example: "File uploaded successfully"
 *       400:
 *         description: Invalid file or missing parameters
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       413:
 *         description: File size too large (max 50MB)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       415:
 *         description: Unsupported media type
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
// Upload file to storage service
router.post('/upload', upload.single('file'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const file = req.file;
    const { context = 'blog', blogId, organizationId } = req.body;
    
    if (!file) {
      throw AppError.badRequest('File is required');
    }

    const authToken = req.headers.authorization?.replace('Bearer ', '');
    if (!authToken) {
      throw AppError.unauthorized('Authentication token required');
    }

    // Validate file
    const validation = storageClient.validateFileForBlog(file);
    if (!validation.valid) {
      throw AppError.badRequest(validation.error!);
    }

    // Upload context
    const uploadContext = {
      blogId,
      userId: (req as any).user?.id,
      organizationId,
      context: context as any,
    };

    const result = await storageClient.uploadFile(file, uploadContext, authToken);

    res.status(201).json({
      success: true,
      data: result,
      message: 'File uploaded successfully',
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/media/library:
 *   get:
 *     tags: [Media Management]
 *     summary: Get media library
 *     description: Retrieve media files from the user's media library with filtering and pagination
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 50
 *         description: Maximum number of files to return
 *       - in: query
 *         name: offset
 *         schema:
 *           type: integer
 *           minimum: 0
 *           default: 0
 *         description: Number of files to skip for pagination
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search query for filename or metadata
 *         example: "screenshot"
 *       - in: query
 *         name: mediaType
 *         schema:
 *           type: string
 *           enum:
 *             - image
 *             - document
 *             - video
 *             - audio
 *         description: Filter by media type
 *     responses:
 *       200:
 *         description: Media library retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: string
 *                       filename:
 *                         type: string
 *                       originalName:
 *                         type: string
 *                       mimeType:
 *                         type: string
 *                       size:
 *                         type: integer
 *                       url:
 *                         type: string
 *                       thumbnails:
 *                         type: object
 *                         properties:
 *                           small:
 *                             type: string
 *                           medium:
 *                             type: string
 *                           large:
 *                             type: string
 *                       uploadedAt:
 *                         type: string
 *                         format: date-time
 *                       context:
 *                         type: string
 *                       isShared:
 *                         type: boolean
 *                 meta:
 *                   type: object
 *                   properties:
 *                     total:
 *                       type: integer
 *                       description: Total number of files matching criteria
 *                     limit:
 *                       type: integer
 *                       description: Requested limit
 *                     offset:
 *                       type: integer
 *                       description: Requested offset
 *                 message:
 *                   type: string
 *                   example: "Media library retrieved successfully"
 *       400:
 *         description: Invalid parameters
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
// Get media library
router.get('/library', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { limit = 50, offset = 0, search, mediaType } = req.query;
    const authToken = req.headers.authorization?.replace('Bearer ', '');
    
    if (!authToken) {
      throw AppError.unauthorized('Authentication token required');
    }

    const userId = (req as any).user?.id;
    const organizationId = (req as any).user?.organizationId;

    const filters = {
      userId,
      organizationId,
      context: 'blog',
      limit: parseInt(limit as string),
      offset: parseInt(offset as string),
      search: search as string,
    };

    const result = await storageClient.getMediaLibrary(filters, authToken);

    res.json({
      success: true,
      data: result.files,
      meta: {
        total: result.total,
        limit: filters.limit,
        offset: filters.offset,
      },
      message: 'Media library retrieved successfully',
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/media/files/{fileId}:
 *   get:
 *     tags: [Media Management]
 *     summary: Get file information
 *     description: Retrieve detailed information about a specific file
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: fileId
 *         required: true
 *         schema:
 *           type: string
 *         description: File ID
 *         example: "123e4567-e89b-12d3-a456-426614174000"
 *     responses:
 *       200:
 *         description: File information retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: string
 *                     filename:
 *                       type: string
 *                     originalName:
 *                       type: string
 *                     mimeType:
 *                       type: string
 *                       example: "image/jpeg"
 *                     size:
 *                       type: integer
 *                       example: 2048576
 *                     dimensions:
 *                       type: object
 *                       properties:
 *                         width:
 *                           type: integer
 *                         height:
 *                           type: integer
 *                       description: Image dimensions (if applicable)
 *                     url:
 *                       type: string
 *                       description: File access URL
 *                     thumbnails:
 *                       type: object
 *                       properties:
 *                         small:
 *                           type: string
 *                         medium:
 *                           type: string
 *                         large:
 *                           type: string
 *                     uploadedAt:
 *                       type: string
 *                       format: date-time
 *                     context:
 *                       type: string
 *                     metadata:
 *                       type: object
 *                       description: Additional file metadata
 *                     isShared:
 *                       type: boolean
 *                     shareUrl:
 *                       type: string
 *                       description: Public share URL (if shared)
 *                 message:
 *                   type: string
 *                   example: "File info retrieved successfully"
 *       400:
 *         description: Invalid file ID
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       404:
 *         description: File not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *   delete:
 *     tags: [Media Management]
 *     summary: Delete file
 *     description: Permanently delete a file from the storage service
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: fileId
 *         required: true
 *         schema:
 *           type: string
 *         description: File ID to delete
 *         example: "123e4567-e89b-12d3-a456-426614174000"
 *     responses:
 *       200:
 *         description: File deleted successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: "File deleted successfully"
 *       400:
 *         description: Invalid file ID
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       403:
 *         description: Forbidden - User doesn't own this file
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       404:
 *         description: File not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
// Get file info
router.get('/files/:fileId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { fileId } = req.params;
    const authToken = req.headers.authorization?.replace('Bearer ', '');
    
    if (!authToken) {
      throw AppError.unauthorized('Authentication token required');
    }

    if (!fileId) {
      throw AppError.badRequest('File ID is required');
    }

    const result = await storageClient.getFileInfo(fileId, authToken);

    res.json({
      success: true,
      data: result,
      message: 'File info retrieved successfully',
    });
  } catch (error) {
    next(error);
  }
});

// Delete file
router.delete('/files/:fileId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { fileId } = req.params;
    const authToken = req.headers.authorization?.replace('Bearer ', '');
    
    if (!authToken) {
      throw AppError.unauthorized('Authentication token required');
    }

    if (!fileId) {
      throw AppError.badRequest('File ID is required');
    }

    const userId = (req as any).user?.id;
    if (!userId) {
      throw AppError.unauthorized('User ID is required');
    }

    await storageClient.deleteFile(fileId, userId, authToken);

    res.json({
      success: true,
      message: 'File deleted successfully',
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/media/files/{fileId}/download:
 *   get:
 *     tags: [Media Management]
 *     summary: Get file download URL
 *     description: Generate a secure download URL for a specific file
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: fileId
 *         required: true
 *         schema:
 *           type: string
 *         description: File ID
 *         example: "123e4567-e89b-12d3-a456-426614174000"
 *     responses:
 *       200:
 *         description: Download URL generated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     downloadUrl:
 *                       type: string
 *                       example: "https://storage.example.com/files/123e4567-e89b-12d3-a456-426614174000/download?token=..."
 *                       description: Secure download URL (expires after time limit)
 *                     expiresAt:
 *                       type: string
 *                       format: date-time
 *                       description: URL expiration time
 *                 message:
 *                   type: string
 *                   example: "Download URL generated successfully"
 *       400:
 *         description: Invalid file ID
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       403:
 *         description: Forbidden - User doesn't have access to this file
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       404:
 *         description: File not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
// Get download URL
router.get('/files/:fileId/download', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { fileId } = req.params;
    const authToken = req.headers.authorization?.replace('Bearer ', '');
    
    if (!authToken) {
      throw AppError.unauthorized('Authentication token required');
    }

    if (!fileId) {
      throw AppError.badRequest('File ID is required');
    }

    const downloadUrl = await storageClient.getDownloadUrl(fileId, authToken);

    res.json({
      success: true,
      data: { downloadUrl },
      message: 'Download URL generated successfully',
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/media/files/{fileId}/share:
 *   post:
 *     tags: [Media Management]
 *     summary: Create public share URL
 *     description: Generate a public share URL for a file that can be accessed without authentication
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: fileId
 *         required: true
 *         schema:
 *           type: string
 *         description: File ID to share
 *         example: "123e4567-e89b-12d3-a456-426614174000"
 *     requestBody:
 *       required: false
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               expiresIn:
 *                 type: string
 *                 enum:
 *                   - "1h"
 *                   - "24h"
 *                   - "7d"
 *                   - "30d"
 *                   - "never"
 *                 default: "never"
 *                 description: Share URL expiration time
 *               password:
 *                 type: string
 *                 description: Optional password protection
 *               allowDownload:
 *                 type: boolean
 *                 default: true
 *                 description: Allow file download via share URL
 *           examples:
 *             simple_share:
 *               summary: Simple public share
 *               value:
 *                 expiresIn: "7d"
 *             protected_share:
 *               summary: Password protected share
 *               value:
 *                 expiresIn: "24h"
 *                 password: "mySecretPassword"
 *                 allowDownload: true
 *     responses:
 *       200:
 *         description: Public share URL created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     shareUrl:
 *                       type: string
 *                       example: "https://storage.example.com/public/shares/abc123def456"
 *                       description: Public share URL
 *                     shareId:
 *                       type: string
 *                       example: "abc123def456"
 *                       description: Share identifier
 *                     expiresAt:
 *                       type: string
 *                       format: date-time
 *                       description: Share expiration time (null if never expires)
 *                     hasPassword:
 *                       type: boolean
 *                       description: Whether share is password protected
 *                     allowDownload:
 *                       type: boolean
 *                       description: Whether download is allowed
 *                     createdAt:
 *                       type: string
 *                       format: date-time
 *                 message:
 *                   type: string
 *                   example: "Public share URL created successfully"
 *       400:
 *         description: Invalid file ID or parameters
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       403:
 *         description: Forbidden - User doesn't own this file
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       404:
 *         description: File not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
// Create public share
router.post('/files/:fileId/share', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { fileId } = req.params;
    const authToken = req.headers.authorization?.replace('Bearer ', '');
    
    if (!authToken) {
      throw AppError.unauthorized('Authentication token required');
    }

    if (!fileId) {
      throw AppError.badRequest('File ID is required');
    }

    const shareUrl = await storageClient.getPublicShareUrl(fileId, authToken);

    res.json({
      success: true,
      data: { shareUrl },
      message: 'Public share URL created successfully',
    });
  } catch (error) {
    next(error);
  }
});

export default router;