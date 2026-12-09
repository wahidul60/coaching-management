import prisma from '../../../config/prisma.js';
import paymentService from '../../payments/services/payment.service.js';
import {
  ListPendingApprovalsQuery,
  ReviewApprovalInputDto,
} from '../validators/approval.validator.js';

const httpError = (statusCode: number, message: string): Error & { statusCode: number } => {
  const error = new Error(message) as Error & { statusCode: number };
  error.statusCode = statusCode;
  return error;
};

export const getPendingApprovals = async ({ page, limit }: ListPendingApprovalsQuery) => {
  const where = { status: 'PENDING' as const };
  const [approvals, pendingCount] = await Promise.all([
    prisma.payment.findMany({
      where,
      include: {
        enrollment: {
          include: {
            student: true,
            course: true,
          },
        },
        approval: true,
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.payment.count({ where }),
  ]);

  return {
    approvals,
    pendingCount,
    pagination: {
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(pendingCount / limit)),
    },
  };
};

export const getPendingPaymentByToken = async (token: string) => {
  const payment = await prisma.payment.findUnique({
    where: { paymentReference: token },
    include: {
      enrollment: {
        include: {
          student: true,
          course: true,
        },
      },
      approval: true,
    },
  });

  if (!payment) {
    throw httpError(404, 'No payment found for this approval token.');
  }

  if (payment.status !== 'PENDING') {
    throw httpError(409, 'This payment has already been reviewed.');
  }

  return payment;
};

export const reviewPaymentByToken = async (
  token: string,
  input: ReviewApprovalInputDto,
  reviewerName: string = 'Admin'
) => {
  const payment = await getPendingPaymentByToken(token);
  return paymentService.reviewPayment(payment.id, input, reviewerName);
};

export const approvalService = {
  getPendingApprovals,
  getPendingPaymentByToken,
  reviewPaymentByToken,
};

export default approvalService;
