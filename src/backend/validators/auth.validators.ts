import { z } from 'zod';

/**
 * Password complexity regex:
 * - At least 8 characters
 * - At least one lowercase letter
 * - At least one uppercase letter
 * - At least one number
 * - At least one special character
 */
export const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^a-zA-Z\d]).{8,}$/;

export const AccountTypeSchema = z.enum(['student', 'coordinator', 'admin']);

export const RegisterSchema = z
  .object({
    email: z
      .string()
      .trim()
      .email('Invalid email address')
      .toLowerCase(),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(
        PASSWORD_REGEX,
        'Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character'
      ),
    confirmPassword: z.string().optional(),
    fullName: z
      .string()
      .trim()
      .min(2, 'Full name must be at least 2 characters')
      .max(100, 'Full name cannot exceed 100 characters'),
    accountType: AccountTypeSchema,
    // Optional pharmacy fields for coordinators registering their organization directly
    pharmacyName: z.string().trim().min(2).max(120).optional(),
    city: z.string().trim().optional(),
    contactPhone: z.string().trim().optional(),
    detailedAddress: z.string().trim().optional(),
  })
  .strict()
  .refine(
    (data) => {
      if (data.confirmPassword !== undefined && data.confirmPassword !== data.password) {
        return false;
      }
      return true;
    },
    {
      message: 'Passwords do not match',
      path: ['confirmPassword'],
    }
  );

export const LoginSchema = z
  .object({
    email: z.string().trim().email('Invalid email address').toLowerCase(),
    password: z.string().min(1, 'Password is required'),
    expectedRole: AccountTypeSchema.optional(), // e.g. active tab in login modal ('student' or 'coordinator')
  })
  .strict();

export type RegisterInput = z.infer<typeof RegisterSchema>;
export type LoginInput = z.infer<typeof LoginSchema>;
