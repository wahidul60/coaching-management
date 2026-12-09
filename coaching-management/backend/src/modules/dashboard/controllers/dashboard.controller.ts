import { Request, Response, NextFunction } from 'express';
import dashboardService from '../services/dashboard.service.js';

export const getDashboardSummary = async (
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const data = await dashboardService.getDashboardSummary();
    res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    next(error);
  }
};

export const dashboardController = { getDashboardSummary };

export default dashboardController;
