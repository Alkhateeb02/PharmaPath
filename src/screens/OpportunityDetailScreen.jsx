'use client';

import { use, useState, useEffect } from 'react';
import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import {
  MapPin,
  Clock,
  CalendarDays,
  Users,
  CheckCircle2,
  Mail,
  Phone,
  ArrowLeft,
  ArrowRight,
  CalendarCheck,
  Sparkles,
  X,
  LayoutDashboard,
  ShieldCheck,
} from 'lucide-react';
import { opportunitiesSample } from '@/data/opportunitiesSample';
import { getCityById, WORKING_HOURS_OPTIONS, PROFESSIONAL_INTERESTS } from '@/data/sectorsConfig';
import SectorTag from '@/components/ui/SectorTag';
import Button from '@/components/ui/Button';
import { useLanguage } from '@/context/LanguageProvider';

function transformOpportunity(apiOpp) {
  if (!apiOpp) return null;

  return {
    id: apiOpp.id,
    sector: apiOpp.sector || 'community',
    city: apiOpp.city || 'amman',
    availablePositions: apiOpp.available_seats !== undefined ? apiOpp.available_seats : 1,
    totalPositions: apiOpp.total_seats || apiOpp.available_seats || 1,
    workingHours: apiOpp.shift_type || 'morning',
    availableDates: {
      from: apiOpp.start_date || '',
      to: apiOpp.end_date || '',
    },
    interest: apiOpp.focus_area || 'counseling',
    title: {
      ar: apiOpp.title_ar || '',
      en: apiOpp.title_en || '',
    },
    organization: {
      ar: apiOpp.pharmacy_name ? `${apiOpp.pharmacy_name}` : '',
      en: apiOpp.title_en || apiOpp.title_ar || '',
    },
    locationDetail: {
      ar: apiOpp.detailed_location_ar || '',
      en: apiOpp.detailed_location_en || '',
    },
    schedule: {
      ar: apiOpp.schedule_and_hours_ar || '',
      en: apiOpp.schedule_and_hours_en || '',
    },
    requirements: {
      ar: Array.isArray(apiOpp.requirements_ar) ? apiOpp.requirements_ar : [],
      en: Array.isArray(apiOpp.requirements_en) ? apiOpp.requirements_en : [],
    },
    summary: {
      ar: apiOpp.program_summary_ar || '',
      en: apiOpp.program_summary_en || '',
    },
    contact: {
      coordinator: {
        ar: apiOpp.coordinator_name || 'Training Coordinator',
        en: apiOpp.coordinator_name || 'Training Coordinator',
      },
      email: apiOpp.contact_email || '',
      phone: apiOpp.contact_phone || '',
    },
    status: apiOpp.status || 'active',
  };
}

async function fetchOpportunity(id) {
  try {
    const response = await fetch(`/api/opportunities/${id}`, {
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
    });
    const data = await response.json();
    if (data.success && data.opportunity) {
      return transformOpportunity(data.opportunity);
    }
    // Fall back to sample data on error
    return opportunitiesSample.find(item => item.id === id) || null;
  } catch (err) {
    console.error('Failed to fetch opportunity:', err);
    return opportunitiesSample.find(item => item.id === id) || null;
  }
}

async function checkAuth() {
  try {
    const response = await fetch('/api/auth/me', {
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
    });
    const data = await response.json();
    return !!data.user;
  } catch {
    return false;
  }
}

async function fetchBookings() {
  try {
    const response = await fetch('/api/bookings', {
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
    });
    const data = await response.json();
    return data.bookings || [];
  } catch {
    return [];
  }
}

export default function OpportunityDetailScreen({ params }) {
  const resolvedParams = use(params);
  const { t } = useTranslation('common');
  const { pick, isRTL, language } = useLanguage();
  const BackArrow = isRTL ? ArrowRight : ArrowLeft;
  const ForwardArrow = isRTL ? ArrowLeft : ArrowRight;

  const [opp, setOpp] = useState(null);
  const [isRegistered, setIsRegistered] = useState(false);
  const [isBooked, setIsBooked] = useState(false);
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [university, setUniversity] = useState('University of Jordan');
  const [academicYear, setAcademicYear] = useState('4th Year');
  const [phone, setPhone] = useState('0791234567');
  const [studentNote, setStudentNote] = useState('');
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingError, setBookingError] = useState('');

  useEffect(() => {
    let isMounted = true;

    async function loadData() {
      const [oppData, auth, bookings] = await Promise.all([
        fetchOpportunity(resolvedParams?.id),
        checkAuth(),
        fetchBookings(),
      ]);

      if (isMounted) {
        setOpp(oppData);
        setIsRegistered(auth);
        if (oppData && auth) {
          setIsBooked(bookings.some(b => b.opportunityId === oppData.id));
        }
      }
    }

    loadData();

    return () => {
      isMounted = false;
    };
  }, [resolvedParams?.id]);

  const handleOpenBookingModal = () => {
    setBookingError('');
    setShowApplyModal(true);
  };

  const handleSubmitBooking = async (e) => {
    e.preventDefault();
    setBookingError('');

    if (!university.trim() || !academicYear.trim() || !phone.trim() || !studentNote.trim()) {
      setBookingError('Please fill in all application fields.');
      return;
    }

    setBookingLoading(true);

    try {
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          opportunityId: opp.id,
          studentUniversity: university,
          studentAcademicYear: academicYear,
          studentPhone: phone,
          studentNote: studentNote,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to submit application');
      }

      setIsBooked(true);
      setShowApplyModal(false);
      setShowSuccessModal(true);
    } catch (err) {
      setBookingError(err.message || 'Could not submit application. Please check your login status.');
    } finally {
      setBookingLoading(false);
    }
  };

  if (!opp) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-24 text-center">
        <h1 className="font-display text-3xl font-bold text-[#00211c] dark:text-white mb-6">404</h1>
        <Button href="/opportunities" variant="primary">{t('opportunityDetail.backToAll')}</Button>
      </div>
    );
  }

  const city = getCityById(opp.city);
  const wh = WORKING_HOURS_OPTIONS.find((w) => w.id === opp.workingHours);
  const interest = PROFESSIONAL_INTERESTS.find((i) => i.id === opp.interest);
  const requirements = pick(opp.requirements) || [];
  const related = opportunitiesSample.filter((item) => item.sector === opp.sector && item.id !== opp.id).slice(0, 2);

  return (
    <div className="min-h-screen bg-[#f4faf8] dark:bg-[#051411] pb-20 transition-colors">
      {/* Header Banner */}
      <section className="relative overflow-hidden bg-white dark:bg-[#0b1e1b] border-b border-[#dcefea] dark:border-[#1e403a] py-10 sm:py-12">
        <div className="pointer-events-none absolute -top-24 -end-20 w-72 h-72 rounded-full bg-[#00a78e]/8 blur-3xl dark:bg-[#00a78e]/12" />
        <div className="pointer-events-none absolute -bottom-24 -start-16 w-64 h-64 rounded-full bg-[#a70019]/6 blur-3xl dark:bg-[#a70019]/10" />

        <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <Link
            href="/opportunities"
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#4f6f69] dark:text-[#8fb8b0] hover:text-[#00a78e] dark:hover:text-[#5fd3bf] mb-5 transition-colors"
          >
            <BackArrow className="w-4 h-4" />
            <span>{t('opportunityDetail.backToAll')}</span>
          </Link>

          <div className="flex flex-wrap items-center gap-2 mb-3">
            <SectorTag sectorId={opp.sector} />
            {city && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-[#f3b8c1] bg-[#fde8eb]/75 text-[#7a0012] dark:border-[#7a0012]/50 dark:bg-[#3d0009]/30 dark:text-[#ff6b81] text-xs font-semibold">
                <MapPin className="w-3 h-3" />
                <span>{pick(city.label)}</span>
              </span>
            )}
          </div>

          <h1 className="font-display font-bold text-2xl sm:text-3xl leading-snug mb-1.5 text-[#00211c] dark:text-white">
            {pick(opp.title)}
          </h1>
          <p className="text-sm text-[#007a68] dark:text-[#5fd3bf] font-semibold">
            {pick(opp.organization)}
          </p>
        </div>
      </section>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mt-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Main Content Column */}
        <div className="lg:col-span-7 space-y-5">
          {/* Overview Card */}
          <div className="rounded-2xl bg-white dark:bg-[#0b1e1b] border border-[#dcefea] dark:border-[#1e403a] p-6 shadow-xs">
            <h2 className="font-display text-base sm:text-lg font-bold text-[#00211c] dark:text-white mb-2.5">
              {t('opportunityDetail.overview')}
            </h2>
            {opp.summary?.ar ? (
              <p className="text-sm text-[#4f6f69] dark:text-[#99dcd2]/90 leading-relaxed">
                {pick(opp.summary)}
              </p>
            ) : (
              <p className="text-sm text-[#4f6f69] dark:text-[#99dcd2]/60 italic">
                {language === 'ar' ? 'معلومات غير متوفرة' : 'Information not available'}
              </p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 mt-5 pt-5 border-t border-[#eef7f5] dark:border-[#16332d]">
              <div className="rounded-xl bg-[#f8fcfb] dark:bg-[#0d231f] p-3.5 border border-[#eef7f5] dark:border-[#16332d]">
                <span className="flex items-center gap-1.5 text-xs font-semibold text-[#4f6f69] dark:text-[#8fb8b0] mb-1">
                  <span className="flex h-6 w-6 items-center justify-center rounded-lg border border-[#d5eee9] bg-[#eef8f6] text-[#00a78e] dark:border-[#1e403a] dark:bg-[#10291f] dark:text-[#5fd3bf]">
                    <MapPin className="w-3.5 h-3.5" />
                  </span>
                  {t('opportunityDetail.locationLabel')}
                </span>
                <p className="text-xs sm:text-sm font-semibold text-[#00211c] dark:text-white mt-1.5">
                  {pick(opp.locationDetail) || (language === 'ar' ? 'موقع غير محدد' : 'Location not specified')}
                </p>
              </div>

              <div className="rounded-xl bg-[#f8fcfb] dark:bg-[#0d231f] p-3.5 border border-[#eef7f5] dark:border-[#16332d]">
                <span className="flex items-center gap-1.5 text-xs font-semibold text-[#4f6f69] dark:text-[#8fb8b0] mb-1">
                  <span className="flex h-6 w-6 items-center justify-center rounded-lg border border-[#f3b8c1] bg-[#fde8eb]/75 text-[#a70019] dark:border-[#7a0012]/50 dark:bg-[#3d0009]/25 dark:text-[#ff6b81]">
                    <Users className="w-3.5 h-3.5" />
                  </span>
                  {t('opportunityDetail.positionsLabel')}
                </span>
                <p className="text-xs sm:text-sm font-semibold text-[#00211c] dark:text-white mt-1.5">
                  {opp.availablePositions} {t('latestOpportunities.positions')}
                </p>
              </div>

              <div className="rounded-xl bg-[#f8fcfb] dark:bg-[#0d231f] p-3.5 border border-[#eef7f5] dark:border-[#16332d]">
                <span className="flex items-center gap-1.5 text-xs font-semibold text-[#4f6f69] dark:text-[#8fb8b0] mb-1">
                  <span className="flex h-6 w-6 items-center justify-center rounded-lg border border-[#d5eee9] bg-[#eef8f6] text-[#00a78e] dark:border-[#1e403a] dark:bg-[#10291f] dark:text-[#5fd3bf]">
                    <Clock className="w-3.5 h-3.5" />
                  </span>
                  {t('opportunityDetail.scheduleLabel')}
                </span>
                <p className="text-xs sm:text-sm font-semibold text-[#00211c] dark:text-white mt-1.5">
                  {pick(opp.schedule) || (language === 'ar' ? 'مواعيد غير متوفرة' : 'Schedule not specified')}
                </p>
                {wh && (
                  <p className="text-xs text-[#4f6f69] dark:text-[#8fb8b0] mt-0.5">
                    {pick(wh.label)}
                  </p>
                )}
              </div>

              <div className="rounded-xl bg-[#f8fcfb] dark:bg-[#0d231f] p-3.5 border border-[#eef7f5] dark:border-[#16332d]">
                <span className="flex items-center gap-1.5 text-xs font-semibold text-[#4f6f69] dark:text-[#8fb8b0] mb-1">
                  <span className="flex h-6 w-6 items-center justify-center rounded-lg border border-[#d5eee9] bg-[#eef8f6] text-[#00a78e] dark:border-[#1e403a] dark:bg-[#10291f] dark:text-[#5fd3bf]">
                    <CalendarDays className="w-3.5 h-3.5" />
                  </span>
                  {t('opportunityDetail.datesLabel')}
                </span>
                <p className="text-xs sm:text-sm font-semibold text-[#00211c] dark:text-white mt-1.5" dir="ltr">
                  {opp.availableDates.from || '---'} → {opp.availableDates.to || '---'}
                </p>
                {interest && (
                  <p className="text-xs text-[#4f6f69] dark:text-[#8fb8b0] mt-0.5">
                    {t('opportunityDetail.interestLabel')}: {pick(interest)}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Requirements Card */}
          {requirements.length > 0 && (
            <div className="rounded-2xl bg-white dark:bg-[#0b1e1b] border border-[#dcefea] dark:border-[#1e403a] p-6 shadow-xs">
              <h2 className="font-display text-base sm:text-lg font-bold text-[#00211c] dark:text-white mb-3.5">
                {t('opportunityDetail.requirementsLabel')}
              </h2>
              <ul className="space-y-2.5">
                {requirements.map((req, index) => (
                  <li key={index} className="flex items-start gap-2.5 text-sm text-[#004339] dark:text-[#e8f7f4]">
                    <CheckCircle2 className="w-4 h-4 text-[#00a78e] shrink-0 mt-0.5" />
                    <span>{req}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Unified Booking & Contact Sidebar Card */}
        <aside className="lg:col-span-5">
          <div className="rounded-2xl bg-white dark:bg-[#0b1e1b] border border-[#dcefea] dark:border-[#1e403a] shadow-xs">
            <div className="p-6">
              {/* Status Badges */}
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-[#f3b8c1] bg-[#fde8eb]/75 text-[#7a0012] dark:border-[#7a0012]/50 dark:bg-[#3d0009]/30 dark:text-[#ff6b81] text-xs font-semibold">
                  <Sparkles className="w-3.5 h-3.5 text-[#a70019] dark:text-[#ff6b81]" />
                  <span>{language === 'en' ? 'Verified Placement' : 'شواغر معتمدة'}</span>
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-[#cdebe5] bg-[#eef8f6] text-[#006455] dark:border-[#1e403a] dark:bg-[#10291f] dark:text-[#99dcd2] text-xs font-semibold">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#00a78e]" />
                  <span>{opp.availablePositions} {t('latestOpportunities.positions')}</span>
                </span>
              </div>

              <h2 className="font-display text-lg font-bold text-[#00211c] dark:text-white mb-1.5">
                {t('opportunityDetail.bookAndContactTitle')}
              </h2>
              <p className="text-xs sm:text-sm text-[#4f6f69] dark:text-[#8fb8b0] leading-relaxed mb-4">
                {t('opportunityDetail.contactBoxNote')}
              </p>

              {/* Coordinator Info Box */}
              <div className="rounded-xl bg-[#f8fcfb] dark:bg-[#0d231f] border border-[#eef7f5] dark:border-[#16332d] p-4 mb-5 space-y-2">
                <span className="text-[11px] font-semibold text-[#007a68] dark:text-[#5fd3bf] block">
                  {t('opportunityDetail.coordinatorLabel')}
                </span>
                <p className="font-display text-sm sm:text-base font-bold text-[#00211c] dark:text-white">
                  {pick(opp.contact.coordinator) || (language === 'ar' ? 'مشرف التدريب' : 'Training Supervisor')}
                </p>
                <div className="pt-1 space-y-1.5 border-t border-[#eef7f5] dark:border-[#16332d]">
                  <p className="flex items-center gap-2 text-xs font-mono text-[#4f6f69] dark:text-[#99dcd2]" dir="ltr">
                    <Mail className="w-3.5 h-3.5 text-[#00a78e] shrink-0" />
                    <span className="truncate">{pick(opp.contact.email) || 'غير متوفر'}</span>
                  </p>
                  <p className="flex items-center gap-2 text-xs font-mono text-[#4f6f69] dark:text-[#99dcd2]" dir="ltr">
                    <Phone className="w-3.5 h-3.5 text-[#00a78e] shrink-0" />
                    <span>{pick(opp.contact.phone) || (language === 'ar' ? 'غير متوفر' : 'Not available')}</span>
                  </p>
                </div>
              </div>

              {/* Unified Actions: Booking + Call */}
              <div className="flex flex-col gap-2.5">
                {isBooked ? (
                  <div className="space-y-2.5">
                    <div className="rounded-xl border border-[#cdebe5] bg-[#eef8f6] dark:border-[#1e403a] dark:bg-[#10291f] p-3 text-xs font-semibold text-[#006455] dark:text-[#5fd3bf] flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#00a78e] shrink-0" />
                      <span>{t('opportunityDetail.alreadyBooked')}</span>
                    </div>
                    {isRegistered && (
                      <Link
                        href="/dashboard"
                        className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#00a78e] hover:bg-[#008672] text-white py-3 px-4 text-xs sm:text-sm font-bold transition-all shadow-xs text-center"
                      >
                        <LayoutDashboard className="w-4 h-4" />
                        <span>{t('opportunityDetail.viewInDashboard')}</span>
                      </Link>
                    )}
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={handleOpenBookingModal}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#00a78e] hover:bg-[#008672] text-white py-3 px-4 text-xs sm:text-sm font-bold transition-all shadow-xs cursor-pointer active:scale-[0.99]"
                  >
                    <CalendarCheck className="w-4 h-4" />
                    <span>{t('opportunityDetail.bookTraining')}</span>
                  </button>
                )}

                {pick(opp.contact.phone) && (
                  <a
                    href={`tel:${pick(opp.contact.phone).replace(/\s+/g, '')}`}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#f8fcfb] dark:bg-[#0d231f] hover:bg-[#eef8f6] dark:hover:bg-[#132b26] text-[#004339] dark:text-[#ccede8] border border-[#dcefea] dark:border-[#1e403a] hover:border-[#00a78e] px-4 py-2.5 text-xs sm:text-sm font-semibold transition-colors"
                  >
                    <Phone className="w-4 h-4 text-[#00a78e]" />
                    <span>{t('opportunityDetail.callAction')}</span>
                  </a>
                )}
              </div>
            </div>
          </div>
        </aside>
      </div>

      {/* Related Opportunities */}
      {related.length > 0 && (
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mt-10">
          <h2 className="font-display text-lg font-bold text-[#00211c] dark:text-white mb-4">
            {t('opportunityDetail.relatedTitle')}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {related.map((item) => (
              <Link
                key={item.id}
                href={`/opportunities/${item.id}`}
                className="rounded-2xl bg-white dark:bg-[#0b1e1b] border border-[#dcefea] dark:border-[#1e403a] p-4 hover:border-[#00a78e] dark:hover:border-[#00a78e] shadow-xs transition-all flex items-center justify-between gap-4"
              >
                <div>
                  <SectorTag sectorId={item.sector} short />
                  <h3 className="font-display text-sm font-bold text-[#00211c] dark:text-white mt-2">
                    {pick(item.title)}
                  </h3>
                  <p className="text-xs text-[#4f6f69] dark:text-[#8fb8b0] mt-0.5">
                    {pick(item.organization)}
                  </p>
                </div>
                <ForwardArrow className="w-4 h-4 text-[#00a78e] shrink-0" />
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Application Form Modal */}
      {showApplyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs transition-opacity animate-fade-in">
          <div className="relative w-full max-w-lg rounded-3xl bg-white dark:bg-[#0b1e1b] border border-[#dcefea] dark:border-[#1e403a] p-6 sm:p-8 shadow-xl">
            <button
              type="button"
              onClick={() => setShowApplyModal(false)}
              className="absolute top-5 end-5 p-2 rounded-xl text-[#4f6f69] dark:text-[#8fb8b0] hover:bg-[#eef8f6] dark:hover:bg-[#0d231f] transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 rounded-2xl bg-[#eef8f6] dark:bg-[#10291f] border border-[#cdebe5] dark:border-[#1e403a] text-[#00a78e] flex items-center justify-center shrink-0">
                <CalendarCheck className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-display text-lg sm:text-xl font-bold text-[#00211c] dark:text-white">
                  {t('opportunityDetail.applicationTitle')}
                </h3>
                <p className="text-xs text-[#007a68] dark:text-[#5fd3bf] font-medium">
                  {pick(opp.title)} — {pick(opp.organization)}
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmitBooking} className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block">
                  <span className="block text-xs font-semibold text-[#004339] dark:text-[#ccede8] mb-1">
                    {language === 'ar' ? 'الجامعة / University *' : 'University *'}
                  </span>
                  <input
                    type="text"
                    required
                    value={university}
                    onChange={(e) => setUniversity(e.target.value)}
                    className="w-full rounded-xl border border-[#99dcd2] dark:border-[#1e403a] bg-[#ccede8]/20 dark:bg-[#061a16] px-3.5 py-2 text-xs sm:text-sm text-[#00211c] dark:text-white focus:outline-none focus:border-[#00a78e]"
                  />
                </label>

                <label className="block">
                  <span className="block text-xs font-semibold text-[#004339] dark:text-[#ccede8] mb-1">
                    {language === 'ar' ? 'السنة الدراسية / Academic Year *' : 'Academic Year *'}
                  </span>
                  <input
                    type="text"
                    required
                    value={academicYear}
                    onChange={(e) => setAcademicYear(e.target.value)}
                    className="w-full rounded-xl border border-[#99dcd2] dark:border-[#1e403a] bg-[#ccede8]/20 dark:bg-[#061a16] px-3.5 py-2 text-xs sm:text-sm text-[#00211c] dark:text-white focus:outline-none focus:border-[#00a78e]"
                  />
                </label>
              </div>

              <label className="block">
                <span className="block text-xs font-semibold text-[#004339] dark:text-[#ccede8] mb-1">
                  {language === 'ar' ? 'رقم الهاتف للتواصل / Contact Phone *' : 'Contact Phone *'}
                </span>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full rounded-xl border border-[#99dcd2] dark:border-[#1e403a] bg-[#ccede8]/20 dark:bg-[#061a16] px-3.5 py-2 text-xs sm:text-sm text-[#00211c] dark:text-white focus:outline-none focus:border-[#00a78e]"
                />
              </label>

              <label className="block">
                <span className="block text-xs font-semibold text-[#004339] dark:text-[#ccede8] mb-1">
                  {language === 'ar' ? 'رسالة / هدف التدريب *' : 'Note / Training Purpose *'}
                </span>
                <textarea
                  required
                  rows={3}
                  value={studentNote}
                  placeholder={language === 'ar'
                    ? 'مثال: طالب صيدلة سنة رابعة، أود التدريب في صيدلتكم ومرفق كتاب التدريب من الكلية...'
                    : 'Example: 4th year pharmacy student seeking training at your pharmacy with faculty training letter attached...'}
                  onChange={(e) => setStudentNote(e.target.value)}
                  className="w-full rounded-xl border border-[#99dcd2] dark:border-[#1e403a] bg-[#ccede8]/20 dark:bg-[#061a16] px-3.5 py-2 text-xs sm:text-sm text-[#00211c] dark:text-white focus:outline-none focus:border-[#00a78e]"
                />
              </label>

              {bookingError && (
                <div className="rounded-xl bg-[#fde8eb] dark:bg-[#3d0009]/50 border border-[#f3b8c1] dark:border-[#7a0012] p-2.5 text-xs font-semibold text-[#a70019] dark:text-[#ff6b81]">
                  {bookingError}
                </div>
              )}

              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowApplyModal(false)}
                  className="px-4 py-2.5 rounded-xl border border-[#dcefea] dark:border-[#1e403a] text-xs font-bold text-[#004339] dark:text-[#ccede8] hover:bg-[#eef8f6] dark:hover:bg-[#132b26] cursor-pointer"
                >
                  {language === 'ar' ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  disabled={bookingLoading}
                  className="px-5 py-2.5 rounded-xl bg-[#00a78e] hover:bg-[#008672] text-white text-xs font-bold transition-all shadow-xs disabled:opacity-70 cursor-pointer flex items-center gap-2"
                >
                  {bookingLoading ? (
                    <>
                      <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>{language === 'ar' ? 'جاري الإرسال...' : 'Submitting...'}</span>
                    </>
                  ) : (
                    <span>{t('opportunityDetail.submitApplication')}</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Booking Confirmation Modal */}
      {showSuccessModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs transition-opacity animate-fade-in">
          <div className="relative w-full max-w-lg rounded-3xl bg-white dark:bg-[#0b1e1b] border border-[#dcefea] dark:border-[#1e403a] p-6 sm:p-8 shadow-xl">
            <button
              type="button"
              onClick={() => setShowSuccessModal(false)}
              className="absolute top-5 end-5 p-2 rounded-xl text-[#4f6f69] dark:text-[#8fb8b0] hover:bg-[#eef8f6] dark:hover:bg-[#0d231f] transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 rounded-2xl bg-[#eef8f6] dark:bg-[#10291f] border border-[#cdebe5] dark:border-[#1e403a] text-[#00a78e] flex items-center justify-center shrink-0">
                <CalendarCheck className="w-6 h-6" />
              </div>
              <div>
                <span className="text-[11px] font-bold text-[#a70019] dark:text-[#ff6b81] uppercase tracking-wider block">
                  {t('dashboard.history.pending')}
                </span>
                <h3 className="font-display text-lg sm:text-xl font-bold text-[#00211c] dark:text-white">
                  {t('opportunityDetail.bookingSuccessTitle')}
                </h3>
              </div>
            </div>

            <p className="text-xs sm:text-sm text-[#4f6f69] dark:text-[#99dcd2]/85 leading-relaxed mb-5">
              {t('opportunityDetail.bookingSuccessDesc')}
            </p>

            <div className="rounded-2xl bg-[#f8fcfb] dark:bg-[#0d231f] border border-[#eef7f5] dark:border-[#16332d] p-4 mb-6 space-y-2.5">
              <div className="flex justify-between items-center text-xs gap-2">
                <span className="text-[#4f6f69] dark:text-[#8fb8b0] font-medium">
                  {language === 'en' ? 'Organization:' : t('opportunityDetail.orgLabel')}
                </span>
                <span className="font-bold text-[#00211c] dark:text-white truncate max-w-[240px]">
                  {pick(opp.organization)}
                </span>
              </div>
              <div className="flex justify-between items-center text-xs gap-2">
                <span className="text-[#4f6f69] dark:text-[#8fb8b0] font-medium">
                  {language === 'en' ? 'Schedule:' : t('opportunityDetail.scheduleLabel')}
                </span>
                <span className="font-semibold text-[#00211c] dark:text-white">
                  {pick(opp.schedule)}
                </span>
              </div>
              <div className="flex justify-between items-center text-xs gap-2">
                <span className="text-[#4f6f69] dark:text-[#8fb8b0] font-medium">
                  {language === 'en' ? 'Status:' : t('dashboard.history.status')}
                </span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border border-[#f3b8c1] bg-[#fde8eb]/75 text-[#7a0012] dark:border-[#7a0012]/50 dark:bg-[#3d0009]/30 dark:text-[#ff6b81] font-bold text-[11px]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#a70019]" />
                  {t('dashboard.history.pending')}
                </span>
              </div>
            </div>

            <div className={isRegistered ? 'grid grid-cols-1 sm:grid-cols-2 gap-3' : 'flex'}>
              {isRegistered && (
                <Link
                  href="/dashboard"
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#00a78e] hover:bg-[#008672] text-white py-3 px-4 text-xs sm:text-sm font-bold transition-all shadow-xs text-center"
                >
                  <LayoutDashboard className="w-4 h-4" />
                  <span>{t('opportunityDetail.viewInDashboard')}</span>
                </Link>
              )}
              <button
                type="button"
                onClick={() => setShowSuccessModal(false)}
                className="w-full py-3 px-4 rounded-xl border border-[#dcefea] dark:border-[#1e403a] bg-[#f8fcfb] dark:bg-[#0d231f] text-[#004339] dark:text-[#ccede8] hover:bg-[#eef8f6] dark:hover:bg-[#132b26] text-xs sm:text-sm font-bold transition-colors cursor-pointer"
              >
                {t('opportunityDetail.closeModal')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}