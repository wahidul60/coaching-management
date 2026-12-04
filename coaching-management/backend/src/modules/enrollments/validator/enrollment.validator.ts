import { z } from "zod";

const ENROLLMENT_STATUS = ["ACTIVE", "COMPLETED", "DROPPED"] as const;

const feeField = z.preprocess(
  (v) => (v === "" || v === null ? undefined : v),
  z.coerce
    .number({ invalid_type_error: "Agreed fee must be a number." })
    .min(0, { message: "Agreed fee must be 0 or more." })
    .max(99999999.99, { message: "Agreed fee is too large." })
    .optional()
);

const optionalUuid = (message: string) =>
  z
    .string()
    .trim()
    .uuid({ message })
    .optional()
    .or(z.literal("").transform(() => undefined));

export const createEnrollmentSchema = z.object({
  roll: z
    .string({ required_error: "Roll is required." })
    .trim()
    .min(1, { message: "Roll is required." })
    .max(50, { message: "Roll cannot exceed 50 characters." }),
  courseId: z
    .string({ required_error: "Course ID is required." })
    .trim()
    .uuid({ message: "Invalid course ID." }),
  agreedFee: feeField,
  status: z.enum(ENROLLMENT_STATUS, { message: "Invalid status." }).optional(),
  enrolledAt: z.coerce.date({ message: "Invalid enrollment date." }).optional(),
});

// Update-এ শুধু status ও agreedFee বদলানো যাবে
export const updateEnrollmentSchema = z
  .object({
    status: z.enum(ENROLLMENT_STATUS, { message: "Invalid status." }).optional(),
    agreedFee: feeField,
  })
  .refine((obj) => obj.status !== undefined || obj.agreedFee !== undefined, {
    message: "At least one field (status or agreedFee) is required for update.",
  });

export const enrollmentIdParamSchema = z.object({
  id: z.string().trim().uuid({ message: "Invalid enrollment ID." }),
});

export const listEnrollmentsQuerySchema = z.object({
  search: z
    .string()
    .trim()
    .optional()
    .transform((val) => (val === "" ? undefined : val)),
  academicBatchId: optionalUuid("Invalid academic batch ID."),
  courseId: optionalUuid("Invalid course ID."),
  studentId: optionalUuid("Invalid student ID."),
  status: z.enum(ENROLLMENT_STATUS, { message: "Invalid status." }).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(200).default(50),
});

export type CreateEnrollmentInputDto = z.infer<typeof createEnrollmentSchema>;
export type UpdateEnrollmentInputDto = z.infer<typeof updateEnrollmentSchema>;
export type ListEnrollmentsQueryDto = z.infer<typeof listEnrollmentsQuerySchema>;
export type EnrollmentIdParamDto = z.infer<typeof enrollmentIdParamSchema>;