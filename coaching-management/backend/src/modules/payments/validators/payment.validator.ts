import { z } from 'zod';

export const paymentStatusEnum = z.enum(['PENDING', 'APPROVED', 'REJECTED'], {
  errorMap: () => ({ message: 'Invalid payment status. Must be PENDING, APPROVED, or REJECTED.' }),
});

const amountReceivedSchema = z
  .union([z.string(), z.number()])
  .transform(String)
  .refine((val) => /^\d+(\.\d{1,2})?$/.test(val), {
    message: 'Amount received must be a valid number with up to 2 decimal places.',
  })
  .transform(Number)
  .refine((val) => val > 0, {
    message: 'Amount received must be greater than 0.',
  });

const paymentMethodSchema = z
  .string()
  .trim()
  .toUpperCase()
  .pipe(z.enum(['CASH', 'BKASH', 'NAGAD', 'ROCKET', 'CARD', 'BANK'], {
    errorMap: () => ({ message: 'Invalid payment method. Must be CASH, BKASH, NAGAD, ROCKET, CARD, or BANK.' }),
  }));

const transactionReferenceSchema = z
  .string()
  .trim()
  .max(100, { message: 'Transaction reference cannot exceed 100 characters.' })
  .optional()
  .transform((val) => (val === '' ? undefined : val));

const billingPeriodStartSchema = z.coerce.date().optional();
const billingPeriodEndSchema = z.coerce.date().optional();

const remarksSchema = z
  .string()
  .trim()
  .max(500, { message: 'Remarks cannot exceed 500 characters.' })
  .optional()
  .nullable();

export const paymentLookupTokenSchema = z
  .string()
  .trim()
  .regex(/^\d{6}$/, { message: 'Token must be exactly 6 digits.' });

export const createPaymentSchema = z.object({
  enrollmentId: z
    .string()
    .trim()
    .uuid({ message: 'Enrollment ID must be a valid UUID.' }),
  amountReceived: amountReceivedSchema,
  paymentMethod: paymentMethodSchema,
  transactionReference: transactionReferenceSchema,
  billingPeriodStart: billingPeriodStartSchema,
  billingPeriodEnd: billingPeriodEndSchema,
  remarks: remarksSchema,
}).refine(
  (data) => {
    if (data.paymentMethod !== 'CASH' && (!data.transactionReference || data.transactionReference.trim() === '')) {
      return false;
    }
    return true;
  },
  {
    message: 'Transaction reference is required when payment method is not CASH.',
    path: ['transactionReference'],
  }
).refine(
  (data) => {
    if (data.billingPeriodStart && data.billingPeriodEnd) {
      return data.billingPeriodEnd >= data.billingPeriodStart;
    }
    return true;
  },
  {
    message: 'Billing period end date must be greater than or equal to start date.',
    path: ['billingPeriodEnd'],
  }
);

export const reviewPaymentSchema = z.object({
  status: z.enum(['APPROVED', 'REJECTED'], {
    errorMap: () => ({ message: 'Review status must be either APPROVED or REJECTED.' }),
  }),
  reviewerName: z
    .string()
    .trim()
    .min(1, { message: 'Reviewer name cannot be empty.' })
    .max(100, { message: 'Reviewer name cannot exceed 100 characters.' })
    .optional(),
  rejectionReason: z
    .string()
    .trim()
    .max(500, { message: 'Rejection reason cannot exceed 500 characters.' })
    .optional()
    .nullable(),
  comments: z
    .string()
    .trim()
    .max(500, { message: 'Comments cannot exceed 500 characters.' })
    .optional()
    .nullable(),
}).refine(
  (data) => {
    if (data.status === 'REJECTED' && (!data.rejectionReason || data.rejectionReason.trim() === '')) {
      return false;
    }
    return true;
  },
  {
    message: 'Rejection reason is mandatory when rejecting a payment.',
    path: ['rejectionReason'],
  }
);

export const listPaymentsQuerySchema = z.object({
  status: paymentStatusEnum.optional(),
  enrollmentId: z.string().trim().uuid({ message: 'Enrollment ID must be a valid UUID.' }).optional(),
  roll: z.string().trim().optional(),
  token: paymentLookupTokenSchema.optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  page: z.coerce.number().int().min(1, { message: 'Page must be at least 1.' }).default(1),
  limit: z.coerce.number().int().min(1).max(100, { message: 'Limit must be between 1 and 100.' }).default(20),
});

export type CreatePaymentInputDto = z.infer<typeof createPaymentSchema>;
export type ReviewPaymentInputDto = z.infer<typeof reviewPaymentSchema>;
export type ListPaymentsQuery = z.infer<typeof listPaymentsQuerySchema>;

