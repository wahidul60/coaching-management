import { Request, Response, NextFunction } from 'express';
import paymentService from '../services/payment.service.js';
import {
  createPaymentSchema,
  paymentLookupTokenSchema,
} from '../validators/payment.validator.js';

export const getPayments = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { status, enrollmentId, roll, token: tokenQuery, page: pageQuery, limit: limitQuery } = req.query;

    let token: string | undefined;
    if (tokenQuery !== undefined) {
      const tokenResult = paymentLookupTokenSchema.safeParse(tokenQuery);
      if (!tokenResult.success) {
        res.status(400).json({
          success: false,
          error: {
            message: 'Invalid payment token.',
            details: tokenResult.error.errors.map((err) => ({
              field: 'token',
              message: err.message,
            })),
          },
        });
        return;
      }
      token = tokenResult.data;
    }

    const parsedPage = parseInt(pageQuery as string, 10);
    const page = !isNaN(parsedPage) && parsedPage > 0 ? parsedPage : 1;

    const parsedLimit = parseInt(limitQuery as string, 10);
    const limit = !isNaN(parsedLimit) && parsedLimit > 0 ? parsedLimit : 10;

    const payments = await paymentService.getPayments({
      status: status as 'PENDING' | 'APPROVED' | 'REJECTED' | undefined,
      enrollmentId: enrollmentId as string | undefined,
      roll: roll as string | undefined,
      token,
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

export const paymentController = {
  getPayments,
  getPaymentById,
  createPayment,
};

export default paymentController;
