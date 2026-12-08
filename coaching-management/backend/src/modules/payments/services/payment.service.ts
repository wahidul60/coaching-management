import crypto from 'crypto';
import prisma from '../../../config/prisma.js';
import { Prisma } from '@prisma/client';
import {
  CreatePaymentInputDto,
  ReviewPaymentInputDto,
  ListPaymentsQuery,
} from '../validators/payment.validator.js';

const httpError = (statusCode: number, message: string): Error & { statusCode: number } => {
  const error = new Error(message) as Error & { statusCode: number };
  error.statusCode = statusCode;
  return error;
};

const genToken = (): string => {
  return crypto.randomInt(100000, 1000000).toString();
};

const activeTotal = async (tx: any, enrollmentId: string): Promise<Prisma.Decimal> => {
  const result = await tx.payment.aggregate({
    where: {
      enrollmentId,
      status: { in: ['APPROVED', 'PENDING'] },
    },
    _sum: {
      amountReceived: true,
    },
  });
  return result._sum.amountReceived || new Prisma.Decimal(0);
};

const createPaymentOnce = async (input: CreatePaymentInputDto, actorName: string, token: string) => {
  return await prisma.$transaction(async (tx) => {
    const enrollment = await tx.enrollment.findUnique({
      where: { id: input.enrollmentId },
      include: { student: true, course: true },
    });

    if (!enrollment) {
      throw httpError(404, 'Enrollment not found.');
    }

    if (enrollment.status !== 'ACTIVE') {
      throw httpError(409, 'Enrollment is not active.');
    }

    if (input.billingPeriodStart) {
      const existingBillingPayment = await tx.payment.findFirst({
        where: {
          enrollmentId: input.enrollmentId,
          billingPeriodStart: input.billingPeriodStart,
          status: { in: ['PENDING', 'APPROVED'] },
        },
      });

      if (existingBillingPayment) {
        throw httpError(409, 'A payment with this billing period start date already exists for this enrollment.');
      }
    }

    const totalActive = await activeTotal(tx, input.enrollmentId);
    const amountReceivedDecimal = new Prisma.Decimal(input.amountReceived);

    if (amountReceivedDecimal.lte(0)) {
      throw httpError(422, 'Amount received must be greater than 0.');
    }

    const agreedFeeDecimal = new Prisma.Decimal(enrollment.agreedFee);
    const due = agreedFeeDecimal.minus(totalActive);

    if (amountReceivedDecimal.gt(due)) {
      throw httpError(422, 'Amount received exceeds due amount.');
    }

    const remainingBalance = due.minus(amountReceivedDecimal);
    const verificationToken = crypto.randomBytes(16).toString('hex');

    const payment = await tx.payment.create({
      data: {
        enrollmentId: input.enrollmentId,
        roll: enrollment.roll,
        receptionistName: actorName,
        paymentReference: token,
        amountReceived: amountReceivedDecimal,
        remainingBalance,
        paymentMethod: input.paymentMethod,
        transactionReference: input.transactionReference || null,
        paymentDate: new Date(),
        status: 'PENDING',
        billingPeriodStart: input.billingPeriodStart || null,
        billingPeriodEnd: input.billingPeriodEnd || null,
        verificationToken,
        remarks: input.remarks || null,
      },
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

    await tx.auditLog.create({
      data: {
        module: 'PAYMENT',
        action: 'PAYMENT_CREATED',
        details: { paymentId: payment.id, amount: input.amountReceived },
      },
    });

    return payment;
  }, {
    isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
  });
};

export const createPayment = async (input: CreatePaymentInputDto, actorName: string = 'Receptionist') => {
  let attempts = 0;
  const maxAttempts = 5;

  while (attempts < maxAttempts) {
    const token = genToken();
    try {
      return await createPaymentOnce(input, actorName, token);
    } catch (error: any) {
      if (
        (error && typeof error === 'object' && 'code' in error && (error.code === 'P2002' || error.code === 'P2034')) ||
        (error && error.message && (error.message.includes('serialization') || error.message.includes('Serializable')))
      ) {
        attempts++;
        if (attempts >= maxAttempts) {
          throw httpError(500, 'Could not complete transaction due to high concurrency. Try again.');
        }
        continue;
      }
      throw error;
    }
  }

  throw httpError(500, 'Could not complete transaction due to high concurrency. Try again.');
};

export const getPayments = async (filters?: ListPaymentsQuery) => {
  return await prisma.payment.findMany({
    where: {
      ...(filters?.status ? { status: filters.status } : {}),
      ...(filters?.enrollmentId ? { enrollmentId: filters.enrollmentId } : {}),
      ...(filters?.roll ? { roll: { contains: filters.roll, mode: 'insensitive' } } : {}),
      ...(filters?.token ? { verificationToken: filters.token } : {}),
      ...(filters?.from || filters?.to ? {
        paymentDate: {
          ...(filters?.from ? { gte: filters.from } : {}),
          ...(filters?.to ? { lte: filters.to } : {}),
        },
      } : {}),
    },
    include: {
      enrollment: {
        include: {
          student: true,
          course: true,
        },
      },
      approval: true,
      approvalLogs: true,
    },
    skip: filters?.page && filters?.limit ? (filters.page - 1) * filters.limit : undefined,
    take: filters?.limit || undefined,
    orderBy: {
      createdAt: 'desc',
    },
  });
};

export const getPaymentById = async (id: string) => {
  const payment = await prisma.payment.findUnique({
    where: { id },
    include: {
      enrollment: {
        include: {
          student: true,
          course: true,
        },
      },
      approval: true,
      approvalLogs: true,
    },
  });

  if (!payment) {
    throw httpError(404, 'Payment not found.');
  }

  return payment;
};



export const reviewPayment = async (id: string, input: ReviewPaymentInputDto, reviewerName: string = 'Admin') => {
  const paymentRecord = await prisma.payment.findUnique({
    where: { id },
    include: { enrollment: { include: { student: true, course: true } } },
  });

  if (!paymentRecord) {
    throw httpError(404, 'Payment not found.');
  }

  if (paymentRecord.status !== 'PENDING') {
    throw httpError(409, 'Payment status is not PENDING. Only pending payments can be reviewed.');
  }

  const previousStatus = paymentRecord.status;
  const newStatus = input.status;

  if (newStatus !== 'APPROVED' && newStatus !== 'REJECTED') {
    throw httpError(409, 'Invalid status transition: new status must be APPROVED or REJECTED.');
  }

  const resolvedReviewerName = (reviewerName && reviewerName.trim() !== '') || (input.reviewerName && input.reviewerName.trim() !== '')
    ? (reviewerName && reviewerName.trim() !== '' ? reviewerName.trim() : input.reviewerName!.trim())
    : 'Admin';

  if (resolvedReviewerName.length > 100) {
    throw httpError(422, 'Reviewer name cannot exceed 100 characters.');
  }

  const result = await prisma.$transaction(async (tx) => {
    const updateResult = await tx.payment.updateMany({
      where: { id, status: 'PENDING' },
      data: { status: newStatus },
    });

    if (updateResult.count === 0) {
      throw httpError(409, 'Payment has already been reviewed or is no longer pending.');
    }

    const enrollment = await tx.enrollment.findUnique({
      where: { id: paymentRecord.enrollmentId },
    });

    if (!enrollment) {
      throw httpError(404, 'Enrollment not found.');
    }

    const approvedTotalResult = await tx.payment.aggregate({
      where: {
        enrollmentId: paymentRecord.enrollmentId,
        status: 'APPROVED',
      },
      _sum: {
        amountReceived: true,
      },
    });
    const totalApproved = approvedTotalResult._sum.amountReceived || new Prisma.Decimal(0);
    const agreedFeeDecimal = new Prisma.Decimal(enrollment.agreedFee);

    if (newStatus === 'APPROVED' && totalApproved.gt(agreedFeeDecimal)) {
      throw httpError(422, 'Total approved payments cannot exceed agreed fee.');
    }

    const remainingBalance = agreedFeeDecimal.minus(totalApproved);

    const updatedPayment = await tx.payment.update({
      where: { id },
      data: {
        status: newStatus,
        remainingBalance,
      },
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

    const approval = await tx.paymentApproval.upsert({
      where: { paymentId: id },
      update: {
        status: newStatus,
        rejectionReason: input.rejectionReason || null,
        reviewedAt: new Date(),
        reviewedByName: resolvedReviewerName,
      },
      create: {
        paymentId: id,
        status: newStatus,
        rejectionReason: input.rejectionReason || null,
        reviewedAt: new Date(),
        reviewedByName: resolvedReviewerName,
      },
    });

    await tx.paymentApprovalLog.create({
      data: {
        paymentId: id,
        actorName: resolvedReviewerName,
        action: newStatus === 'APPROVED' ? 'APPROVE_PAYMENT' : 'REJECT_PAYMENT',
        previousStatus,
        newStatus,
        rejectionReason: input.rejectionReason || null,
        comments: input.comments || null,
      },
    });

    if (newStatus === 'APPROVED') {
      const existingCard = await tx.paymentCard.findFirst({
        where: { enrollmentId: paymentRecord.enrollmentId },
      });

      if (!existingCard) {
        const cardNumber = `CARD-${paymentRecord.roll}-${Date.now().toString().slice(-6)}`;
        const qrToken = `QR-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;

        await tx.paymentCard.create({
          data: {
            enrollmentId: paymentRecord.enrollmentId,
            cardNumber,
            qrToken,
            status: 'ACTIVE',
          },
        });
      }
    }

    return {
      payment: updatedPayment,
      approval,
    };
  });

  return result;
};

export const paymentService = {
  getPayments,
  getPaymentById,
  createPayment,
  reviewPayment,
};

export default paymentService;
