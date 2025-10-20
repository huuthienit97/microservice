/**
 * Blog Media Routes
 * API endpoints for blog media management
 */

import { Router } from 'express';
import multer from 'multer';
import { BlogMediaController } from '../controllers/blog-media.controller';
import BlogMediaService from '../services/blog-media.service';
import BlogMediaRepository from '../repositories/blog-media.repository';
import StorageIntegration from '../integrations/storage.integration';
import { BlogService } from '../services/blog.service';
import BlogRepository from '../repositories/blog.repository';
import { PrismaClient } from '../../prisma/generated/client';
import { 
  authMiddleware, 
  requireMember, 
  requireContentManager, 
  requireOrgAdmin 
} from '../middleware/auth.middleware';

const router = Router();

// Initialize dependencies
const prisma = new PrismaClient();
const blogRepository = new BlogRepository(prisma);
const blogService = new BlogService(blogRepository);
const blogMediaRepository = new BlogMediaRepository(prisma);
const storageIntegration = new StorageIntegration();
const blogMediaService = new BlogMediaService(blogMediaRepository, storageIntegration);

// Wire up circular dependency for media visibility updates
blogService.setBlogMediaService(blogMediaService);

const blogMediaController = new BlogMediaController(blogMediaService, blogService);

// Configure multer for file uploads
const storage = multer.memoryStorage();

const upload = multer({
  storage,
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB max file size
    files: 10, // Max 10 files per upload
  },
  fileFilter: (req, file, cb) => {
    // Allow images, videos, audio, and documents
    const allowedTypes = [
      // Images
      'image/jpeg',
      'image/jpg', 
      'image/png',
      'image/gif',
      'image/webp',
      'image/svg+xml',
      // Videos
      'video/mp4',
      'video/avi',
      'video/mov',
      'video/wmv',
      'video/flv',
      'video/webm',
      // Audio
      'audio/mpeg',
      'audio/wav',
      'audio/ogg',
      'audio/mp3',
      // Documents
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'text/plain',
    ];

    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error(`File type ${file.mimetype} not allowed`));
    }
  },
});

// =============================================
// BLOG MEDIA ROUTES
// =============================================

/**
 * @swagger
 * /api/blogs/{blogId}/media/upload:
 *   post:
 *     tags: [Blog Media]
 *     summary: Upload media file for blog
 *     description: Upload a single media file (image, video, audio, document) for a blog post
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: blogId
 *         required: true
 *         schema:
 *           type: string
 *         description: Blog ID
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - file
 *               - mediaType
 *               - usageType
 *             properties:
 *               file:
 *                 type: string
 *                 format: binary
 *                 description: Media file to upload
 *               mediaType:
 *                 type: string
 *                 enum: [IMAGE, VIDEO, AUDIO, DOCUMENT, EMBED]
 *                 description: Type of media
 *               usageType:
 *                 type: string
 *                 enum: [FEATURED, CONTENT, GALLERY, ATTACHMENT]
 *                 description: How the media will be used
 *               position:
 *                 type: integer
 *                 description: Display position (for gallery/content)
 *               altText:
 *                 type: string
 *                 description: Alt text for accessibility
 *               caption:
 *                 type: string
 *                 description: Media caption
 *               title:
 *                 type: string
 *                 description: Media title
 *               description:
 *                 type: string
 *                 description: Media description
 *     responses:
 *       201:
 *         description: Media uploaded successfully
 *       400:
 *         description: Invalid request or file type
 *       403:
 *         description: Insufficient permissions
 *       500:
 *         description: Upload failed
 */
router.post(
  '/:blogId/media/upload',
  authMiddleware,
  requireMember,
  upload.single('file'),
  blogMediaController.uploadMedia
);

/**
 * @swagger
 * /api/blogs/{blogId}/media/upload-multiple:
 *   post:
 *     tags: [Blog Media]
 *     summary: Upload multiple media files
 *     description: Upload multiple media files for a blog post
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: blogId
 *         required: true
 *         schema:
 *           type: string
 *         description: Blog ID
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - files
 *             properties:
 *               files:
 *                 type: array
 *                 items:
 *                   type: string
 *                   format: binary
 *                 description: Media files to upload
 *               mediaType:
 *                 type: string
 *                 enum: [IMAGE, VIDEO, AUDIO, DOCUMENT]
 *                 default: IMAGE
 *               usageType:
 *                 type: string
 *                 enum: [FEATURED, CONTENT, GALLERY, ATTACHMENT]
 *                 default: GALLERY
 *     responses:
 *       201:
 *         description: Files uploaded successfully
 *       400:
 *         description: Invalid request or file types
 *       403:
 *         description: Insufficient permissions
 */
router.post(
  '/:blogId/media/upload-multiple',
  authMiddleware,
  requireMember,
  upload.array('files', 10),
  blogMediaController.uploadMultipleMedia
);

/**
 * @swagger
 * /api/blogs/{blogId}/media/ckeditor-upload:
 *   post:
 *     tags: [Blog Media]
 *     summary: Upload image for CKEditor
 *     description: Upload image specifically for CKEditor integration
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: blogId
 *         required: true
 *         schema:
 *           type: string
 *         description: Blog ID
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - upload
 *             properties:
 *               upload:
 *                 type: string
 *                 format: binary
 *                 description: Image file for CKEditor
 *     responses:
 *       200:
 *         description: Image uploaded successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 url:
 *                   type: string
 *                   description: Image URL
 *                 alt:
 *                   type: string
 *                   description: Alt text
 *       400:
 *         description: Invalid image file
 *       500:
 *         description: Upload failed
 */
router.post(
  '/:blogId/media/ckeditor-upload',
  authMiddleware,
  requireMember,
  upload.single('upload'),
  blogMediaController.uploadCKEditorImage
);

/**
 * @swagger
 * /api/blogs/{blogId}/media:
 *   get:
 *     tags: [Blog Media]
 *     summary: Get media files for blog
 *     description: Retrieve all media files associated with a blog post
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: blogId
 *         required: true
 *         schema:
 *           type: string
 *         description: Blog ID
 *       - in: query
 *         name: mediaType
 *         schema:
 *           type: string
 *           enum: [IMAGE, VIDEO, AUDIO, DOCUMENT, EMBED]
 *         description: Filter by media type
 *       - in: query
 *         name: usageType
 *         schema:
 *           type: string
 *           enum: [FEATURED, CONTENT, GALLERY, ATTACHMENT]
 *         description: Filter by usage type
 *       - in: query
 *         name: isActive
 *         schema:
 *           type: boolean
 *         description: Filter by active status
 *       - in: query
 *         name: isFeatured
 *         schema:
 *           type: boolean
 *         description: Filter by featured status
 *     responses:
 *       200:
 *         description: Media files retrieved successfully
 *       404:
 *         description: Blog not found
 *       403:
 *         description: Insufficient permissions
 */
router.get(
  '/:blogId/media',
  authMiddleware,
  requireMember,
  blogMediaController.getBlogMedia
);

/**
 * @swagger
 * /api/blogs/{blogId}/media/featured:
 *   get:
 *     tags: [Blog Media]
 *     summary: Get featured image for blog
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: blogId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Featured image retrieved
 */
router.get(
  '/:blogId/media/featured',
  authMiddleware,
  requireMember,
  blogMediaController.getFeaturedImage
);

/**
 * @swagger
 * /api/blogs/{blogId}/media/gallery:
 *   get:
 *     tags: [Blog Media]
 *     summary: Get gallery images for blog
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: blogId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Gallery images retrieved
 */
router.get(
  '/:blogId/media/gallery',
  authMiddleware,
  requireMember,
  blogMediaController.getGalleryImages
);

/**
 * @swagger
 * /api/blogs/{blogId}/media/content:
 *   get:
 *     tags: [Blog Media]
 *     summary: Get content media for blog
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: blogId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Content media retrieved
 */
router.get(
  '/:blogId/media/content',
  authMiddleware,
  requireMember,
  blogMediaController.getContentMedia
);

/**
 * @swagger
 * /api/blogs/{blogId}/media/stats:
 *   get:
 *     tags: [Blog Media]
 *     summary: Get media statistics for blog
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: blogId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Media statistics retrieved
 */
router.get(
  '/:blogId/media/stats',
  authMiddleware,
  requireMember,
  blogMediaController.getMediaStats
);

/**
 * @swagger
 * /api/media/{mediaId}:
 *   patch:
 *     tags: [Blog Media]
 *     summary: Update media file
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: mediaId
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               position:
 *                 type: integer
 *               altText:
 *                 type: string
 *               caption:
 *                 type: string
 *               title:
 *                 type: string
 *               description:
 *                 type: string
 *               isActive:
 *                 type: boolean
 *               isFeatured:
 *                 type: boolean
 *     responses:
 *       200:
 *         description: Media updated successfully
 */
router.patch(
  '/media/:mediaId',
  authMiddleware,
  requireMember,
  blogMediaController.updateMedia
);

/**
 * @swagger
 * /api/media/{mediaId}:
 *   delete:
 *     tags: [Blog Media]
 *     summary: Delete media file
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: mediaId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Media deleted successfully
 */
router.delete(
  '/media/:mediaId',
  authMiddleware,
  requireMember,
  blogMediaController.deleteMedia
);

/**
 * @swagger
 * /api/blogs/{blogId}/media/{mediaId}/featured:
 *   post:
 *     tags: [Blog Media]
 *     summary: Set media as featured image
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: blogId
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: mediaId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Featured image set successfully
 */
router.post(
  '/:blogId/media/:mediaId/featured',
  authMiddleware,
  requireMember,
  blogMediaController.setFeaturedImage
);

/**
 * @swagger
 * /api/blogs/{blogId}/media/reorder:
 *   post:
 *     tags: [Blog Media]
 *     summary: Reorder media files
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: blogId
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - mediaIds
 *             properties:
 *               mediaIds:
 *                 type: array
 *                 items:
 *                   type: string
 *                 description: Array of media IDs in desired order
 *     responses:
 *       200:
 *         description: Media reordered successfully
 */
router.post(
  '/:blogId/media/reorder',
  authMiddleware,
  requireMember,
  blogMediaController.reorderMedia
);

/**
 * @swagger
 * /api/media/{mediaId}/url:
 *   get:
 *     tags: [Blog Media]
 *     summary: Get media file URL
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: mediaId
 *         required: true
 *         schema:
 *           type: string
 *       - in: query
 *         name: size
 *         schema:
 *           type: string
 *           enum: [original, large, medium, small, thumbnail]
 *           default: original
 *         description: Image size (for images only)
 *     responses:
 *       200:
 *         description: Media URL retrieved successfully
 *       404:
 *         description: Media not found
 */
router.get(
  '/media/:mediaId/url',
  authMiddleware,
  requireMember,
  blogMediaController.getMediaUrl
);

/**
 * @swagger
 * /api/blogs/{blogId}/media/update-visibility:
 *   post:
 *     tags: [Blog Media]
 *     summary: Update media visibility based on blog status
 *     description: Manually update all media visibility for a blog based on current blog status and visibility
 *     security:
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: blogId
 *         required: true
 *         schema:
 *           type: string
 *         description: Blog ID
 *     responses:
 *       200:
 *         description: Media visibility updated successfully
 *       404:
 *         description: Blog not found
 *       403:
 *         description: Insufficient permissions
 */
router.post(
  '/:blogId/media/update-visibility',
  authMiddleware,
  requireMember,
  blogMediaController.updateMediaVisibility
);

export default router;