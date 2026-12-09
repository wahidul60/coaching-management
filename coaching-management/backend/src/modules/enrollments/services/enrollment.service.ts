
import { Prisma } from '@prisma/client';
import prisma from '../../../config/prisma.js';

import {
  CreateEnrollmentInputDto,
  UpdateEnrollmentInputDto,
  ListEnrollmentsQueryDto,
} from '../validator/enrollment.validator.js';

// Throw standard Error compatible with the existing global error handler
const throwError = (statusCode: number, message: string): never => {
  const error = new Error(message) as Error & { statusCode: number };
  error.statusCode = statusCode;
  throw error;
};

// Get enrollments with filters and pagination
export const getEnrollments = async (query: ListEnrollmentsQueryDto) => {
  const where: Prisma.EnrollmentWhereInput = {};

  if (query.academicBatchId) {
    where.academicBatchId = query.academicBatchId;
  }

  if (query.courseId) {
    where.courseId = query.courseId;
  }

  if (query.studentId) {
    where.studentId = query.studentId;
  }

  if (query.status) {
    where.status = query.status;
  }

  if (query.search) {
    where.OR = [
      {
        roll: {
          contains: query.search,
          mode: 'insensitive',
        },
      },
      {
        student: {
          fullName: {
            contains: query.search,
            mode: 'insensitive',
          },
        },
      },
      {
        course: {
          name: {
            contains: query.search,
            mode: 'insensitive',
          },
        },
      },
    ];
  }

  const page = query.page;
  const limit = query.limit;

  const [items, total] = await Promise.all([
    prisma.enrollment.findMany({
      where,
      include: {
        student: {
          select: {
            id: true,
            fullName: true,
            roll: true,
            phoneSelf: true,
            schoolCollege: true,
          },
        },
        course: {
          select: {
            id: true,
            name: true,
            category: true,
            fee: true,
          },
        },
        academicBatch: {
          select: {
            id: true,
            name: true,
          },
        },
      },
      orderBy: {
        enrolledAt: 'desc',
      },
      skip: (page - 1) * limit,
      take: limit,
    }),

    prisma.enrollment.count({ where }),
  ]);

  return {
    items,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

// Get enrollment details by ID
export const getEnrollmentById = async (id: string) => {
  const enrollment = await prisma.enrollment.findUnique({
    where: { id },
    include: {
      student: true,
      course: true,
      academicBatch: true,

      payments: {
        select: {
          id: true,
          paymentReference: true,
          amountReceived: true,
          remainingBalance: true,
          paymentMethod: true,
          paymentDate: true,
          status: true,
          billingPeriodStart: true,
          billingPeriodEnd: true,
        },
        orderBy: {
          paymentDate: 'desc',
        },
      },

      paymentCards: {
        select: {
          id: true,
          cardNumber: true,
          status: true,
          issuedAt: true,
        },
      },
    },
  });

  if (!enrollment) {
    throwError(404, 'Enrollment not found.');
  }

  return enrollment;
};

// Find student by roll and create enrollment
export const createEnrollment = async (
  input: CreateEnrollmentInputDto
) => {
  const [student, course] = await Promise.all([
    prisma.student.findUnique({
      where: {
        roll: input.roll,
      },
      select: {
        id: true,
        roll: true,
        academicBatchId: true,
      },
    }),

    prisma.course.findUnique({
      where: {
        id: input.courseId,
      },
      select: {
        academicBatchId: true,
        fee: true,
        isActive: true,
      },
    }),
  ]);

  if (!student) {
    return throwError(404, 'No student found with this roll.');
  }

  if (!course) {
    return throwError(404, 'Course not found.');
  }

  if (!course.isActive) {
    throwError(400, 'Course is not active.');
  }

  if (student.academicBatchId !== course.academicBatchId) {
    throwError(
      400,
      'Student and course belong to different academic batches.'
    );
  }

  return prisma.enrollment.create({
    data: {
      studentId: student.id,
      courseId: input.courseId,
      academicBatchId: course.academicBatchId,
      roll: student.roll,
      agreedFee: input.agreedFee ?? course.fee,
      status: input.status,
      enrolledAt: input.enrolledAt,
    },
    include: {
      student: true,
      course: true,
      academicBatch: true,
    },
  });
};

// Update enrollment
export const updateEnrollment = async (
  id: string,
  input: UpdateEnrollmentInputDto
) => {
  const existing = await prisma.enrollment.findUnique({
    where: { id },
    select: {
      agreedFee: true,
      _count: {
        select: {
          payments: true,
        },
      },
    },
  });

  if (!existing) {
    return throwError(404, 'Enrollment not found.');
  }

  // Prevent changing agreed fee after payments exist
  if (
    input.agreedFee !== undefined &&
    existing._count.payments > 0 &&
    !existing.agreedFee.equals(input.agreedFee)
  ) {
    throwError(
      409,
      'Agreed fee cannot be changed after payments have been recorded.'
    );
  }

  return prisma.enrollment.update({
    where: { id },
    data: {
      ...(input.status !== undefined && {
        status: input.status,
      }),

      ...(input.agreedFee !== undefined && {
        agreedFee: input.agreedFee,
      }),
    },
    include: {
      student: true,
      course: true,
      academicBatch: true,
    },
  });
};

// Delete enrollment
// If payment or card exists, mark as DROPPED instead of deleting
export const deleteEnrollment = async (id: string) => {
  const existing = await prisma.enrollment.findUnique({
    where: { id },
    select: {
      _count: {
        select: {
          payments: true,
          paymentCards: true,
        },
      },
    },
  });

  if (!existing) {
    return throwError(404, 'Enrollment not found.');
  }

  if (
    existing._count.payments > 0 ||
    existing._count.paymentCards > 0
  ) {
    await prisma.enrollment.update({
      where: { id },
      data: {
        status: 'DROPPED',
      },
    });

    return { deleted: false };
  }

  await prisma.enrollment.delete({
    where: { id },
  });

  return { deleted: true };
};

export const enrollmentService = {
  getEnrollments,
  getEnrollmentById,
  createEnrollment,
  updateEnrollment,
  deleteEnrollment,
};

export default enrollmentService;
