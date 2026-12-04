import { Request, Response, NextFunction } from 'express';
import { ZodTypeAny, z } from 'zod';
import enrollmentService from '../services/enrollment.service.js';
import {
  createEnrollmentSchema,
  updateEnrollmentSchema,
  enrollmentIdParamSchema,
  listEnrollmentsQuerySchema,
} from '../validator/enrollment.validator.js';

const parseOrRespond = <T extends ZodTypeAny>(
  schema: T,
  data: unknown,
  res: Response,
  message: string
): z.infer<T> | null => {
  const result = schema.safeParse(data);
  if (!result.success) {
    res.status(400).json({
      success: false,
      error: {
        message,
        details: result.error.errors.map((err) => ({
          field: err.path.join('.'),
          message: err.message,
        })),
      },
    });
    return null;
  }
  return result.data;
};

export const getEnrollments = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const query = parseOrRespond(listEnrollmentsQuerySchema, req.query, res, 'Validation failed for query parameters.');
    if (!query) return;

    const { items, pagination } = await enrollmentService.getEnrollments(query);
    res.status(200).json({ success: true, data: { enrollments: items, pagination } });
  } catch (error) {
    next(error);
  }
};

export const getEnrollmentById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const params = parseOrRespond(enrollmentIdParamSchema, req.params, res, 'Invalid enrollment ID.');
    if (!params) return;

    const enrollment = await enrollmentService.getEnrollmentById(params.id);
    if (!enrollment) {
      res.status(404).json({ success: false, error: { message: 'Enrollment not found.' } });
      return;
    }

    res.status(200).json({ success: true, data: { enrollment } });
  } catch (error) {
    next(error);
  }
};

export const createEnrollment = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const body = parseOrRespond(createEnrollmentSchema, req.body, res, 'Validation failed.');
    if (!body) return;

    const enrollment = await enrollmentService.createEnrollment(body);
    res.status(201).json({ success: true, data: { enrollment } });
  } catch (error) {
    next(error);
  }
};

export const updateEnrollment = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const params = parseOrRespond(enrollmentIdParamSchema, req.params, res, 'Invalid enrollment ID.');
    if (!params) return;

    const body = parseOrRespond(updateEnrollmentSchema, req.body, res, 'Validation failed.');
    if (!body) return;

    const enrollment = await enrollmentService.updateEnrollment(params.id, body);
    res.status(200).json({ success: true, data: { enrollment } });
  } catch (error) {
    next(error);
  }
};

export const deleteEnrollment = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const params = parseOrRespond(enrollmentIdParamSchema, req.params, res, 'Invalid enrollment ID.');
    if (!params) return;

    const { deleted } = await enrollmentService.deleteEnrollment(params.id);
    res.status(200).json({
      success: true,
      message: deleted
        ? 'Enrollment deleted successfully.'
        : 'Enrollment has payment records, so it was marked as DROPPED instead of being deleted.',
    });
  } catch (error) {
    next(error);
  }
};

export const enrollmentController = {
  getEnrollments,
  getEnrollmentById,
  createEnrollment,
  updateEnrollment,
  deleteEnrollment,
};

export default enrollmentController;