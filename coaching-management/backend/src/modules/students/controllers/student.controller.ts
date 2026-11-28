import { Request, Response, NextFunction } from 'express';
import studentService from '../services/student.service.js';
import { createStudentSchema } from '../validators/student.validator.js';

export const createStudent = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const validationResult = createStudentSchema.safeParse(req.body);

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

    const student = await studentService.createStudent(validationResult.data);

    res.status(201).json({
      success: true,
      data: {
        student,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getAllStudent = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const students = await studentService.getAllStudents();

    res.status(200).json({
      success: true,
      data: {
        students,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const downloadImportTemplate = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const buffer = studentService.generateImportTemplate();

    res.setHeader('Content-Disposition', 'attachment; filename="student_import_template.xlsx"');
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.send(buffer);
  } catch (error) {
    next(error);
  }
};

export const previewBulkImport = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.file) {
      res.status(400).json({ success: false, error: { message: 'No file uploaded.' } });
      return;
    }

    const preview = await studentService.previewBulkImport(req.file.buffer, req.file.originalname);
    
    res.status(200).json({
      success: true,
      data: preview,
    });
  } catch (error) {
    next(error);
  }
};


export const confirmBulkImport = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.file) {
      res.status(400).json({ success: false, error: { message: 'No file uploaded.' } });
      return;
    }

    // Assuming user ID is passed in request, fallback to 'system'
    const createdBy = (req as any).user?.id || 'system';

    const summary = await studentService.confirmBulkImport(req.file.buffer, req.file.originalname, createdBy);
    
    res.status(200).json({
      success: true,
      data: summary,
    });
  } catch (error) {
    next(error);
  }
};








export const studentController = {
  createStudent,
  getAllStudent,
  downloadImportTemplate,
  previewBulkImport,
  confirmBulkImport,
};


