'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useTranslation } from 'react-i18next';
import { motion } from 'motion/react';
import { CheckCircle2, Sparkles, GraduationCap, Building2, ShieldCheck, HeartPulse, Eye, EyeOff } from 'lucide-react';
import InputField from '@/components/ui/InputField';
import { setUserRegistered } from '@/data/studentDashboardData';
import medicineIllustration from '@/imgs/undraw_medicine_hqqg.svg';

export default function LoginScreen() {
  const router = useRouter();
  const { t } = useTranslation('common');
  const [role, setRole] = useState('student');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotStep, setForgotStep] = useState('email');
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotOtp, setForgotOtp] = useState('');
  const [forgotNewPassword, setForgotNewPassword] = useState('');
  const [forgotConfirmPassword, setForgotConfirmPassword] = useState('');
  const [showNewPass, setShowNewPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);
  const [forgotError, setForgotError] = useState('');
  const [forgotSuccess, setForgotSuccess] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);

  useEffect(() => {
    setSubmitted(false);
    setErrorMsg('');
    setLoading(false);

    let cancelled = false;
    fetch('/api/auth/me', { credentials: 'include' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data?.user) {
          router.replace(data.user.accountType === 'coordinator' ? '/pharmacy-dashboard' : '/dashboard');
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [router]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!email.trim() || !password.trim()) {
      setErrorMsg('Please enter both email and password.');
      return;
    }

    setLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          password,
          expectedRole: role,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Login failed');
      }

      setSubmitted(true);
      setUserRegistered(true);

      router.push(role === 'coordinator' ? '/pharmacy-dashboard' : '/dashboard');
    } catch (err) {
      setErrorMsg(err.message || 'Invalid credentials. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[85vh] bg-[#f6fbfa] dark:bg-[#051411] py-10 sm:py-16 flex items-center transition-colors">
      <div className="mx-auto w-full max-w-lg lg:max-w-5xl px-4 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Visual Showcase Card (Hidden on mobile, visible on desktop) */}
          <div className="hidden lg:flex lg:col-span-5 relative overflow-hidden rounded-3xl border border-[#99dcd2]/70 dark:border-[#1e403a] bg-gradient-to-br from-[#e7f7f4] via-[#f1faf8] to-white dark:from-[#09221d] dark:via-[#0c2822] dark:to-[#061714] p-6 sm:p-8 flex-col justify-between shadow-xs">
            {/* Ambient Background Glows */}
            <div className="pointer-events-none absolute -top-16 -start-16 w-52 h-52 rounded-full bg-[#00a78e]/15 blur-3xl dark:bg-[#00a78e]/20" />
            <div className="pointer-events-none absolute -bottom-16 -end-16 w-56 h-56 rounded-full bg-[#a70019]/10 blur-3xl dark:bg-[#a70019]/15" />

            {/* Top Brand Pill */}
            <div className="relative z-10 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/80 dark:bg-[#0b1e1b]/80 border border-[#99dcd2] dark:border-[#1e403a] text-xs font-bold text-[#006455] dark:text-[#99dcd2] shadow-2xs backdrop-blur-xs">
                <Sparkles className="w-3.5 h-3.5 text-[#00a78e]" />
                <span>PharmaPath</span>
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border border-[#f3b8c1] bg-[#fde8eb]/80 text-[#7a0012] dark:border-[#7a0012]/50 dark:bg-[#3d0009]/40 dark:text-[#ff6b81] text-[11px] font-semibold">
                <ShieldCheck className="w-3.5 h-3.5 text-[#a70019] dark:text-[#ff6b81]" />
                <span>Portal</span>
              </span>
            </div>

            {/* Illustration: Medicine (الرئيسية، واضحة وحيوية) */}
            <div className="relative my-6 sm:my-8 flex items-center justify-center min-h-[220px] sm:min-h-[260px]">
              <motion.div
                animate={{ y: [0, -6, 0] }}
                transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
                className="relative z-10 w-56 sm:w-64 md:w-72 h-44 sm:h-52 filter drop-shadow-md"
              >
                <Image
                  src={medicineIllustration}
                  alt="Medicine & Pharmacy"
                  className="w-full h-full object-contain"
                  priority
                />
              </motion.div>
            </div>

            {/* Bottom Insight Card */}
            <div className="relative z-10 pt-4 border-t border-[#99dcd2]/40 dark:border-[#1e403a]/70">
              <div className="flex items-start gap-2.5">
                <div className="p-1.5 rounded-lg bg-[#fde8eb] border border-[#f3b8c1] text-[#a70019] dark:bg-[#3d0009]/40 dark:border-[#7a0012]/60 dark:text-[#ff6b81] shrink-0 mt-0.5">
                  <HeartPulse className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-xs font-bold text-[#00211c] dark:text-white">
                    {role === 'student' ? t('authPages.roleStudent') : t('authPages.roleCoordinator')}
                  </h3>
                  <p className="text-[11px] text-[#004339]/80 dark:text-[#99dcd2]/80 mt-0.5 leading-relaxed">
                    {role === 'student' ? t('authPages.roleStudentDesc') : t('authPages.roleCoordinatorDesc')}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Form Card */}
          <div className="lg:col-span-7 flex flex-col justify-center">
            <div className="rounded-3xl border border-[#dcefea] dark:border-[#1e403a] bg-white dark:bg-[#0b1e1b] shadow-xs">
              <div className="p-7 sm:p-9">
              <div className="mb-6">
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#00211c] dark:text-white mb-2">
                  {t('authPages.loginTitle')}
                </h1>
                <p className="text-sm text-[#004339]/80 dark:text-[#99dcd2]/80">
                  {t('authPages.loginSubtitle')}
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Role Selector Section */}
                <div>
                  <span className="block text-xs font-semibold text-[#004339] dark:text-[#ccede8] mb-2">
                    {t('authPages.roleLabel')}
                  </span>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setRole('student')}
                      className={`rounded-2xl border p-3 flex items-center gap-2.5 text-start transition-all cursor-pointer ${role === 'student'
                        ? 'bg-[#00a78e] text-white border-[#00a78e] shadow-xs'
                        : 'bg-[#ccede8]/20 dark:bg-[#061a16] text-[#004339] dark:text-[#ccede8] border-[#99dcd2] dark:border-[#1e403a] hover:bg-[#ccede8]/40 dark:hover:bg-[#0d2a23]'
                        }`}
                    >
                      <div
                        className={`p-1.5 rounded-lg shrink-0 ${role === 'student'
                          ? 'bg-white/20 text-white'
                          : 'bg-[#00a78e]/10 text-[#00a78e]'
                          }`}
                      >
                        <GraduationCap className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <span className="block text-xs font-bold truncate">
                          {t('authPages.roleStudent')}
                        </span>
                        <span
                          className={`block text-[10px] truncate ${role === 'student' ? 'text-white/80' : 'opacity-70'
                            }`}
                        >
                          {t('authPages.roleStudentDesc')}
                        </span>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setRole('coordinator')}
                      className={`rounded-2xl border p-3 flex items-center gap-2.5 text-start transition-all cursor-pointer ${role === 'coordinator'
                        ? 'bg-[#00a78e] text-white border-[#00a78e] shadow-xs'
                        : 'bg-[#ccede8]/20 dark:bg-[#061a16] text-[#004339] dark:text-[#ccede8] border-[#99dcd2] dark:border-[#1e403a] hover:bg-[#ccede8]/40 dark:hover:bg-[#0d2a23]'
                        }`}
                    >
                      <div
                        className={`p-1.5 rounded-lg shrink-0 ${role === 'coordinator'
                          ? 'bg-white/20 text-white'
                          : 'bg-[#00a78e]/10 text-[#00a78e]'
                          }`}
                      >
                        <Building2 className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <span className="block text-xs font-bold truncate">
                          {t('authPages.roleCoordinator')}
                        </span>
                        <span
                          className={`block text-[10px] truncate ${role === 'coordinator' ? 'text-white/80' : 'opacity-70'
                            }`}
                        >
                          {t('authPages.roleCoordinatorDesc')}
                        </span>
                      </div>
                    </button>
                  </div>
                </div>

                {/* Email Field Section */}
                <InputField
                  id="login-email"
                  type="email"
                  label={t('authPages.emailLabel')}
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />

                {/* Password Field Section */}
                <InputField
                  id="login-password"
                  type="password"
                  label={t('authPages.passwordLabel')}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />

                {/* Error Notice */}
                {errorMsg && (
                  <div className="rounded-xl bg-[#fde8eb] dark:bg-[#3d0009]/50 border border-[#f3b8c1] dark:border-[#7a0012] p-3 text-xs font-semibold text-[#a70019] dark:text-[#ff6b81]">
                    {errorMsg}
                  </div>
                )}

                {/* Feedback Notice Section */}
                {submitted && (
                  <div className="rounded-xl bg-[#ccede8]/40 dark:bg-[#061a16] border border-[#99dcd2] dark:border-[#1e403a] p-3 flex items-center gap-2 text-xs font-medium text-[#004339] dark:text-[#99dcd2]">
                    <CheckCircle2 className="w-4 h-4 text-[#00a78e] shrink-0" />
                    <span>تم تسجيل الدخول بنجاح! جاري التوجيه...</span>
                  </div>
                )}

                {/* Forgot Password Link */}
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      setForgotOpen(true);
                      setForgotStep('email');
                      setForgotEmail(email || '');
                      setForgotOtp('');
                      setForgotNewPassword('');
                      setForgotConfirmPassword('');
                      setShowNewPass(false);
                      setShowConfirmPass(false);
                      setForgotError('');
                      setForgotSuccess('');
                    }}
                    className="text-xs font-semibold text-[#00a78e] hover:text-[#008672] cursor-pointer"
                  >
                    {t('authPages.forgotPassword', { defaultValue: 'Forgot Password?' })}
                  </button>
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-2xl bg-[#00a78e] hover:bg-[#008672] text-white py-3.5 text-sm font-bold transition-all duration-200 cursor-pointer shadow-xs hover:shadow-sm active:scale-[0.99] disabled:opacity-80 flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <>
                      <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>
                        {role === 'coordinator'
                          ? t('authPages.signingInCoordinator', {
                              defaultValue: 'جاري الدخول إلى لوحة الصيدلية...',
                            })
                          : t('authPages.signingInStudent', {
                              defaultValue: 'جاري الدخول إلى لوحة الطالب...',
                            })}
                      </span>
                    </>
                  ) : (
                    <span>{t('authPages.loginSubmit')}</span>
                  )}
                </button>
              </form>

              {/* Switch to Register Section */}
              <div className="mt-6 pt-5 border-t border-[#eef7f5] dark:border-[#1e403a] text-xs text-[#004339]/80 dark:text-[#99dcd2]/80 flex items-center justify-between">
                <span>{t('authPages.switchToRegister')}</span>
                <Link
                  href="/auth/register"
                  className="font-bold text-[#a70019] dark:text-[#ff6b81] hover:underline"
                >
                  {t('authPages.registerSubmit')}
                </Link>
              </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Forgot Password Modal */}
      {forgotOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) setForgotOpen(false);
          }}
        >
          <div className="w-full max-w-md rounded-2xl border border-[#99dcd2] dark:border-[#1e403a] bg-white dark:bg-[#0b1e1b] p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#00211c] dark:text-white">
                {t('authPages.forgotPasswordTitle', { defaultValue: 'Reset Password' })}
              </h3>
              <button
                type="button"
                onClick={() => setForgotOpen(false)}
                className="text-xs font-semibold text-[#4f6f69] hover:text-[#00211c] dark:text-[#99dcd2] cursor-pointer"
              >
                ✕
              </button>
            </div>

            {forgotError && (
              <div className="rounded-xl bg-[#fde8eb] dark:bg-[#3d0009]/50 border border-[#f3b8c1] dark:border-[#7a0012] p-3 text-xs font-semibold text-[#a70019] dark:text-[#ff6b81]">
                {forgotError}
              </div>
            )}

            {forgotSuccess && (
              <div className="rounded-xl bg-[#ccede8]/40 dark:bg-[#061a16] border border-[#99dcd2] dark:border-[#1e403a] p-3 text-xs font-semibold text-[#004339] dark:text-[#99dcd2]">
                {forgotSuccess}
              </div>
            )}

            {forgotStep === 'email' && (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setForgotError('');
                  setForgotLoading(true);
                  try {
                    const res = await fetch('/api/auth/forgot-password', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ email: forgotEmail }),
                    });
                    const data = await res.json().catch(() => ({}));
                    if (!res.ok) throw new Error(data.error || 'Email not found');
                    setForgotStep('otp');
                  } catch (err) {
                    setForgotError(err.message);
                  } finally {
                    setForgotLoading(false);
                  }
                }}
                className="space-y-3"
              >
                <p className="text-xs text-[#4f6f69] dark:text-[#99dcd2]">
                  {t('authPages.forgotPasswordDesc')}
                </p>
                <input
                  type="email"
                  required
                  dir="ltr"
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full rounded-xl border border-[#99dcd2] dark:border-[#1e403a] bg-[#f6fbfa] dark:bg-[#061a16] px-3.5 py-2.5 text-sm text-[#00211c] dark:text-white focus:border-[#00a78e] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={forgotLoading}
                  className="w-full rounded-xl bg-[#00a78e] hover:bg-[#008672] text-white py-2.5 text-xs font-bold cursor-pointer disabled:opacity-60"
                >
                  {forgotLoading ? t('authPages.sendingOtp') : t('authPages.sendOtpBtn')}
                </button>
              </form>
            )}

            {forgotStep === 'otp' && (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setForgotError('');
                  setForgotLoading(true);
                  try {
                    const res = await fetch('/api/auth/verify-otp', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ email: forgotEmail, otp: forgotOtp }),
                    });
                    const data = await res.json().catch(() => ({}));
                    if (!res.ok) throw new Error(data.error || 'Invalid OTP');
                    setForgotStep('reset');
                  } catch (err) {
                    setForgotError(err.message);
                  } finally {
                    setForgotLoading(false);
                  }
                }}
                className="space-y-3"
              >
                <p className="text-xs text-[#4f6f69] dark:text-[#99dcd2]">
                  {t('authPages.enterOtpDesc')}
                </p>
                <input
                  type="text"
                  required
                  dir="ltr"
                  maxLength={6}
                  value={forgotOtp}
                  onChange={(e) => setForgotOtp(e.target.value)}
                  placeholder={t('authPages.otpPlaceholder')}
                  className="w-full rounded-xl border border-[#99dcd2] dark:border-[#1e403a] bg-[#f6fbfa] dark:bg-[#061a16] px-3.5 py-2.5 text-sm text-[#00211c] dark:text-white focus:border-[#00a78e] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={forgotLoading}
                  className="w-full rounded-xl bg-[#00a78e] hover:bg-[#008672] text-white py-2.5 text-xs font-bold cursor-pointer disabled:opacity-60"
                >
                  {forgotLoading ? t('authPages.verifyingOtp') : t('authPages.verifyOtpBtn')}
                </button>
              </form>
            )}

            {forgotStep === 'reset' && (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setForgotError('');
                  if (forgotNewPassword !== forgotConfirmPassword) {
                    setForgotError(t('authPages.passwordsMismatch'));
                    return;
                  }
                  setForgotLoading(true);
                  try {
                    const res = await fetch('/api/auth/reset-password', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        email: forgotEmail,
                        otp: forgotOtp,
                        newPassword: forgotNewPassword,
                      }),
                    });
                    const data = await res.json().catch(() => ({}));
                    if (!res.ok) throw new Error(data.error || 'Password reset failed');
                    setForgotSuccess(t('authPages.passwordResetSuccess'));
                    setTimeout(() => setForgotOpen(false), 1500);
                  } catch (err) {
                    setForgotError(err.message);
                  } finally {
                    setForgotLoading(false);
                  }
                }}
                className="space-y-3"
              >
                <p className="text-xs text-[#4f6f69] dark:text-[#99dcd2]">
                  {t('authPages.enterNewPassDesc')}
                </p>
                <div className="relative">
                  <input
                    type={showNewPass ? 'text' : 'password'}
                    required
                    minLength={6}
                    dir="ltr"
                    value={forgotNewPassword}
                    onChange={(e) => setForgotNewPassword(e.target.value)}
                    placeholder={t('authPages.newPasswordPlaceholder')}
                    className="w-full rounded-xl border border-[#99dcd2] dark:border-[#1e403a] bg-[#f6fbfa] dark:bg-[#061a16] px-3.5 py-2.5 pe-10 text-sm text-[#00211c] dark:text-white focus:border-[#00a78e] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPass((p) => !p)}
                    aria-label="Toggle new password visibility"
                    className="absolute inset-y-0 end-3 flex items-center text-[#006455] dark:text-[#99dcd2] cursor-pointer"
                  >
                    {showNewPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showConfirmPass ? 'text' : 'password'}
                    required
                    minLength={6}
                    dir="ltr"
                    value={forgotConfirmPassword}
                    onChange={(e) => setForgotConfirmPassword(e.target.value)}
                    placeholder={t('authPages.confirmNewPasswordPlaceholder')}
                    className="w-full rounded-xl border border-[#99dcd2] dark:border-[#1e403a] bg-[#f6fbfa] dark:bg-[#061a16] px-3.5 py-2.5 pe-10 text-sm text-[#00211c] dark:text-white focus:border-[#00a78e] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPass((p) => !p)}
                    aria-label="Toggle confirm password visibility"
                    className="absolute inset-y-0 end-3 flex items-center text-[#006455] dark:text-[#99dcd2] cursor-pointer"
                  >
                    {showConfirmPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <button
                  type="submit"
                  disabled={forgotLoading}
                  className="w-full rounded-xl bg-[#00a78e] hover:bg-[#008672] text-white py-2.5 text-xs font-bold cursor-pointer disabled:opacity-60"
                >
                  {forgotLoading ? t('authPages.resettingPassword') : t('authPages.resetPasswordBtn')}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
