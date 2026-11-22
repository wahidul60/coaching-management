import { Request, Response, NextFunction } from 'express';
import courseService from '../services/course.service.js';
import { createCourseSchema, updateCourseSchema } from '../validators/course.validator.js';

export const getCourses = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const courses = await courseService.getCourses();
    res.status(200).json({
      success: true,
      data: {
        courses,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const createCourse = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const validationResult = createCourseSchema.safeParse(req.body);

    if (!validationResult.success) {
      res.status(400).json({
        success: false,
        error: {
          message: 'Validation failed.',
          details: validationResult.error.errors.map((err) => ({
            field: err.path.join('.'),
            message: err.message,
          })),
        },
      });
      return;
    }

    const course = await courseService.createCourse(validationResult.data);

    res.status(201).json({
      success: true,
      data: {
        course,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const updateCourse = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const validationResult = updateCourseSchema.safeParse(req.body);

    if (!validationResult.success) {
      res.status(400).json({
        success: false,
        error: {
          message: 'Validation failed.',
          details: validationResult.error.errors.map((err) => ({
            field: err.path.join('.'),
            message: err.message,
          })),
        },
      });
      return;
    }

    const course = await courseService.updateCourse(id, validationResult.data);

    res.status(200).json({
      success: true,
      data: {
        course,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const deleteCourse = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    await courseService.deleteCourse(id);
    res.status(200).json({
      success: true,
      message: 'Course deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
};

export const courseController = {
  getCourses,
  createCourse,
  updateCourse,
  deleteCourse,
};


export default courseController;


