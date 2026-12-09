import { Request, Response, NextFunction } from 'express';
import approvalService from '../services/approval.service.js';
import {
  listPendingApprovalsQuerySchema,
  approvalTokenParamsSchema,
  reviewApprovalSchema,
} from '../validators/approval.validator.js';

export const getPendingApprovals = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const query = listPendingApprovalsQuerySchema.safeParse(req.query);
    if (!query.success) {
      res.status(400).json({
        success: false,
        error: {
          message: 'Invalid approval list query.',
          details: query.error.errors.map((error) => ({
            field: error.path.join('.'),
            message: error.message,
          })),
        },
      });
      return;
    }

    const result = await approvalService.getPendingApprovals(query.data);
    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const getPendingPaymentByToken = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const params = approvalTokenParamsSchema.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({
        success: false,
        error: {
          message: 'Invalid approval token.',
          details: params.error.errors.map((error) => ({
            field: error.path.join('.'),
            message: error.message,
          })),
        },
      });
      return;
    }

    const payment = await approvalService.getPendingPaymentByToken(params.data.token);
    res.status(200).json({
      success: true,
      data: { payment },
    });
  } catch (error) {
    next(error);
  }
};

export const reviewPaymentByToken = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const params = approvalTokenParamsSchema.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({
        success: false,
        error: {
          message: 'Invalid approval token.',
          details: params.error.errors.map((error) => ({
            field: error.path.join('.'),
            message: error.message,
          })),
        },
      });
      return;
    }

    const body = reviewApprovalSchema.safeParse(req.body);
    if (!body.success) {
      res.status(400).json({
        success: false,
        error: {
          message: 'Validation failed.',
          details: body.error.errors.map((error) => ({
            field: error.path.join('.'),
            message: error.message,
          })),
        },
      });
      return;
    }

    const reviewerName =
      body.data.reviewerName || req.user?.email || req.user?.userId || 'Admin';
    const result = await approvalService.reviewPaymentByToken(
      params.data.token,
      body.data,
      reviewerName
    );

    res.status(200).json({
      success: true,
      message: `Payment successfully ${body.data.status.toLowerCase()}.`,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const approvalController = {
  getPendingApprovals,
  getPendingPaymentByToken,
  reviewPaymentByToken,
};

export default approvalController;
