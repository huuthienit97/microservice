import { Router } from 'express';
import multer from 'multer';
import { VersionFilesController } from '../../controllers/files/version-files.controller';

const router = Router();
const filesController = new VersionFilesController();

// Configure multer with memory storage for OSS integration
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 100 * 1024 * 1024, // 100MB
    files: 1,
  },
});

router.post('/:fileId/versions', upload.single('file'), filesController.createFileVersion);
router.get('/:fileId/versions', filesController.getFileVersionHistory);
router.post('/:fileId/versions/:versionId/restore', filesController.restoreFileVersion);
router.post('/:fileId/versions/cleanup', filesController.cleanupFileVersions);

export default router;


