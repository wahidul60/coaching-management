import { z } from "zod";

export const createCourseSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, { message: "Course name is required and cannot be empty." })
    .max(150, { message: "Course name cannot exceed 150 characters." }),
  category: z
    .string()
    .trim()
    .min(1, { message: "Category is required and cannot be empty." })
    .max(100, { message: "Category cannot exceed 100 characters." }),
  academicBatchId: z
    .string()
    .trim()
    .min(1, { message: "Academic batch ID is required." }),
  fee: z
    .number()
    .nonnegative({ message: "Fee must be a non-negative number." }),
  description: z.string().trim().optional().nullable(),
  isActive: z.boolean().optional(),
  createdBy: z
    .string()
    .trim()
    .min(1, { message: "Created by is required." })
    .max(150, { message: "Created by cannot exceed 150 characters." }),
});

export const updateCourseSchema = createCourseSchema.partial();

export type CreateCourseInputDto = z.infer<typeof createCourseSchema>;
export type UpdateCourseInputDto = z.infer<typeof updateCourseSchema>;
