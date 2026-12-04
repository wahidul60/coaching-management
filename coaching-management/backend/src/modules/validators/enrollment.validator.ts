import { z } from "zod";

export const createEnrollmentSchema = z.object({
  studentId: z.string().uuid({ message: "Invalid student ID." }),
  courseId: z.string().uuid({ message: "Invalid course ID." }),
  academicBatchId: z.string().uuid({ message: "Invalid academic batch ID." }),
  agreedFee: z.coerce
    .number()
    .min(0, { message: "Agreed fee must be 0 or more." }),
  status: z
    .enum(["ACTIVE", "COMPLETED", "DROPPED"], { message: "Invalid status." })
    .default("ACTIVE")
    .optional(),
  enrolledAt: z.coerce.date({ message: "Invalid enrollment date." }).optional(),
});

export const updateEnrollmentSchema = createEnrollmentSchema
  .partial()
  .refine((obj) => Object.keys(obj).length > 0, {
    message: "At least one field is required.",
  });

export const enrollmentIdParamSchema = z.object({
  id: z.string().uuid({ message: "Invalid enrollment ID." }),
});

export const listEnrollmentsQuerySchema = z.object({
  search: z
    .string()
    .trim()
    .optional()
    .transform((val) => (val === "" ? undefined : val)),
  academicBatchId: z
    .string()
    .uuid({ message: "Invalid academic batch ID." })
    .optional()
    .or(z.literal("").transform(() => undefined)),
  status: z
    .enum(["ACTIVE", "COMPLETED", "DROPPED"], { message: "Invalid status." })
    .optional(),
});

export type CreateEnrollmentInput = z.infer<typeof createEnrollmentSchema>;
export type UpdateEnrollmentInput = z.infer<typeof updateEnrollmentSchema>;
export type ListEnrollmentsQuery = z.infer<typeof listEnrollmentsQuerySchema>;
