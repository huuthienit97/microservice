import { Router } from 'express';
import { PublicFilesController } from '../../controllers/files/public-files.controller';
import { optionalAuthenticateToken } from '../../middleware/auth.middleware';

const router = Router();
const filesController = new PublicFilesController();

// Public download (optional auth for logging/permissions on public files)
router.get('/download/:fileId', optionalAuthenticateToken, filesController.downloadFile);

// Public preview (optional auth for logging/permissions on public files)
router.get('/:fileId/preview', optionalAuthenticateToken, filesController.previewFile);

export default router;


