import prisma from '../../../config/prisma.js';
import { CreateCourseInputDto, UpdateCourseInputDto } from '../validators/course.validator.js';

export const createCourse = async (input: CreateCourseInputDto) => {
  const batch = await prisma.academicBatch.findUnique({
    where: { id: input.academicBatchId },
  });

  if (!batch) {
    const error: any = new Error('Academic batch not found.');
    error.statusCode = 404;
    throw error;
  }

  const existingCourse = await prisma.course.findFirst({
    where: {
      academicBatchId: input.academicBatchId,
      name: input.name,
    },
  });

  if (existingCourse) {
    const error: any = new Error('Course already exists in this batch');
    error.statusCode = 409;
    throw error;
  }

  const course = await prisma.course.create({
    data: {
      name: input.name,
      category: input.category,
      academicBatchId: input.academicBatchId,
      fee: input.fee,
      description: input.description || null,
      isActive: input.isActive ?? true,
      createdBy: input.createdBy,
    },
  });

  return course;
};

export const updateCourse = async (id: string, input: UpdateCourseInputDto) => {
  const courseRecord = await prisma.course.findUnique({
    where: { id },
  });

  if (!courseRecord) {
    const error: any = new Error('Course not found.');
    error.statusCode = 404;
    throw error;
  }

  const batchIdToCheck = input.academicBatchId !== undefined ? input.academicBatchId : courseRecord.academicBatchId;
  const nameToCheck = input.name !== undefined ? input.name : courseRecord.name;

  if (nameToCheck !== courseRecord.name || batchIdToCheck !== courseRecord.academicBatchId) {
    const existingCourse = await prisma.course.findFirst({
      where: {
        academicBatchId: batchIdToCheck,
        name: nameToCheck,
      },
    });
    if (existingCourse && existingCourse.id !== id) {
      const error: any = new Error('A course with this name already exists in this academic batch.');
      error.statusCode = 409;
      throw error;
    }
  }

  const updatedCourse = await prisma.course.update({
    where: { id },
    data: {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.category !== undefined ? { category: input.category } : {}),
      ...(input.academicBatchId !== undefined ? { academicBatchId: input.academicBatchId } : {}),
      ...(input.fee !== undefined ? { fee: input.fee } : {}),
      ...(input.description !== undefined ? { description: input.description || null } : {}),
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
    },
  });

  return updatedCourse;
};

export const getCourses = async () => {
  return await prisma.course.findMany({
    include: {
      academicBatch: {
        select: {
          id: true,
          name: true,
        },
      },
    },
    orderBy: {
      createdAt: 'desc',
    },
  });
};

export const deleteCourse = async (id: string) => {
  const courseRecord = await prisma.course.findUnique({
    where: { id },
  });

  if (!courseRecord) {
    const error: any = new Error('Course not found.');
    error.statusCode = 404;
    throw error;
  }

  return await prisma.course.delete({
    where: { id },
  });
};

export const courseService = {
  getCourses,
  createCourse,
  updateCourse,
  deleteCourse,
};

export default courseService;



