import { NextRequest } from 'next/server';
import { z } from 'zod';
import { errorResponse, successResponse } from '@/backend/apiHelpers';
import { verifyOtpOnly } from '@/backend/security/otpStore';
import { checkRateLimit } from '@/backend/security/rateLimiter';

const VerifyOtpSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
  otp: z.string().trim().length(6, 'OTP must be 6 digits'),
});

export async function POST(req: NextRequest) {
  const ip = req.headers.get('x-forwarded-for') || 'unknown';
  const rateLimit = checkRateLimit(`auth:verify-otp:${ip}`, 15, 15 * 60 * 1000);
  if (!rateLimit.allowed) {
    return errorResponse('Too many requests. Please try again later.', 429);
  }

  try {
    const body = await req.json();
    const { email, otp } = VerifyOtpSchema.parse(body);

    const valid = verifyOtpOnly(email, otp);
    if (!valid) {
      return errorResponse('Invalid or expired OTP', 400);
    }

    return successResponse({ valid: true });
  } catch (err: any) {
    return errorResponse(err.message || 'Invalid OTP', 400, err.errors);
  }
}
