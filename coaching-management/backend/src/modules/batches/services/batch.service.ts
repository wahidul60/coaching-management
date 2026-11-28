import prisma from '../../../config/prisma.js';
import { CreateAcademicBatchInputDto, UpdateAcademicBatchInputDto } from '../validators/batch.validator.js';

export const getAcademicBatches = async () => {
  return await prisma.academicBatch.findMany({
    orderBy: {
      createdAt: 'desc',
    },
  });
};

export const createAcademicBatch = async (input: CreateAcademicBatchInputDto) => {
  const existingBatch = await prisma.academicBatch.findUnique({
    where: {
      name: input.name,
    },
  });

  if (existingBatch) {
    const error: any = new Error('An academic batch with this name already exists.');
    error.statusCode = 409;
    throw error;
  }

  const batch = await prisma.academicBatch.create({
    data: {
      name: input.name,
    },
  });

  return batch;
};

export const updateAcademicBatch = async (id: string, input: UpdateAcademicBatchInputDto) => {
  const batchRecord = await prisma.academicBatch.findUnique({
    where: { id },
  });

  if (!batchRecord) {
    const error: any = new Error('Academic batch not found.');
    error.statusCode = 404;
    throw error;
  }

  if (input.name && input.name !== batchRecord.name) {
    const existingBatch = await prisma.academicBatch.findUnique({
      where: { name: input.name },
    });
    if (existingBatch) {
      const error: any = new Error('An academic batch with this name already exists.');
      error.statusCode = 409;
      throw error;
    }
  }

  const updatedBatch = await prisma.academicBatch.update({
    where: { id },
    data: {
      ...(input.name !== undefined ? { name: input.name } : {}),
    },
  });

  return updatedBatch;
};

export const deleteAcademicBatch = async (id: string) => {
  const batchRecord = await prisma.academicBatch.findUnique({
    where: { id },
    include: {
      _count: {
        select: { students: true, courses: true, enrollments: true },
      },
    },
  });

  if (!batchRecord) {
    const error: any = new Error('Academic batch not found.');
    error.statusCode = 404;
    throw error;
  }

  if (batchRecord._count.students > 0 || batchRecord._count.courses > 0 || batchRecord._count.enrollments > 0) {
    const error: any = new Error('Cannot delete academic batch with associated students, courses, or enrollments.');
    error.statusCode = 400;
    throw error;
  }

  return await prisma.academicBatch.delete({
    where: { id },
  });
};

export const batchService = {
  getAcademicBatches,
  createAcademicBatch,
  updateAcademicBatch,
  deleteAcademicBatch,
};

export default batchService;
