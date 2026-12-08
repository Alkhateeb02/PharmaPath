'use client';

import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import { ArrowUpLeft, ArrowUpRight, Building2, CalendarDays, MapPin, Phone, Mail } from 'lucide-react';
import { useLanguage } from '@/context/LanguageProvider';
import { SECTORS } from '@/data/sectorsConfig';
import DashboardCard from './DashboardCard';

const WEEKDAYS_AR = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const WEEKDAYS_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function parseActiveWeekdays(scheduleText) {
  const text = String(scheduleText || '').toLowerCase();
  if ((text.includes('saturday') || text.includes('السبت')) && (text.includes('thursday') || text.includes('الخميس'))) {
    return [6, 0, 1, 2, 3, 4]; // Sat - Thu
  }
  if ((text.includes('sunday') || text.includes('الأحد')) && (text.includes('thursday') || text.includes('الخميس'))) {
    return [0, 1, 2, 3, 4]; // Sun - Thu
  }
  if (text.includes('weekend') || text.includes('نهاية الأسبوع') || text.includes('friday') || text.includes('الجمعة')) {
    return [6, 0, 1, 2, 3, 4, 5];
  }
  return [0, 1, 2, 3, 4]; // Default Sun - Thu
}

export default function AcceptedPharmacySection({ placement }) {
  const { t } = useTranslation('common');
  const { language, isRTL } = useLanguage();
  const pick = (field) => (typeof field === 'object' && field !== null ? field[language] || field.ar : field);
  const ExternalArrow = isRTL ? ArrowUpLeft : ArrowUpRight;
  const weekdays = language === 'en' ? WEEKDAYS_EN : WEEKDAYS_AR;

  // Handle case when no placement is accepted
  if (!placement || !placement.id) {
    return (
      <DashboardCard
        title={t('dashboard.pharmacy.title')}
        description={t('dashboard.pharmacy.desc')}
        className="h-full"
        bodyClassName="flex flex-col justify-between gap-4"
      >
        <div className="text-center py-8 text-gray-600 dark:text-gray-400">
          <Building2 className="h-8 w-8 mx-auto mb-2 text-teal-600" />
          <p className="text-xs">{language === 'ar' ? 'لم تقم بتأكيد أي فرصة تدريب بعد' : 'No training opportunity accepted yet'}</p>
          <p className="text-xs mt-1">{language === 'ar' ? 'انتقل إلى فرص التدريب للتقديم' : 'Browse opportunities to apply'}</p>
        </div>
      </DashboardCard>
    );
  }

  const trainingDaysText = pick(placement.trainingDays) || pick(placement.schedule) || '';
  const activeWeekdays = placement.activeWeekdays || parseActiveWeekdays(trainingDaysText);
  const sectorObj = SECTORS.find((s) => s.id === placement.sector);
  const phoneStr = pick(placement.coordinator?.phone) || '';
  const emailStr = placement.coordinator?.email || '';

  return (
    <DashboardCard
      title={t('dashboard.pharmacy.title')}
      description={t('dashboard.pharmacy.desc')}
      action={
        <Link
          href={`/opportunities/${placement.id}`}
          className="inline-flex items-center gap-1 rounded-lg border border-green-100 bg-green-50 px-2.5 py-1 text-xs font-medium text-teal-600 transition-colors hover:border-teal-500 hover:text-teal-500 dark:border-emerald-700 dark:bg-emerald-900 dark:text-teal-400"
        >
          <span>{t('dashboard.pharmacy.viewAd')}</span>
          <ExternalArrow className="h-3.5 w-3.5" />
        </Link>
      }
      className="h-full"
      bodyClassName="flex flex-col justify-between gap-4"
    >
      {/* Pharmacy Identity & Details */}
      <div className="space-y-3.5">
        <div className="flex items-start justify-between gap-3 rounded-xl border border-green-100 bg-green-50 p-3.5 dark:border-emerald-700 dark:bg-emerald-900">
          <div className="flex items-start gap-3 min-w-0">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-600 text-white">
              <Building2 className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <h3 className="truncate text-sm font-bold text-teal-900 dark:text-white sm:text-[15px]">
                {pick(placement.pharmacyName) || 'N/A'}
              </h3>
              <p className="mt-0.5 truncate text-xs text-gray-500 dark:text-gray-400">{pick(placement.branch) || 'N/A'}</p>
            </div>
          </div>
          <span className="shrink-0 rounded-full border border-pink-200 bg-pink-100/75 px-2.5 py-0.5 text-[11px] font-semibold text-[#7a0012] dark:border-pink-600/50 dark:bg-pink-800/30 dark:text-pink-400">
            {pick(sectorObj?.shortLabel) || placement.sector || 'N/A'}
          </span>
        </div>

        {/* Location & Shift Hours */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <div className="flex items-start gap-2.5 rounded-xl border border-[#eef7f5] bg-white p-3 dark:border-[#16332d] dark:bg-[#0b1e1b]">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#a70019]" />
            <div className="min-w-0">
              <p className="text-[11px] text-[#4f6f69] dark:text-[#8fb8b0]">{t('dashboard.pharmacy.location')}</p>
              <p className="mt-0.5 text-xs font-semibold leading-snug text-[#00211c] dark:text-white">
                {pick(placement.location) || 'N/A'}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2.5 rounded-xl border border-[#eef7f5] bg-white p-3 dark:border-[#16332d] dark:bg-[#0b1e1b]">
            <Phone className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
            <div className="min-w-0">
              <p className="text-[11px] text-[#4f6f69] dark:text-[#8fb8b0]">{t('dashboard.pharmacy.phone')}</p>
              <p className="mt-0.5 text-xs font-semibold leading-snug text-[#00211c] dark:text-white" dir="ltr">
                {phoneStr || 'N/A'}
              </p>
            </div>
          </div>
        </div>

        {/* Weekly Schedule Strip */}
        <div className="rounded-xl border border-[#eef7f5] bg-white p-3 dark:border-[#16332d] dark:bg-[#0b1e1b]">
          <div className="mb-2 flex items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-medium text-[#4f6f69] dark:text-[#8fb8b0]">
              <CalendarDays className="h-3.5 w-3.5 text-teal-600" />
              {t('dashboard.pharmacy.days')}
            </span>
            <span className="font-semibold text-[#00211c] dark:text-white">{pick(placement.trainingDays) || 'N/A'}</span>
          </div>
          <div className="grid grid-cols-7 gap-1">
            {weekdays.map((day, idx) => {
              const active = activeWeekdays.includes(idx);
              return (
                <span
                  key={day}
                  className={`flex h-7 items-center justify-center rounded-lg text-[11px] font-medium ${
                    active
                      ? 'bg-[#eef8f6] font-semibold text-teal-600 border border-[#cdebe5] dark:bg-[#10291f] dark:text-teal-400 dark:border-emerald-700'
                      : 'bg-[#f8faf9] text-gray-500 dark:bg-[#0d201d] dark:text-gray-400'
                  }`}
                >
                  {day}
                </span>
              );
            })}
          </div>
        </div>
      </div>

      {/* Coordinator Contact Footer */}
      <div className="flex flex-col gap-2.5 border-t border-[#eef7f5] pt-3.5 sm:flex-row sm:items-center sm:justify-between dark:border-[#16332d]">
        <div className="min-w-0">
          <p className="text-[11px] text-[#4f6f69] dark:text-[#8fb8b0]">{t('dashboard.pharmacy.coordinator')}</p>
          <p className="truncate text-xs font-semibold text-[#00211c] dark:text-white">
            {pick(placement.coordinator?.name) || 'N/A'}
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center sm:shrink-0">
          {phoneStr ? (
            <a
              href={`tel:${phoneStr.replace(/\s+/g, '')}`}
              className="inline-flex h-8 items-center justify-center gap-1.5 rounded-lg border border-green-100 bg-green-50 px-3 text-xs font-medium text-[#00211c] transition-colors hover:border-teal-500 dark:border-emerald-700 dark:bg-emerald-900 dark:text-white"
            >
              <Phone className="h-3.5 w-3.5 text-teal-600" />
              <span>{t('dashboard.pharmacy.call')}</span>
            </a>
          ) : (
            <span className="inline-flex h-8 items-center justify-center gap-1.5 rounded-lg border border-gray-200 bg-gray-50 px-3 text-xs font-medium text-gray-400 dark:border-gray-700 dark:bg-gray-800">
              <Phone className="h-3.5 w-3.5" />
              <span>{t('dashboard.pharmacy.call')}</span>
            </span>
          )}
          {emailStr ? (
            <a
              href={`mailto:${emailStr}`}
              className="inline-flex h-8 items-center justify-center gap-1.5 rounded-lg border border-green-100 bg-green-50 px-3 text-xs font-medium text-teal-600 transition-colors hover:border-teal-500 hover:bg-[#eef8f6] dark:border-emerald-700 dark:bg-emerald-900 dark:text-teal-400"
            >
              <Mail className="h-3.5 w-3.5 text-teal-600" />
              <span>{t('dashboard.pharmacy.email')}</span>
            </a>
          ) : (
            <span className="inline-flex h-8 items-center justify-center gap-1.5 rounded-lg border border-gray-200 bg-gray-50 px-3 text-xs font-medium text-gray-400 dark:border-gray-700 dark:bg-gray-800">
              <Mail className="h-3.5 w-3.5" />
              <span>{t('dashboard.pharmacy.email')}</span>
            </span>
          )}
        </div>
      </div>
    </DashboardCard>
  );
}