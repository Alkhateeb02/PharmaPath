'use client';

import { useState, useMemo, useEffect } from 'react';
import { RotateCcw, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { SCHEDULE_PRESETS, WORKING_HOURS_OPTIONS } from '@/data/sectorsConfig';
import { useLanguage } from '@/context/LanguageProvider';
import { toBilingualPair } from '@/lib/bilingualDict';

function formatDateInput(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getMinStartDate() {
  const d = new Date();
  d.setDate(d.getDate() + 14);
  return formatDateInput(d);
}

function getMinEndDate(startDateStr) {
  const base = startDateStr
    ? new Date(`${startDateStr}T00:00:00`)
    : new Date(`${getMinStartDate()}T00:00:00`);
  base.setMonth(base.getMonth() + 2);
  return formatDateInput(base);
}

export default function PharmacyReactivateOfferModal({ offer, onClose, onReactivate }) {
  const { t } = useTranslation('common');
  const { pick, language } = useLanguage();
  const isEn = language === 'en';

  const minStartDate = useMemo(() => getMinStartDate(), []);
  const defaultEnd = useMemo(() => getMinEndDate(minStartDate), [minStartDate]);

  const [workingHours, setWorkingHours] = useState(offer?.workingHours || 'morning');
  const [schedulePreset, setSchedulePreset] = useState(
    SCHEDULE_PRESETS.find((p) => p.shiftType === (offer?.workingHours || 'morning'))?.id ||
      SCHEDULE_PRESETS[0].id
  );
  const [customSchedule, setCustomSchedule] = useState('');
  const [dateFrom, setDateFrom] = useState(minStartDate);
  const [dateTo, setDateTo] = useState(defaultEnd);
  const [availablePositions, setAvailablePositions] = useState(
    Math.max(1, offer?.availablePositions || 2)
  );
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const minEndDate = useMemo(() => getMinEndDate(dateFrom), [dateFrom]);

  useEffect(() => {
    if (offer) {
      const shift = offer.workingHours || 'morning';
      setWorkingHours(shift);
      setSchedulePreset(
        SCHEDULE_PRESETS.find((p) => p.shiftType === shift)?.id || SCHEDULE_PRESETS[0].id
      );
      setDateFrom(minStartDate);
      setDateTo(getMinEndDate(minStartDate));
      setAvailablePositions(Math.max(1, offer.availablePositions || 2));
      setFormError('');
    }
  }, [offer, minStartDate]);

  if (!offer) return null;

  const handleShiftChange = (nextShift) => {
    setWorkingHours(nextShift);
    const currentPreset = SCHEDULE_PRESETS.find((p) => p.id === schedulePreset);
    if (schedulePreset !== 'manual' && currentPreset?.shiftType !== nextShift) {
      const compatible = SCHEDULE_PRESETS.find((p) => p.shiftType === nextShift);
      if (compatible) setSchedulePreset(compatible.id);
    }
  };

  const handleSchedulePresetChange = (presetId) => {
    setSchedulePreset(presetId);
    const preset = SCHEDULE_PRESETS.find((p) => p.id === presetId);
    if (preset?.shiftType) setWorkingHours(preset.shiftType);
    setFormError('');
  };

  const handleStartDateChange = (nextStart) => {
    setDateFrom(nextStart);
    const nextMinEnd = getMinEndDate(nextStart);
    if (dateTo < nextMinEnd) setDateTo(nextMinEnd);
    setFormError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (dateFrom < minStartDate) {
      setFormError(t('addOffer.errStartDate'));
      return;
    }
    if (dateTo < minEndDate) {
      setFormError(t('addOffer.errEndDate'));
      return;
    }

    let scheduleAr = '';
    let scheduleEn = '';
    if (schedulePreset === 'manual') {
      if (!customSchedule.trim()) {
        setFormError(t('addOffer.errSchedule'));
        return;
      }
      const pair = toBilingualPair(customSchedule, language);
      scheduleAr = pair.ar;
      scheduleEn = pair.en;
    } else {
      const preset = SCHEDULE_PRESETS.find((p) => p.id === schedulePreset) || SCHEDULE_PRESETS[0];
      scheduleAr = preset.ar;
      scheduleEn = preset.en;
    }

    setSaving(true);
    try {
      await onReactivate(offer.id, {
        status: 'active',
        startDate: dateFrom,
        endDate: dateTo,
        shiftType: workingHours,
        scheduleAndHours: scheduleAr,
        scheduleAndHoursEn: scheduleEn,
        availableSeats: parseInt(availablePositions, 10) || 1,
      });
      onClose();
    } catch (err) {
      setFormError(err.message || 'Failed to reactivate offer');
    } finally {
      setSaving(false);
    }
  };

  const inputCls =
    'w-full rounded-xl border border-[#dcefea] bg-[#f8fcfb] px-3.5 py-2 text-xs font-medium text-[#00211c] focus:border-[#00a78e] focus:bg-white focus:outline-none dark:border-[#1e403a] dark:bg-[#0d231f] dark:text-white dark:focus:border-[#00a78e]';
  const labelCls = 'mb-1 block text-xs font-semibold text-[#00211c] dark:text-white';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-lg rounded-2xl border border-[#dcefea] bg-white shadow-xl dark:border-[#1e403a] dark:bg-[#0b1e1b]">
        <div className="flex items-center justify-between border-b border-[#eef7f5] px-5 py-4 dark:border-[#16332d]">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#cdebe5] bg-[#eef8f6] text-[#00a78e] dark:border-[#1e403a] dark:bg-[#10291f]">
              <RotateCcw className="h-4 w-4" />
            </span>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-[#00211c] dark:text-white">
                {isEn ? 'Reactivate Training Offer' : 'إعادة تفعيل الإعلان التدريبي'}
              </h3>
              <p className="text-[11px] text-[#4f6f69] dark:text-[#8fb8b0] truncate max-w-xs">
                {pick(offer.title)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg p-1.5 text-[#4f6f69] hover:bg-[#eef7f5] dark:text-[#8fb8b0] dark:hover:bg-[#16332d]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-3.5">
          {formError && (
            <div className="rounded-xl border border-[#f3b8c1] bg-[#fde8eb] px-3 py-2 text-xs font-medium text-[#7a0012] dark:border-[#7a0012]/50 dark:bg-[#3d0009]/40 dark:text-[#ff6b81]">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={labelCls}>{t('addOffer.seatsLabel')}</label>
              <input
                type="number"
                min={1}
                max={50}
                required
                value={availablePositions}
                onChange={(e) => setAvailablePositions(e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>{t('addOffer.shiftLabel')}</label>
              <select
                value={workingHours}
                onChange={(e) => handleShiftChange(e.target.value)}
                className={inputCls}
              >
                {WORKING_HOURS_OPTIONS.map((w) => (
                  <option key={w.id} value={w.id}>
                    {pick(w.label)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className={labelCls}>{t('addOffer.scheduleLabel')}</label>
            <select
              value={schedulePreset}
              onChange={(e) => handleSchedulePresetChange(e.target.value)}
              className={inputCls}
            >
              {SCHEDULE_PRESETS.map((preset) => (
                <option key={preset.id} value={preset.id}>
                  {pick(preset)}
                </option>
              ))}
            </select>
          </div>

          {schedulePreset === 'manual' && (
            <div>
              <label className={labelCls}>{t('addOffer.customScheduleLabel')}</label>
              <input
                type="text"
                required
                value={customSchedule}
                onChange={(e) => setCustomSchedule(e.target.value)}
                placeholder={t('addOffer.customSchedulePlaceholder')}
                className={inputCls}
              />
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={labelCls}>{t('addOffer.startDateLabel')}</label>
              <input
                type="date"
                dir="ltr"
                required
                min={minStartDate}
                value={dateFrom}
                onChange={(e) => handleStartDateChange(e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>{t('addOffer.endDateLabel')}</label>
              <input
                type="date"
                dir="ltr"
                required
                min={minEndDate}
                value={dateTo}
                onChange={(e) => {
                  setDateTo(e.target.value);
                  setFormError('');
                }}
                className={inputCls}
              />
            </div>
          </div>

          <div className="flex items-center gap-2.5 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#00a78e] py-2.5 px-4 text-xs sm:text-sm font-bold text-white shadow-xs transition-colors hover:bg-[#008672] disabled:opacity-60"
            >
              <RotateCcw className="h-4 w-4" />
              <span>{isEn ? 'Reactivate Offer' : 'إعادة تفعيل الإعلان'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex-1 cursor-pointer rounded-xl border border-[#dcefea] bg-white py-2.5 px-4 text-xs sm:text-sm font-semibold text-[#4f6f69] transition-colors hover:bg-[#f8fcfb] dark:border-[#1e403a] dark:bg-[#0d231f] dark:text-[#8fb8b0]"
            >
              {t('addOffer.cancel')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
