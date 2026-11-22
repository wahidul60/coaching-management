import { z } from 'zod';

export const createCourseSchema = z.object({
  name: z.string().trim().min(1, { message: 'Course name is required and cannot be empty.' }).max(150, { message: 'Course name cannot exceed 150 characters.' }),
  category: z.enum(['Academic', 'Admission'], {
    errorMap: () => ({ message: 'Category must be either Academic or Admission.' }),
  }),
  academicBatch: z.string().trim().min(1, { message: 'Academic batch is required.' }),
  fee: z.number().nonnegative({ message: 'Fee must be a non-negative number.' }),
  description: z.string().trim().optional().nullable(),
  isActive: z.boolean().optional(),
  createdBy: z.string().trim().min(1, { message: 'Created by is required.' }),
});

export const updateCourseSchema = createCourseSchema.partial();

export type CreateCourseInputDto = z.infer<typeof createCourseSchema>;
export type UpdateCourseInputDto = z.infer<typeof updateCourseSchema>;

