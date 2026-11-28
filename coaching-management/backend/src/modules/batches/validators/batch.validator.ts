import { z } from 'zod';

export const createAcademicBatchSchema = z.object({
  name: z.string().trim().min(1, { message: 'Batch name is required and cannot be empty.' }).max(150, { message: 'Batch name cannot exceed 150 characters.' }),
});

export const updateAcademicBatchSchema = createAcademicBatchSchema.partial();

export type CreateAcademicBatchInputDto = z.infer<typeof createAcademicBatchSchema>;
export type UpdateAcademicBatchInputDto = z.infer<typeof updateAcademicBatchSchema>;
