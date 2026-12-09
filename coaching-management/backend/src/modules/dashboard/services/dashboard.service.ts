import { Prisma } from '@prisma/client';
import prisma from '../../../config/prisma.js';

const getTotalDue = async () => {
  const enrollments = await prisma.enrollment.findMany({
    where: { status: 'ACTIVE' },
    select: { id: true, agreedFee: true },
  });

  if (enrollments.length === 0) {
    return new Prisma.Decimal(0);
  }

  const paymentTotals = await prisma.payment.groupBy({
    by: ['enrollmentId'],
    where: {
      enrollmentId: { in: enrollments.map((enrollment) => enrollment.id) },
      status: { in: ['APPROVED', 'PENDING'] },
    },
    _sum: { amountReceived: true },
  });
  const totalsByEnrollment = new Map(
    paymentTotals.map((payment) => [
      payment.enrollmentId,
      payment._sum.amountReceived || new Prisma.Decimal(0),
    ])
  );

  return enrollments.reduce((total, enrollment) => {
    const paidOrPending =
      totalsByEnrollment.get(enrollment.id) || new Prisma.Decimal(0);
    const due = new Prisma.Decimal(enrollment.agreedFee).minus(paidOrPending);
    return due.gt(0) ? total.plus(due) : total;
  }, new Prisma.Decimal(0));
};

export const getDashboardSummary = async () => {
  const [
    studentCount,
    activeEnrollmentCount,
    activeCourseCount,
    batchCount,
    pendingApprovalCount,
    pendingPayments,
    approvedPayments,
    totalDue,
    recentPayments,
  ] = await Promise.all([
    prisma.student.count(),
    prisma.enrollment.count({ where: { status: 'ACTIVE' } }),
    prisma.course.count({ where: { isActive: true } }),
    prisma.academicBatch.count(),
    prisma.payment.count({ where: { status: 'PENDING' } }),
    prisma.payment.aggregate({
      where: { status: 'PENDING' },
      _sum: { amountReceived: true },
    }),
    prisma.payment.aggregate({
      where: { status: 'APPROVED' },
      _sum: { amountReceived: true },
    }),
    getTotalDue(),
    prisma.payment.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      include: {
        enrollment: {
          include: {
            student: { select: { fullName: true } },
            course: { select: { name: true } },
          },
        },
      },
    }),
  ]);

  return {
    summary: {
      studentCount,
      activeEnrollmentCount,
      activeCourseCount,
      batchCount,
      pendingApprovalCount,
      pendingAmount: pendingPayments._sum.amountReceived || 0,
      approvedAmount: approvedPayments._sum.amountReceived || 0,
      totalDue,
    },
    recentPayments,
  };
};

export const dashboardService = { getDashboardSummary };

export default dashboardService;
