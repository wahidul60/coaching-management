import { Router } from 'express';
import paymentController from '../controllers/payment.controller.js';

const router = Router();

// GET all payments (filterable by status, enrollmentId, roll)
router.get('/', paymentController.getPayments);

// GET single payment by ID
router.get('/:id', paymentController.getPaymentById);

// POST create new payment (typically Receptionist / Admin)
router.post('/', paymentController.createPayment);

export default router;
