interface OtpEntry {
  otp: string;
  expiresAt: number;
  attempts: number;
}

const MAX_OTP_ATTEMPTS = 5;

const globalForOtp = globalThis as unknown as {
  __pharmaOtpStore?: Map<string, OtpEntry>;
};

const otpStore: Map<string, OtpEntry> =
  globalForOtp.__pharmaOtpStore ?? new Map<string, OtpEntry>();

if (!globalForOtp.__pharmaOtpStore) {
  globalForOtp.__pharmaOtpStore = otpStore;
}

export function generateAndStoreOtp(email: string, ttlMs = 10 * 60 * 1000): string {
  const otp = String(Math.floor(100000 + Math.random() * 900000));
  otpStore.set(email.trim().toLowerCase(), {
    otp,
    expiresAt: Date.now() + ttlMs,
    attempts: 0,
  });
  return otp;
}

export function verifyOtpOnly(email: string, otp: string): boolean {
  const key = email.trim().toLowerCase();
  const entry = otpStore.get(key);
  if (!entry) return false;
  if (Date.now() > entry.expiresAt) {
    otpStore.delete(key);
    return false;
  }
  if (entry.otp !== otp.trim()) {
    entry.attempts += 1;
    if (entry.attempts >= MAX_OTP_ATTEMPTS) {
      otpStore.delete(key);
    }
    return false;
  }
  return true;
}

export function verifyAndConsumeOtp(email: string, otp: string): boolean {
  const key = email.trim().toLowerCase();
  const entry = otpStore.get(key);
  if (!entry) return false;
  if (Date.now() > entry.expiresAt) {
    otpStore.delete(key);
    return false;
  }
  if (entry.otp !== otp.trim()) {
    entry.attempts += 1;
    if (entry.attempts >= MAX_OTP_ATTEMPTS) {
      otpStore.delete(key);
    }
    return false;
  }
  otpStore.delete(key);
  return true;
}
