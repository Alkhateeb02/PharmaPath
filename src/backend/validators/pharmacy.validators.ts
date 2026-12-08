import { z } from 'zod';

export const PharmacyProfileUpdateSchema = z
  .object({
    pharmacyName: z.string().trim().min(2).max(150).optional(),
    licenseNumber: z.string().trim().max(50).nullable().optional(),
    city: z.string().trim().min(2).max(60).optional(),
    detailedAddress: z.string().trim().min(5).max(300).optional(),
    contactPhone: z.union([z.literal(''), z.string().trim().min(7).max(30)]).optional(),
    description: z.string().trim().max(1000).nullable().optional(),
    // Note: contactEmail is strictly read-only and mirrors User.email; rejected if provided in update payload
  })
  .strict();

export type PharmacyProfileUpdateInput = z.infer<typeof PharmacyProfileUpdateSchema>;
