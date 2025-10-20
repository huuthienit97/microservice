import { Router } from 'express';
import { AdminFilesController } from '../../controllers/files/admin-files.controller';

const router = Router();
const filesController = new AdminFilesController();

router.get('/stats', filesController.getStorageStats);

export default router;


