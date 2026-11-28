import { Router } from 'express';
import { createStudent, getAllStudent, downloadImportTemplate, previewBulkImport, confirmBulkImport } from '../controllers/student.controller.js';
import upload from '../../../middlewares/upload.middleware.js';

const router = Router();

router.post('/createStudent', createStudent);
router.get('/getAllStudent', getAllStudent);
router.get('/import/template', downloadImportTemplate);
router.post('/import/preview', upload.single('file'), previewBulkImport);
router.post('/import/confirm', upload.single('file'), confirmBulkImport);

export default router;


