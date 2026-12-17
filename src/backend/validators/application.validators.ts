import { z } from 'zod';

export const ApplicationStatusEnum = z.enum([
  'pending',
  'accepted',
  'rejected',
  'withdrawn',
  'canceled',
]);

export const CreateApplicationSchema = z
  .object({
    opportunityId: z.string().trim().min(1, 'Opportunity ID is required'),
    preferredShift: z.enum(['morning', 'evening', 'flexible']).optional(),
    studentUniversity: z.string().trim().min(2, 'University is required').max(150),
    studentAcademicYear: z.string().trim().min(1, 'Academic year is required').max(50),
    studentPhone: z.string().trim().min(7, 'Valid phone number is required').max(30),
    studentNote: z.string().trim().max(1500).nullable().optional().transform((v) => v ?? ''),
  })
  .strict();

export const DecideApplicationSchema = z
  .object({
    decision: z.enum(['accepted', 'rejected']),
    decisionNote: z.string().trim().max(1000).optional(),
  })
  .strict();

export type CreateApplicationInput = z.infer<typeof CreateApplicationSchema>;
export type DecideApplicationInput = z.infer<typeof DecideApplicationSchema>;
