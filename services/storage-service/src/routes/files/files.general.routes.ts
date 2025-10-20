import { Router } from 'express';
import { GeneralFilesController } from '../../controllers/files/general-files.controller';

const router = Router();
const filesController = new GeneralFilesController();

// Uploads
router.post('/upload', filesController.getSingleUploadMiddleware(), filesController.uploadFile);
router.post('/upload-multiple', filesController.getUploadMiddleware(), filesController.uploadFiles);

// Listing and search
router.get('/', filesController.getFiles);
router.get('/search', filesController.searchFiles);
router.get('/recent', filesController.getRecentFiles);
router.get('/quota', filesController.getQuota);
router.post('/quota/recalculate', filesController.recalculateQuota);

// File CRUD
router.put('/:fileId', filesController.updateFile);
router.delete('/:fileId', filesController.deleteFile);

// File shares for a given file
router.get('/:fileId/shares', filesController.getFileShares);

export default router;


