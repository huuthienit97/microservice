/**
 * Avatar Routes
 * Handles avatar upload and public viewing
 */

import { Router } from 'express';
import { AvatarController } from '../controllers/avatar.controller';
import { authenticateToken } from '../middleware/auth.middleware';
import { upload } from '../middleware/upload.middleware';

const router = Router();
const publicRouter = Router();
const avatarController = new AvatarController();

// ============================================================================
// PUBLIC ROUTES (mount BEFORE auth to keep them public)
// ============================================================================

// Swagger docs moved to routes/docs/avatar.routes.docs.ts
publicRouter.get('/:userId/:size', avatarController.getPublicAvatar);

// Swagger docs moved to routes/docs/avatar.routes.docs.ts
publicRouter.get('/:userId', avatarController.getPublicAvatarUrls);

// Mount public routes first (no auth required)
router.use(publicRouter);

// ============================================================================
// AUTHENTICATED ROUTES
// ============================================================================

// Swagger docs moved to routes/docs/avatar.routes.docs.ts
// Apply auth once for all private avatar routes
router.use(authenticateToken);
router.post('/upload', upload.single('avatar'), avatarController.uploadAvatar);

// Swagger docs moved to routes/docs/avatar.routes.docs.ts
router.get('/my-avatar', avatarController.getMyAvatar);

// Swagger docs moved to routes/docs/avatar.routes.docs.ts
router.delete('/my-avatar', avatarController.deleteMyAvatar);

export default router;