import { NextRequest } from 'next/server';
import { getAuthenticatedUser, errorResponse, successResponse } from '@/backend/apiHelpers';
import { authService } from '@/backend/container';
import { hashPassword } from '@/backend/security/password';
import { z } from 'zod';

const PasswordChangeSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z
    .string()
    .min(8, 'New password must be at least 8 characters')
    .regex(
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^a-zA-Z\d]).{8,}$/,
      'New password must contain at least one uppercase letter, one lowercase letter, one number, and one special character'
    ),
  confirmPassword: z.string(),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: 'New passwords do not match',
  path: ['confirmPassword'],
});

export async function POST(req: NextRequest) {
  const auth = getAuthenticatedUser(req);
  if (!auth) {
    return errorResponse('Authentication required', 401);
  }

  try {
    const body = await req.json();
    const input = PasswordChangeSchema.parse(body);

    // Change the password
    await authService.changePassword(auth.user.userId, input.currentPassword, input.newPassword);

    return successResponse({ message: 'Password changed successfully' }, 200, auth.renewedToken);
  } catch (err: any) {
    return errorResponse(err.message || 'Password change failed', 400, err.errors);
  }
}