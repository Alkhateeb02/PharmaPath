import { NextRequest } from 'next/server';
import { z } from 'zod';
import { errorResponse, successResponse } from '@/backend/apiHelpers';
import * as pgDb from '@/backend/db/postgresql';
import { comparePassword, hashPassword } from '@/backend/security/password';
import { verifyAndConsumeOtp } from '@/backend/security/otpStore';
import { checkRateLimit } from '@/backend/security/rateLimiter';

const ResetPasswordSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
  otp: z.string().trim().length(6, 'OTP must be 6 digits'),
  newPassword: z.string().min(6, 'Password must be at least 6 characters').max(128),
});

export async function POST(req: NextRequest) {
  const ip = req.headers.get('x-forwarded-for') || 'unknown';
  const rateLimit = checkRateLimit(`auth:reset:${ip}`, 10, 15 * 60 * 1000);
  if (!rateLimit.allowed) {
    return errorResponse('Too many requests. Please try again later.', 429);
  }

  try {
    const body = await req.json();
    const { email, otp, newPassword } = ResetPasswordSchema.parse(body);

    const user = await pgDb.findUserByEmail(email.toLowerCase());
    if (!user) {
      return errorResponse('No account found with this email address', 404);
    }

    const valid = verifyAndConsumeOtp(user.email, otp);
    if (!valid) {
      return errorResponse('Invalid or expired OTP', 400);
    }

    const isSameAsOld = await comparePassword(newPassword, user.passwordHash);
    if (isSameAsOld) {
      return errorResponse('New password cannot be the same as your current password', 400);
    }

    const newHash = await hashPassword(newPassword);
    await pgDb.updateUserPassword(user.id, newHash);

    return successResponse({
      message: 'Password reset successfully',
    });
  } catch (err: any) {
    return errorResponse(err.message || 'Password reset failed', 400, err.errors);
  }
}
