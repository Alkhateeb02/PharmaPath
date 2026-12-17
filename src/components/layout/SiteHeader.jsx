'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'motion/react';
import { Menu, X, Globe, LogOut, User } from 'lucide-react';
import { siteConfig } from '@/config/siteConfig';
import { useLanguage } from '@/context/LanguageProvider';
import ThemeToggle from '@/components/ui/ThemeToggle';
import { useIsAuthenticated } from '@/hooks/useStudentData';
import PharmaLogo4  from '@/imgs/PharmaLogo4.svg';

export default function SiteHeader() {
  const { t } = useTranslation('common');
  const { language, toggleLanguage } = useLanguage();
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const logoRef = useRef(null);
  const heartbeatRef = useRef(null);
  const { isAuthenticated, userRole, loading } = useIsAuthenticated(pathname);
  const dashboardHref = userRole === 'coordinator' ? '/pharmacy-dashboard' : '/dashboard';

  useEffect(() => {
    const logo = logoRef.current;
    if (!logo || typeof logo.animate !== 'function') return;

    const focusAnim = logo.animate(
      [
        { filter: 'blur(14px)', transform: 'scale(1.15)', opacity: 0 },
        { filter: 'blur(0px)', transform: 'scale(1)', opacity: 1 },
      ],
      {
        duration: 900,
        fill: 'forwards',
        easing: 'ease-out',
      }
    );

    return () => {
      focusAnim.cancel();
    };
  }, []);

  const handleLogoMouseEnter = () => {
    const logo = logoRef.current;
    if (!logo || typeof logo.animate !== 'function') return;
    heartbeatRef.current?.cancel();
    heartbeatRef.current = logo.animate(
      [
        { transform: 'scale(1)', offset: 0 },
        { transform: 'scale(1.12)', offset: 0.14 }, // "Lub"
        { transform: 'scale(1)', offset: 0.28 },
        { transform: 'scale(1.08)', offset: 0.42 }, // "Dub"
        { transform: 'scale(1)', offset: 0.7 },
        { transform: 'scale(1)', offset: 1 }, // Resting pause
      ],
      {
        duration: 1300,
        iterations: Infinity,
        easing: 'ease-in-out',
      }
    );
  };

  const handleLogoMouseLeave = () => {
    heartbeatRef.current?.cancel();
    heartbeatRef.current = null;
  };

  const isActive = (href) =>
    href === '/' ? pathname === '/' : pathname && pathname.startsWith(href);

  // Check if we're on auth pages (login/register/signup)
  const isAuthPage =
    pathname?.startsWith('/auth/login') ||
    pathname?.startsWith('/auth/register') ||
    pathname?.startsWith('/login') ||
    pathname?.startsWith('/signup');

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
      });
    } catch (err) {
      console.error('Logout error:', err);
    }
    router.push('/auth/login');
  };

  // Don't show auth buttons while loading or on auth pages
  const showAuthButtons = !loading && !isAuthPage;

  return (
    <header
      style={{ viewTransitionName: 'site-header' }}
      className="sticky top-0 z-40 bg-white/90 dark:bg-[#061a16]/90 backdrop-blur-xl border-b border-[#99dcd2]/70 dark:border-[#1e403a] transition-colors"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between gap-4">
        <Link
          href="/"
          aria-label={siteConfig.brandName}
          onMouseEnter={handleLogoMouseEnter}
          onMouseLeave={handleLogoMouseLeave}
          className="flex items-center shrink-0"
        >
          <Image
            id="pharma-logo"
            ref={logoRef}
            src={PharmaLogo4}
            alt={siteConfig.brandName}
            priority
            className="h-10 sm:h-12 w-auto object-contain"
          />
        </Link>

        <nav
          aria-label="Primary"
          className="hidden lg:flex items-center gap-1 bg-[#ccede8]/45 dark:bg-[#0b1e1b] p-1 rounded-2xl border border-[#99dcd2]/70 dark:border-[#1e403a]"
        >
          {siteConfig.navLinks.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={`relative px-4 py-1.5 rounded-xl text-sm font-medium transition-colors ${
                  active ? 'text-white font-semibold' : 'text-[#004339] dark:text-[#ccede8] hover:text-[#00a78e]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="activeNavPill"
                    transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                    className="absolute inset-0 rounded-xl bg-[#00a78e] -z-10 shadow-xs"
                  />
                )}
                <span>{t(item.labelKey)}</span>
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <ThemeToggle />

          <button
            type="button"
            onClick={toggleLanguage}
            aria-label={language === 'ar' ? 'Switch to English' : 'التحويل إلى العربية'}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-[#004339] dark:text-[#ccede8] bg-[#ccede8]/60 dark:bg-[#0b1e1b] hover:bg-[#99dcd2]/60 dark:hover:bg-[#132b26] border border-[#99dcd2] dark:border-[#1e403a] transition-colors cursor-pointer"
          >
            <Globe className="w-3.5 h-3.5 text-[#008672] dark:text-[#00a78e]" />
            <span>{language === 'ar' ? 'EN' : 'عربي'}</span>
          </button>

          {/* Auth buttons - show different ones based on authentication state */}
          {showAuthButtons && isAuthenticated && (
            <>
              {/* Dashboard Link */}
              <Link
                href={dashboardHref}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-[#004339] dark:text-[#ccede8] hover:bg-[#ccede8]/50 dark:hover:bg-[#0b1e1b] transition-colors"
              >
                <User className="w-3.5 h-3.5" />
                <span>{t('nav.dashboard')}</span>
              </Link>

              <button
                type="button"
                onClick={handleLogout}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-white bg-[#a70019] hover:bg-[#7a0012] transition-colors shadow-xs"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>{t('nav.logout')}</span>
              </button>
            </>
          )}

          {/* Show login/register when not authenticated */}
          {!isAuthenticated && showAuthButtons && (
            <>
              <Link
                href="/auth/login"
                className="hidden sm:inline-flex px-3.5 py-1.5 rounded-xl text-xs font-semibold text-[#004339] dark:text-[#ccede8] hover:bg-[#ccede8]/50 dark:hover:bg-[#0b1e1b] transition-colors"
              >
                {t('nav.login')}
              </Link>

              <Link
                href="/auth/register"
                className="hidden sm:inline-flex px-4 py-2 rounded-xl text-xs font-semibold bg-[#00a78e] text-white hover:bg-[#008672] transition-colors shadow-xs"
              >
                {t('nav.register')}
              </Link>
            </>
          )}

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-label="Menu"
            className="lg:hidden p-2 rounded-xl border border-[#99dcd2] dark:border-[#1e403a] text-[#004339] dark:text-[#ccede8] hover:bg-[#ccede8]/50 dark:hover:bg-[#0b1e1b] cursor-pointer"
          >
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="lg:hidden overflow-hidden border-t border-[#99dcd2] dark:border-[#16332d] bg-white dark:bg-[#061a16]"
          >
            <div className="px-4 py-4 space-y-3">
              <nav aria-label="Mobile" className="flex flex-col gap-1">
                {siteConfig.navLinks.map((item) => {
                  const active = isActive(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMenuOpen(false)}
                      className={`px-3.5 py-2.5 rounded-xl text-sm font-semibold flex items-center justify-between ${
                        active ? 'bg-[#00a78e] text-white' : 'text-[#004339] dark:text-[#ccede8] hover:bg-[#ccede8]/40 dark:hover:bg-[#0b1e1b]'
                      }`}
                    >
                      <span>{t(item.labelKey)}</span>
                    </Link>
                  );
                })}
              </nav>

              {showAuthButtons && (
                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#ccede8] dark:border-[#1e403a]">
                  {/* Auth buttons for mobile */}
                  {isAuthenticated ? (
                    <>
                      <Link
                        href={dashboardHref}
                        onClick={() => setMenuOpen(false)}
                        className="text-center py-2.5 rounded-xl text-xs font-semibold border border-[#99dcd2] dark:border-[#1e403a] text-[#004339] dark:text-[#ccede8]"
                      >
                        {t('nav.dashboard')}
                      </Link>
                      <button
                        type="button"
                        onClick={() => {
                          handleLogout();
                          setMenuOpen(false);
                        }}
                        className="text-center py-2.5 rounded-xl text-xs font-semibold bg-[#a70019] text-white cursor-pointer"
                      >
                        {t('nav.logout')}
                      </button>
                    </>
                  ) : (
                    <>
                      <Link
                        href="/auth/login"
                        onClick={() => setMenuOpen(false)}
                        className="text-center py-2.5 rounded-xl text-xs font-semibold border border-[#99dcd2] dark:border-[#1e403a] text-[#004339] dark:text-[#ccede8]"
                      >
                        {t('nav.login')}
                      </Link>
                      <Link
                        href="/auth/register"
                        onClick={() => setMenuOpen(false)}
                        className="text-center py-2.5 rounded-xl text-xs font-semibold bg-[#00a78e] text-white"
                      >
                        {t('nav.register')}
                      </Link>
                    </>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}