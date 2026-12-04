'use client';

import { useTranslation } from 'react-i18next';
import { CalendarCheck, CalendarDays, Hourglass, Inbox } from 'lucide-react';
import { useLanguage } from '@/context/LanguageProvider';

function Stat({ icon: Icon, label, value, unit, hint, tone = 'teal' }) {
  const iconTone =
    tone === 'rose'
      ? 'border-[#f3b8c1] bg-[#fde8eb]/75 text-[#a70019] dark:border-[#7a0012]/50 dark:bg-[#3d0009]/25 dark:text-[#ff6b81]'
      : 'border-[#d5eee9] bg-[#eef8f6] text-[#00a78e] dark:border-[#1e403a] dark:bg-[#10291f] dark:text-[#5fd3bf]';

  return (
    <div className="flex items-start gap-3.5 bg-white p-4 dark:bg-[#0b1e1b] sm:p-5">
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${iconTone}`}>
        <Icon className="h-[18px] w-[18px]" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-medium text-[#4f6f69] dark:text-[#8fb8b0]">{label}</p>
        <p className="mt-1 flex items-baseline gap-1.5">
          <span className="text-2xl font-bold tabular-nums leading-none text-[#00211c] dark:text-white">{value}</span>
          {unit && <span className="text-xs font-medium text-[#4f6f69] dark:text-[#8fb8b0]">{unit}</span>}
        </p>
        {hint && <p className="mt-1 truncate text-[11px] text-[#7a958f] dark:text-[#6f978f]">{hint}</p>}
      </div>
    </div>
  );
}

// Helper function to compute countdown from dates
function computeCountdown(startAt, endAt, decidedAt) {
  const now = new Date();
  const start = startAt ? new Date(startAt) : null;
  const end = endAt ? new Date(endAt) : null;
  const accepted = decidedAt ? new Date(decidedAt) : null;

  if (!end) {
    return {
      totalDays: 0,
      completedDays: 0,
      remainingDays: 0,
      startDate: 'N/A',
      endDate: 'N/A',
      bookingConfirmedDate: 'N/A',
    };
  }

  const totalDays = Math.ceil((end.getTime() - (start ? start.getTime() : end.getTime() - now.getTime() * 24 * 60 * 60 * 1000)) / (1000 * 60 * 60 * 24));
  const remainingDays = Math.max(0, Math.ceil((end.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)));

  let completedDays = 0;
  if (start) {
    completedDays = Math.max(0, Math.min(Math.ceil((now.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)), totalDays));
  }

  return {
    totalDays,
    completedDays,
    remainingDays,
    startDate: start ? start.toISOString().split('T')[0] : 'N/A',
    endDate: end.toISOString().split('T')[0],
    bookingConfirmedDate: accepted ? accepted.toISOString().split('T')[0] : 'N/A',
  };
}

export default function DashboardStats({ placement, bookings }) {
  const { t } = useTranslation('common');
  const { pick } = useLanguage();

  // Compute countdown if not provided
  const countdown = placement && placement.countdown ? placement.countdown : computeCountdown(
    placement && placement.startAt,
    placement && placement.endAt,
    placement && placement.decidedAt
  );

  const activeWeekdays = placement && placement.activeWeekdays ? placement.activeWeekdays : [1, 2, 3, 4, 5]; // Default to Mon-Fri

  // Handle case when no placement
  if (!placement || !placement.id) {
    return (
      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-[#dcefea] bg-[#dcefea] dark:border-[#1e403a] dark:bg-[#1e403a] lg:grid-cols-4">
        <Stat
          icon={Hourglass}
          label={t('dashboard.stats.remaining')}
          value="0"
          unit={t('dashboard.stats.daysUnit')}
          hint={t('dashboard.stats.untilEnd', { date: 'N/A' })}
          tone="rose"
        />
        <Stat
          icon={CalendarCheck}
          label={t('dashboard.stats.elapsed')}
          value="0"
          unit={t('dashboard.stats.daysUnit')}
          hint={t('dashboard.stats.ofTotal', { total: 0 })}
        />
        <Stat
          icon={CalendarDays}
          label={t('dashboard.stats.weeklyDays')}
          value="5"
          unit={t('dashboard.stats.perWeek')}
          hint="No training yet"
        />
        <Stat
          icon={Inbox}
          label={t('dashboard.stats.bookings')}
          value={(bookings && bookings.length) ? bookings.length : 0}
          hint={t('dashboard.stats.bookingsBreakdown', { accepted: 0, pending: 0 })}
        />
      </div>
    );
  }

  const accepted = (bookings || []).filter((b) => b.status === 'accepted').length;
  const pending = (bookings || []).filter((b) => b.status === 'pending').length;

  return (
    <div className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-[#dcefea] bg-[#dcefea] dark:border-[#1e403a] dark:bg-[#1e403a] lg:grid-cols-4">
      <Stat
        icon={Hourglass}
        label={t('dashboard.stats.remaining')}
        value={countdown.remainingDays}
        unit={t('dashboard.stats.daysUnit')}
        hint={t('dashboard.stats.untilEnd', { date: countdown.endDate })}
        tone="rose"
      />
      <Stat
        icon={CalendarCheck}
        label={t('dashboard.stats.elapsed')}
        value={countdown.completedDays}
        unit={t('dashboard.stats.daysUnit')}
        hint={t('dashboard.stats.ofTotal', { total: countdown.totalDays })}
      />
      <Stat
        icon={CalendarDays}
        label={t('dashboard.stats.weeklyDays')}
        value={activeWeekdays.length}
        unit={t('dashboard.stats.perWeek')}
        hint={pick(placement.trainingDays)}
      />
      <Stat
        icon={Inbox}
        label={t('dashboard.stats.bookings')}
        value={(bookings || []).length}
        hint={t('dashboard.stats.bookingsBreakdown', { accepted, pending })}
      />
    </div>
  );
}