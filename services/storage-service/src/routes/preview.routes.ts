import { Router } from 'express';
import cors from 'cors';
import { PreviewController } from '../controllers/preview.controller';
import { authenticateToken, optionalAuth, userRateLimit } from '../middleware/auth.middleware';

const router = Router();
const previewController = new PreviewController();

// Protected routes (require authentication)
const protectedRouter = Router();
protectedRouter.use(authenticateToken);
protectedRouter.use(userRateLimit(15 * 60 * 1000, 30));

// Docs moved to routes/docs/preview.routes.docs.ts
protectedRouter.post('/:fileId/generate', previewController.generatePreview);

// Docs moved to routes/docs/preview.routes.docs.ts
protectedRouter.get('/:fileId', previewController.getPreview);

// TODO: Implement batch preview generation
// protectedRouter.post('/batch/generate', previewController.batchGeneratePreviews);

// Public routes for serving preview content (optional auth for access logging)
const publicRouter = Router();

// CORS for public content serving
publicRouter.use(cors({
  origin: [
    'http://localhost:3001', // Client frontend
    'http://localhost:7001', // Auth service
    'http://localhost:7002', // User service
  ],
  credentials: true,
  methods: ['GET', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

publicRouter.use(optionalAuth); // Optional authentication for logging

// Thumbnail serving - authenticated access
protectedRouter.get('/:fileId/thumbnail/:size', previewController.getThumbnail);

// TODO: Implement preview content serving
// publicRouter.get('/:fileId/content', previewController.getPreviewContent);

// Add OPTIONS preflight handling for all routes
router.options('*', cors({
  origin: [
    'http://localhost:3001',
    'http://localhost:7001', 
    'http://localhost:7002',
  ],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-user-id', 'x-user-role']
}));

// Combine protected and public routes
// Mount public routes first (more specific paths like /:fileId/thumbnail/:size)
router.use('', publicRouter);
// Mount protected routes second (general paths like /:fileId/generate)
router.use('', protectedRouter);

export default router; 