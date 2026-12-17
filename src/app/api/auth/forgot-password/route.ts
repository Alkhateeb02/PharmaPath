import { NextRequest } from 'next/server';
import { z } from 'zod';
import { errorResponse, successResponse } from '@/backend/apiHelpers';
import * as pgDb from '@/backend/db/postgresql';
import { generateAndStoreOtp } from '@/backend/security/otpStore';
import { checkRateLimit } from '@/backend/security/rateLimiter';

const ForgotPasswordSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
});

export async function POST(req: NextRequest) {
  const ip = req.headers.get('x-forwarded-for') || 'unknown';
  const rateLimit = checkRateLimit(`auth:forgot:${ip}`, 10, 15 * 60 * 1000);
  if (!rateLimit.allowed) {
    return errorResponse('Too many requests. Please try again later.', 429);
  }

  try {
    const body = await req.json();
    const { email } = ForgotPasswordSchema.parse(body);

    const user = await pgDb.findUserByEmail(email.toLowerCase());
    if (!user) {
      return errorResponse('No account found with this email address', 404);
    }

    const otp = generateAndStoreOtp(user.email);
    console.log(`\n========================================`);
    console.log(`[PharmaPath OTP] Password Reset`);
    console.log(`Email: ${user.email}`);
    console.log(`OTP:   ${otp}`);
    console.log(`========================================\n`);

    return successResponse({
      message: 'OTP sent to terminal',
      email: user.email,
    });
  } catch (err: any) {
    return errorResponse(err.message || 'Invalid request', 400, err.errors);
  }
}
