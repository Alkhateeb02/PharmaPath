import { z } from 'zod';

/**
 * Profile update schema for users
 * Email is immutable and cannot be changed
 */
export const ProfileUpdateSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, 'Full name must be at least 2 characters')
      .max(100, 'Full name cannot exceed 100 characters')
      .optional(),
    city: z
      .string()
      .trim()
      .max(60, 'City name is too long')
      .optional(),
    preferredSector: z
      .enum(['community', 'hospital', 'company', 'factory'])
      .optional(),
  })
  .strict();

export type ProfileUpdateInput = z.infer<typeof ProfileUpdateSchema>;