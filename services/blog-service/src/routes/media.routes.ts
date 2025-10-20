import { Router } from 'express';
import multer from 'multer';
import { MediaController } from '../controllers/media.controller';
import { MediaService } from '../services/media.service';
import { StorageServiceClient } from '../services/storage-client.service';
import { PrismaClient } from '../../prisma/generated/client';
import { authMiddleware } from '../middleware/auth.middleware';
import { enhancedAuthMiddleware } from '../middleware/enhanced-auth.middleware';

// Multer configuration for file uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB max file size
    files: 1, // Single file upload
  },
  fileFilter: (req, file, cb) => {
    // Allow all file types, validation will be done in the service
    cb(null, true);
  },
});

// Initialize dependencies
const prisma = new PrismaClient();
const storageClient = new StorageServiceClient();
const mediaService = new MediaService(prisma, storageClient);
const mediaController = new MediaController(mediaService);

const router = Router();

// Public routes (no auth required)
router.get('/supported-types', mediaController.getSupportedMediaTypes);
router.get('/health', mediaController.checkStorageHealth);

// Media library routes (protected)
router.get('/library', authMiddleware, enhancedAuthMiddleware, mediaController.getMediaLibrary);

// Blog-specific media routes (protected)
router.post('/blogs/:blogId/media/upload', 
  authMiddleware,
  enhancedAuthMiddleware,
  upload.single('file'), 
  mediaController.uploadMedia
);

router.post('/blogs/:blogId/media', authMiddleware, enhancedAuthMiddleware, mediaController.addMediaToBlog);
router.get('/blogs/:blogId/media', authMiddleware, enhancedAuthMiddleware, mediaController.getBlogMedia);
router.get('/blogs/:blogId/media/stats', authMiddleware, enhancedAuthMiddleware, mediaController.getBlogMediaStats);

router.put('/blogs/:blogId/media/:mediaId', authMiddleware, enhancedAuthMiddleware, mediaController.updateBlogMedia);
router.delete('/blogs/:blogId/media/:mediaId', authMiddleware, enhancedAuthMiddleware, mediaController.removeMediaFromBlog);

// Bulk operations (protected)
router.post('/blogs/:blogId/media/bulk', authMiddleware, enhancedAuthMiddleware, mediaController.bulkMediaOperations);

export default router;