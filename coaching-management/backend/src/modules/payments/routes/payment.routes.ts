import { Router } from 'express';
import paymentController from '../controllers/payment.controller.js';
import { authenticate } from '../../../middleware/auth.middleware.js';
import { authorize } from '../../../middleware/rbac.middleware.js';

const router = Router();

// GET all payments (filterable by status, enrollmentId, roll)
router.get('/', authenticate, paymentController.getPayments);

// GET single payment by ID
router.get('/:id', authenticate, paymentController.getPaymentById);

// POST create new payment (typically Receptionist / Admin)
router.post('/', authenticate, authorize(['ADMIN', 'RECEPTIONIST', 'HELPDESK']), paymentController.createPayment);

// POST review payment (Approve or Reject by Founding Member / Admin)
router.post('/:id/review', authenticate, authorize(['ADMIN', 'FOUNDING_MEMBER']), paymentController.reviewPayment);

export default router;
