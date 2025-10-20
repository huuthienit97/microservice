import { Router } from 'express';
import { SharingController } from '../controllers/sharing.controller';
import { authenticateToken, optionalAuth, userRateLimit } from '../middleware/auth.middleware';
import cors from 'cors';

const router = Router();
const sharingController = new SharingController();

// Protected routes (require authentication)
const protectedRouter = Router();
protectedRouter.use(authenticateToken);
protectedRouter.use(userRateLimit(15 * 60 * 1000, 50));

// Docs moved to routes/docs/sharing.routes.docs.ts
protectedRouter.post('/', sharingController.createShare);

// Docs moved to routes/docs/sharing.routes.docs.ts
protectedRouter.get('/', sharingController.getMyShares);

// Docs moved to routes/docs/sharing.routes.docs.ts
protectedRouter.get('/file/:fileId', sharingController.getFileShares);

// Docs moved to routes/docs/sharing.routes.docs.ts
protectedRouter.put('/:shareId', sharingController.updateShare);

// Docs moved to routes/docs/sharing.routes.docs.ts
protectedRouter.delete('/:shareId', sharingController.deleteShare);

// Public routes (no authentication required)
const publicRouter = Router();
publicRouter.use(optionalAuth); // Optional authentication for logging

// Add CORS support for public sharing routes
publicRouter.use(cors({
  origin: [
    'http://localhost:3001', // Client frontend
    'http://localhost:7001', // Auth service
    'http://localhost:7002', // User service
  ],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-user-id', 'x-user-role']
}));

// Handle OPTIONS preflight requests
publicRouter.options('*', cors({
  origin: [
    'http://localhost:3001',
    'http://localhost:7001',
    'http://localhost:7002',
  ],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-user-id', 'x-user-role']
}));

// Public routes (docs moved to routes/docs/sharing.routes.docs.ts)
publicRouter.post('/:shareToken/access', sharingController.accessShare);
publicRouter.get('/:shareToken/download', sharingController.downloadSharedFile);
publicRouter.get('/:shareToken/preview', sharingController.getSharedPreview);

// Combine protected and public routes
// Mount public routes first (more specific paths like /:shareToken/access)
router.use('', publicRouter);
// Mount protected routes second (general paths like /)
router.use('', protectedRouter);

export default router; 