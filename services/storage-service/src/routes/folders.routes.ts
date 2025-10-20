import { Router } from 'express';
import { FoldersController } from '../controllers/folders.controller';
import { authenticateToken, userRateLimit } from '../middleware/auth.middleware';

const router = Router();
const foldersController = new FoldersController();

// Apply authentication & rate limit once
router.use(authenticateToken);
router.use(userRateLimit(15 * 60 * 1000, 100));

// Docs moved to routes/docs/folders.routes.docs.ts
router.post('/', foldersController.createFolder);

// Docs moved to routes/docs/folders.routes.docs.ts
router.get('/', foldersController.getFolders);

// Docs moved to routes/docs/folders.routes.docs.ts
router.put('/:folderId', foldersController.updateFolder);

// Docs moved to routes/docs/folders.routes.docs.ts
router.delete('/:folderId', foldersController.deleteFolder);

// Docs moved to routes/docs/folders.routes.docs.ts
router.get('/:folderId/breadcrumb', foldersController.getFolderBreadcrumb);

// Docs moved to routes/docs/folders.routes.docs.ts
router.get('/:folderId/shares', foldersController.getFolderShares);

export default router; 