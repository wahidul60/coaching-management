import { Router } from 'express';
import enrollmentController from '../controllers/enrollment.controller.js';

const router = Router();



router.get('/', enrollmentController.getEnrollments);
router.get('/:id', enrollmentController.getEnrollmentById);
router.post('/', enrollmentController.createEnrollment);
router.patch('/:id', enrollmentController.updateEnrollment);
router.delete('/:id', enrollmentController.deleteEnrollment);

export default router;