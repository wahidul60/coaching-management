import { Router } from 'express';
import batchController from '../controllers/batch.controller.js';

const router = Router();

router.get('/', batchController.getAcademicBatches);
router.post('/', batchController.createAcademicBatch);
router.put('/:id', batchController.updateAcademicBatch);
router.patch('/:id', batchController.updateAcademicBatch);
router.delete('/:id', batchController.deleteAcademicBatch);

export default router;
