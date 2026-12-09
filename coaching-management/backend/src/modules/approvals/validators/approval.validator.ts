import { z } from 'zod';

export const approvalTokenParamsSchema = z.object({
  token: z
    .string()
    .trim()
    .regex(/^\d{6}$/, { message: 'Approval token must be exactly 6 digits.' }),
});

export const listPendingApprovalsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const reviewApprovalSchema = z
  .object({
    status: z.enum(['APPROVED', 'REJECTED'], {
      errorMap: () => ({ message: 'Review status must be APPROVED or REJECTED.' }),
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
  })
  .refine(
    (data) =>
      data.status !== 'REJECTED' ||
      Boolean(data.rejectionReason && data.rejectionReason.trim()),
    {
      message: 'Rejection reason is mandatory when rejecting a payment.',
      path: ['rejectionReason'],
    }
  );

export type ListPendingApprovalsQuery = z.infer<typeof listPendingApprovalsQuerySchema>;
export type ReviewApprovalInputDto = z.infer<typeof reviewApprovalSchema>;
