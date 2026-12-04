import { Request, Response, NextFunction } from 'express';
import { Prisma } from '@prisma/client';

export interface AppError extends Error {
  statusCode?: number;
  code?: string;
}

const mapPrismaError = (err: Prisma.PrismaClientKnownRequestError): { statusCode: number; message: string } | null => {
  switch (err.code) {
    case 'P2002':
      return { statusCode: 409, message: 'A record with the same unique value already exists.' };
    case 'P2025':
      return { statusCode: 404, message: 'Record not found.' };
    case 'P2003':
      return {
        statusCode: 409,
        message: 'Operation blocked: related records exist or a referenced record is missing.',
      };
    default:
      return null;
  }
};

export const errorHandler = (
  err: AppError,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const isProduction = process.env.NODE_ENV === 'production';

  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    const mapped = mapPrismaError(err);
    if (mapped) {
      statusCode = mapped.statusCode;
      message = mapped.message;
    }
  }

  // প্রোডাকশনে অপ্রত্যাশিত 500 error-এর ভেতরের মেসেজ ক্লায়েন্টকে দেখাবে না
  if (statusCode === 500 && isProduction) {
    message = 'Internal Server Error';
  }

  if (statusCode === 500) {
    console.error(err);
  }

  const responsePayload: {
    success: boolean;
    error: {
      message: string;
      code?: string;
      stack?: string;
    };
  } = {
    success: false,
    error: {
      message,
      ...(err.code && statusCode !== 500 && { code: err.code }),
    },
  };

  if (!isProduction && err.stack) {
    responsePayload.error.stack = err.stack;
  }

  res.status(statusCode).json(responsePayload);
};

export default errorHandler;