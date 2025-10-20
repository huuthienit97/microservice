import { Router } from 'express';
import { BulkFilesController } from '../../controllers/files/bulk-files.controller';

const router = Router();
const filesController = new BulkFilesController();

router.post('/delete', filesController.bulkDeleteFiles);
router.post('/move', filesController.bulkMoveFiles);
router.post('/copy', filesController.bulkCopyFiles);
router.get('/duplicates', filesController.findDuplicateFiles);

export default router;


