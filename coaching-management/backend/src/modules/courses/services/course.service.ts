import prisma from '../../../config/prisma.js';
import { CreateCourseInputDto, UpdateCourseInputDto } from '../validators/course.validator.js';

export const createCourse = async (input: CreateCourseInputDto) => {
  const existingCourse = await prisma.course.findUnique({
    where: {
      name: input.name,
    },
  });

  if (existingCourse) {
    const error: any = new Error('A course with this name already exists.');
    error.statusCode = 409;
    throw error;
  }

  const course = await prisma.course.create({
    data: {
      name: input.name,
      category: input.category,
      academicBatch: input.academicBatch,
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

  if (input.name && input.name !== courseRecord.name) {
    const existingCourse = await prisma.course.findUnique({
      where: { name: input.name },
    });
    if (existingCourse) {
      const error: any = new Error('A course with this name already exists.');
      error.statusCode = 409;
      throw error;
    }
  }

  const updatedCourse = await prisma.course.update({
    where: { id },
    data: {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.category !== undefined ? { category: input.category } : {}),
      ...(input.academicBatch !== undefined ? { academicBatch: input.academicBatch } : {}),
      ...(input.fee !== undefined ? { fee: input.fee } : {}),
      ...(input.description !== undefined ? { description: input.description || null } : {}),
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
      ...(input.createdBy !== undefined ? { createdBy: input.createdBy } : {}),
    },
  });

  return updatedCourse;
};

export const getCourses = async () => {
  return await prisma.course.findMany({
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

