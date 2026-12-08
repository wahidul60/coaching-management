import { Request, Response, NextFunction } from 'express';
import paymentService from '../services/payment.service.js';
import {
  createPaymentSchema,
  reviewPaymentSchema,
} from '../validators/payment.validator.js';

export const getPayments = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { status, enrollmentId, roll, page: pageQuery, limit: limitQuery } = req.query;

    const parsedPage = parseInt(pageQuery as string, 10);
    const page = !isNaN(parsedPage) && parsedPage > 0 ? parsedPage : 1;

    const parsedLimit = parseInt(limitQuery as string, 10);
    const limit = !isNaN(parsedLimit) && parsedLimit > 0 ? parsedLimit : 10;

    const payments = await paymentService.getPayments({
      status: status as 'PENDING' | 'APPROVED' | 'REJECTED' | undefined,
      enrollmentId: enrollmentId as string | undefined,
      roll: roll as string | undefined,
      page,
      limit,
    });

    res.status(200).json({
      success: true,
      data: {
        payments,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getPaymentById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const payment = await paymentService.getPaymentById(id);

    res.status(200).json({
      success: true,
      data: {
        payment,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const createPayment = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const validationResult = createPaymentSchema.safeParse(req.body);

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

    const payment = await paymentService.createPayment(validationResult.data);

    res.status(201).json({
      success: true,
      data: {
        payment,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const reviewPayment = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const validationResult = reviewPaymentSchema.safeParse(req.body);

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

    const reviewerName = validationResult.data.reviewerName || req.user?.email || req.user?.userId || 'Admin';
    const result = await paymentService.reviewPayment(id, validationResult.data, reviewerName);

    res.status(200).json({
      success: true,
      message: `Payment successfully ${validationResult.data.status.toLowerCase()}.`,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const paymentController = {
  getPayments,
  getPaymentById,
  createPayment,
  reviewPayment,
};

export default paymentController;
