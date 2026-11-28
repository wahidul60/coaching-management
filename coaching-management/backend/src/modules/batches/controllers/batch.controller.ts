import { Request, Response, NextFunction } from 'express';
import batchService from '../services/batch.service.js';
import { createAcademicBatchSchema, updateAcademicBatchSchema } from '../validators/batch.validator.js';

export const getAcademicBatches = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const batches = await batchService.getAcademicBatches();
    res.status(200).json({
      success: true,
      data: {
        batches,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const createAcademicBatch = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const validationResult = createAcademicBatchSchema.safeParse(req.body);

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

    const batch = await batchService.createAcademicBatch(validationResult.data);

    res.status(201).json({
      success: true,
      data: {
        batch,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const updateAcademicBatch = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const validationResult = updateAcademicBatchSchema.safeParse(req.body);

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

    const batch = await batchService.updateAcademicBatch(id, validationResult.data);

    res.status(200).json({
      success: true,
      data: {
        batch,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const deleteAcademicBatch = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    await batchService.deleteAcademicBatch(id);
    res.status(200).json({
      success: true,
      message: 'Academic batch deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
};

export const batchController = {
  getAcademicBatches,
  createAcademicBatch,
  updateAcademicBatch,
  deleteAcademicBatch,
};

export default batchController;
