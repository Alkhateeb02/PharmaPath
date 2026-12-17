'use client';

import { useState, useMemo, useEffect } from 'react';
import { PencilLine, PlusCircle, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  CITIES,
  PROFESSIONAL_INTERESTS,
  SCHEDULE_PRESETS,
  SECTORS,
  WORKING_HOURS_OPTIONS,
} from '@/data/sectorsConfig';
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
  const base = startDateStr ? new Date(`${startDateStr}T00:00:00`) : new Date(`${getMinStartDate()}T00:00:00`);
  base.setMonth(base.getMonth() + 2);
  return formatDateInput(base);
}

function buildInitialForm(profile, initialOffer, language) {
  const defaultStart = getMinStartDate();
  const defaultEnd = getMinEndDate(defaultStart);
  const defaultPreset = SCHEDULE_PRESETS[0];

  if (initialOffer) {
    const pickLang = (val) =>
      typeof val === 'object' && val !== null
        ? val[language] || val.ar || val.en || ''
        : val || '';
    const schedText = pickLang(initialOffer.schedule);
    const matchedPreset = SCHEDULE_PRESETS.find(
      (p) => p.id !== 'manual' && (p.ar === schedText || p.en === schedText)
    );
    const reqList = Array.isArray(initialOffer.requirements?.[language])
      ? initialOffer.requirements[language]
      : Array.isArray(initialOffer.requirements?.ar)
        ? initialOffer.requirements.ar
        : [];

    return {
      title: pickLang(initialOffer.title),
      sector: initialOffer.sector || 'community',
      city: initialOffer.city || 'amman',
      location: pickLang(initialOffer.locationDetail),
      availablePositions: initialOffer.availablePositions ?? 1,
      workingHours: initialOffer.workingHours || matchedPreset?.shiftType || 'morning',
      interest: initialOffer.interest || 'counseling',
      schedulePreset: matchedPreset ? matchedPreset.id : 'manual',
      customSchedule: matchedPreset ? '' : schedText,
      dateFrom: initialOffer.availableDates?.from || defaultStart,
      dateTo: initialOffer.availableDates?.to || defaultEnd,
      summary: pickLang(initialOffer.summary),
      requirements: reqList.join('\n'),
    };
  }

  return {
    title: '',
    sector: profile.sector || 'community',
    city: profile.city || 'amman',
    location: '',
    availablePositions: 2,
    workingHours: defaultPreset.shiftType,
    interest: 'counseling',
    schedulePreset: defaultPreset.id,
    customSchedule: '',
    dateFrom: defaultStart,
    dateTo: defaultEnd,
    summary: '',
    requirements: '',
  };
}

export default function PharmacyAddOfferSection({
  isOpen,
  onClose,
  profile,
  onAddOffer,
  initialOffer = null,
}) {
  const { t } = useTranslation('common');
  const { pick, language } = useLanguage();
  const isEdit = Boolean(initialOffer);
  const [form, setForm] = useState(() => buildInitialForm(profile, initialOffer, language));
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setForm(buildInitialForm(profile, initialOffer, language));
      setFormError('');
    }
  }, [isOpen, initialOffer, profile, language]);

  const minStartDate = useMemo(() => getMinStartDate(), []);
  const minEndDate = useMemo(() => getMinEndDate(form.dateFrom), [form.dateFrom]);

  if (!isOpen) return null;

  const handleShiftChange = (nextShift) => {
    const currentPreset = SCHEDULE_PRESETS.find((p) => p.id === form.schedulePreset);
    let nextPresetId = form.schedulePreset;

    if (form.schedulePreset !== 'manual' && currentPreset?.shiftType !== nextShift) {
      const compatible = SCHEDULE_PRESETS.find((p) => p.shiftType === nextShift);
      if (compatible) nextPresetId = compatible.id;
    }

    setForm({
      ...form,
      workingHours: nextShift,
      schedulePreset: nextPresetId,
    });
  };

  const handleSchedulePresetChange = (presetId) => {
    const preset = SCHEDULE_PRESETS.find((p) => p.id === presetId);
    setForm({
      ...form,
      schedulePreset: presetId,
      workingHours: preset?.shiftType ? preset.shiftType : form.workingHours,
    });
    setFormError('');
  };

  const handleStartDateChange = (nextStart) => {
    const nextMinEnd = getMinEndDate(nextStart);
    setForm({
      ...form,
      dateFrom: nextStart,
      dateTo: form.dateTo < nextMinEnd ? nextMinEnd : form.dateTo,
    });
    setFormError('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setFormError('');

    if (!form.title.trim() || !form.summary.trim() || !form.location.trim()) return;

    if (!isEdit && form.dateFrom < minStartDate) {
      setFormError(t('addOffer.errStartDate'));
      return;
    }

    if (form.dateTo < minEndDate) {
      setFormError(t('addOffer.errEndDate'));
      return;
    }

    let scheduleAr = '';
    let scheduleEn = '';
    if (form.schedulePreset === 'manual') {
      if (!form.customSchedule.trim()) {
        setFormError(t('addOffer.errSchedule'));
        return;
      }
      const pair = toBilingualPair(form.customSchedule, language);
      scheduleAr = pair.ar;
      scheduleEn = pair.en;
    } else {
      const preset = SCHEDULE_PRESETS.find((p) => p.id === form.schedulePreset) || SCHEDULE_PRESETS[0];
      scheduleAr = preset.ar;
      scheduleEn = preset.en;
    }

    const titlePair = toBilingualPair(form.title, language);
    const locationPair = toBilingualPair(form.location, language);
    const summaryPair = toBilingualPair(form.summary, language);
    const reqLines = form.requirements
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);
    const reqAr = reqLines.map((line) => toBilingualPair(line, language).ar).join('\n');
    const reqEn = reqLines.map((line) => toBilingualPair(line, language).en).join('\n');

    onAddOffer({
      titleAr: titlePair.ar,
      titleEn: titlePair.en,
      sector: form.sector,
      city: form.city,
      locationAr: locationPair.ar,
      locationEn: locationPair.en,
      availablePositions: form.availablePositions,
      workingHours: form.workingHours,
      interest: form.interest,
      scheduleAr,
      scheduleEn,
      dateFrom: form.dateFrom,
      dateTo: form.dateTo,
      summaryAr: summaryPair.ar,
      summaryEn: summaryPair.en,
      requirementsAr: reqAr,
      requirementsEn: reqEn,
      language,
      organizationAr: profile.pharmacyName,
      organizationEn: profile.pharmacyNameEn || profile.pharmacyName,
      coordinatorName: profile.coordinatorName,
      contactEmail: profile.email,
      contactPhone: profile.phone,
    });

    setForm(buildInitialForm(profile, null, language));
    onClose();
  };

  const inputCls =
    'w-full rounded-xl border border-[#dcefea] bg-[#f8fcfb] px-3.5 py-2 text-xs font-medium text-[#00211c] placeholder:text-[#7a958f] focus:border-[#00a78e] focus:bg-white focus:outline-none dark:border-[#1e403a] dark:bg-[#0d231f] dark:text-white dark:focus:border-[#00a78e]';
  const labelCls = 'mb-1 block text-xs font-semibold text-[#00211c] dark:text-white';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-xl max-h-[90vh] flex flex-col rounded-2xl border border-[#dcefea] bg-white shadow-xl dark:border-[#1e403a] dark:bg-[#0b1e1b]">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-[#eef7f5] px-5 py-4 dark:border-[#16332d] shrink-0">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#f3b8c1] bg-[#fde8eb]/75 text-[#a70019] dark:border-[#7a0012]/50 dark:bg-[#3d0009]/30 dark:text-[#ff6b81]">
              {isEdit ? <PencilLine className="h-4 w-4" /> : <PlusCircle className="h-4 w-4" />}
            </span>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-[#00211c] dark:text-white">
                {isEdit
                  ? language === 'en'
                    ? 'Edit Training Offer'
                    : 'تعديل الإعلان التدريبي'
                  : t('addOffer.modalTitle')}
              </h3>
              <p className="text-[11px] text-[#4f6f69] dark:text-[#8fb8b0]">
                {t('addOffer.modalSubtitle')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('addOffer.close')}
            className="cursor-pointer rounded-lg p-1.5 text-[#4f6f69] hover:bg-[#eef7f5] dark:text-[#8fb8b0] dark:hover:bg-[#16332d]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form onSubmit={handleSubmit} className="overflow-y-auto p-5 space-y-3.5">
          {formError && (
            <div className="rounded-xl border border-[#f3b8c1] bg-[#fde8eb] px-3 py-2 text-xs font-medium text-[#7a0012] dark:border-[#7a0012]/50 dark:bg-[#3d0009]/40 dark:text-[#ff6b81]">
              {formError}
            </div>
          )}

          <div>
            <label className={labelCls}>{t('addOffer.titleLabel')}</label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder={t('addOffer.titlePlaceholder')}
              className={inputCls}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={labelCls}>{t('addOffer.sectorLabel')}</label>
              <select
                value={form.sector}
                onChange={(e) => setForm({ ...form, sector: e.target.value })}
                className={inputCls}
              >
                {SECTORS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {pick(s.label)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={labelCls}>{t('addOffer.cityLabel')}</label>
              <select
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                className={inputCls}
              >
                {CITIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {pick(c.label)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className={labelCls}>{t('addOffer.locationLabel')}</label>
            <input
              type="text"
              required
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              placeholder={t('addOffer.locationPlaceholder')}
              className={inputCls}
            />
          </div>

          <div>
            <label className={labelCls}>{t('addOffer.seatsLabel')}</label>
            <input
              type="number"
              min={1}
              max={50}
              required
              value={form.availablePositions}
              onChange={(e) => setForm({ ...form, availablePositions: e.target.value })}
              className={inputCls}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={labelCls}>{t('addOffer.shiftLabel')}</label>
              <select
                value={form.workingHours}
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

            <div>
              <label className={labelCls}>{t('addOffer.focusLabel')}</label>
              <select
                value={form.interest}
                onChange={(e) => setForm({ ...form, interest: e.target.value })}
                className={inputCls}
              >
                {PROFESSIONAL_INTERESTS.map((i) => (
                  <option key={i.id} value={i.id}>
                    {pick(i)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className={labelCls}>{t('addOffer.scheduleLabel')}</label>
            <select
              value={form.schedulePreset}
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

          {form.schedulePreset === 'manual' && (
            <div>
              <label className={labelCls}>{t('addOffer.customScheduleLabel')}</label>
              <input
                type="text"
                required
                value={form.customSchedule}
                onChange={(e) => setForm({ ...form, customSchedule: e.target.value })}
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
                min={isEdit ? undefined : minStartDate}
                value={form.dateFrom}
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
                value={form.dateTo}
                onChange={(e) => {
                  setForm({ ...form, dateTo: e.target.value });
                  setFormError('');
                }}
                className={inputCls}
              />
            </div>
          </div>

          <div>
            <label className={labelCls}>{t('addOffer.summaryLabel')}</label>
            <textarea
              rows={2}
              required
              value={form.summary}
              onChange={(e) => setForm({ ...form, summary: e.target.value })}
              placeholder={t('addOffer.summaryPlaceholder')}
              className={inputCls}
            />
          </div>

          <div>
            <label className={labelCls}>{t('addOffer.requirementsLabel')}</label>
            <textarea
              rows={2}
              value={form.requirements}
              onChange={(e) => setForm({ ...form, requirements: e.target.value })}
              placeholder={t('addOffer.requirementsPlaceholder')}
              className={inputCls}
            />
          </div>

          <div className="flex items-center gap-2.5 pt-2">
            <button
              type="submit"
              className="inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#a70019] py-2.5 px-4 text-xs sm:text-sm font-bold text-white shadow-xs transition-colors hover:bg-[#8a0015]"
            >
              {isEdit ? <PencilLine className="h-4 w-4" /> : <PlusCircle className="h-4 w-4" />}
              <span>
                {isEdit
                  ? language === 'en'
                    ? 'Save Changes'
                    : 'حفظ التغييرات'
                  : t('addOffer.submit')}
              </span>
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
