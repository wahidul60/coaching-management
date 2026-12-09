import { Router } from 'express';
import approvalController from '../controllers/approval.controller.js';

const router = Router();

router.get('/', approvalController.getPendingApprovals);
router.get('/:token', approvalController.getPendingPaymentByToken);
router.post('/:token/review', approvalController.reviewPaymentByToken);

export default router;
