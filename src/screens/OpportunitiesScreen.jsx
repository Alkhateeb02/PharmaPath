'use client';

import { useState, useEffect, useMemo } from 'react';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import { useTranslation } from 'react-i18next';
import { motion } from 'motion/react';
import { opportunitiesSample } from '@/data/opportunitiesSample';
import { useLanguage } from '@/context/LanguageProvider';
import OpportunitiesFilterBar from '@/components/opportunities/OpportunitiesFilterBar';
import OpportunitiesResultRows from '@/components/opportunities/OpportunitiesResultRows';

const API_BASE = '/api';

// Transform API opportunity to frontend format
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

async function fetchOpportunities(filters) {
  const params = new URLSearchParams();
  if (filters.sector) params.set('sector', filters.sector);
  if (filters.city) params.set('city', filters.city);
  if (filters.shiftType) params.set('shiftType', filters.shiftType);
  if (filters.focusArea) params.set('focusArea', filters.focusArea);
  if (filters.dateFrom) params.set('dateFrom', filters.dateFrom);
  if (filters.dateTo) params.set('dateTo', filters.dateTo);
  if (filters.q) params.set('q', filters.q);
  if (filters.page) params.set('page', filters.page);
  if (filters.limit) params.set('limit', filters.limit);

  try {
    const response = await fetch(`/api/opportunities?${params.toString()}`, {
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
    });
    const data = await response.json();
    if (data.success && data.opportunities) {
      return {
        items: data.opportunities.map(transformOpportunity),
        total: data.total || data.opportunities.length,
      };
    }
    // Fall back to sample data on error
    return {
      items: opportunitiesSample.map(transformOpportunity),
      total: opportunitiesSample.length,
    };
  } catch (err) {
    console.error('Failed to fetch opportunities:', err);
    return {
      items: opportunitiesSample.map(transformOpportunity),
      total: opportunitiesSample.length,
    };
  }
}

function OpportunitiesDirectoryContent() {
  const { t } = useTranslation('common');
  const { pick } = useLanguage();
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const [opportunities, setOpportunities] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  const filters = useMemo(
    () => ({
      q: searchParams.get('q') || '',
      sector: searchParams.get('sector') || '',
      city: searchParams.get('city') || '',
      workingHours: searchParams.get('workingHours') || '',
      interest: searchParams.get('interest') || '',
      dateFrom: searchParams.get('dateFrom') || '',
      dateTo: searchParams.get('dateTo') || '',
    }),
    [searchParams]
  );

  const updateFilter = (key, value) => {
    const next = new URLSearchParams(searchParams.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const resetFilters = () => {
    router.replace(pathname, { scroll: false });
  };

  useEffect(() => {
    setLoading(true);
    fetchOpportunities(filters).then((result) => {
      setOpportunities(result.items);
      setTotal(result.total);
      setLoading(false);
    });
  }, [filters]);

  const filteredOpportunities = useMemo(() => {
    const query = filters.q.trim().toLowerCase();

    return opportunities.filter(opp => {
      if (!opp) return false;
      if (opp.status === 'deleted') return false;

      if (filters.sector && opp.sector !== filters.sector) return false;
      if (filters.city && opp.city !== filters.city) return false;
      if (filters.workingHours && opp.workingHours !== filters.workingHours) return false;
      if (filters.interest && opp.interest !== filters.interest) return false;
      if (filters.dateFrom && opp.availableDates.to < filters.dateFrom) return false;
      if (filters.dateTo && opp.availableDates.from > filters.dateTo) return false;

      if (query) {
        const title = (pick(opp.title) || '').toLowerCase();
        const org = (pick(opp.organization) || '').toLowerCase();
        const summary = (pick(opp.summary) || '').toLowerCase();
        if (!title.includes(query) && !org.includes(query) && !summary.includes(query)) {
          return false;
        }
      }

      return true;
    });
  }, [opportunities, filters, pick]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f6fbfa] dark:bg-[#051411] pb-18 transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 text-center">
          <p className="text-[#004339] dark:text-[#99dcd2]">Loading opportunities...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f6fbfa] dark:bg-[#051411] pb-18 transition-colors">
      {/* Mobile-Perfect Responsive Hero Header */}
      <section className="bg-gradient-to-b from-[#ccede8]/45 via-[#f6fbfa] to-[#fde8eb]/25 dark:from-[#061a16] dark:via-[#051411] dark:to-[#1a0609] border-b border-[#99dcd2]/70 dark:border-[#1e403a] py-5 sm:py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-row items-center justify-between gap-3 sm:gap-8">
            <div className="flex-1 space-y-2 sm:space-y-3">
              <h1 className="font-display font-extrabold text-lg sm:text-2xl lg:text-3xl text-[#00211c] dark:text-white leading-tight">
                {t('opportunitiesPage.title')}
              </h1>

              <p className="text-[11px] sm:text-xs md:text-sm text-[#004339]/80 dark:text-[#99dcd2]/80 leading-relaxed max-w-lg line-clamp-2 sm:line-clamp-none">
                {t('opportunitiesPage.subtitle')}
              </p>

              <div className="flex flex-wrap items-center gap-1.5 pt-0.5 text-[11px] sm:text-xs">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg sm:rounded-xl bg-white dark:bg-[#0b1e1b] border border-[#99dcd2] dark:border-[#1e403a] text-[#006455] dark:text-[#99dcd2] font-bold shadow-2xs">
                  <span className="w-2 h-2 rounded-full bg-[#00a78e]" />
                  <span>{filteredOpportunities.length} {t('opportunitiesPage.resultsCount')}</span>
                </span>
                <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-[#fde8eb] dark:bg-[#3d0009]/30 border border-[#f3b8c1] dark:border-[#7a0012] text-[#7a0012] dark:text-[#ff6b81] font-semibold">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#a70019]" />
                  <span>{t('opportunitiesPage.tag1')}</span>
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6 space-y-6">
        <OpportunitiesFilterBar
          filters={filters}
          onUpdateFilter={updateFilter}
          onReset={resetFilters}
        />

        <OpportunitiesResultRows
          opportunities={filteredOpportunities}
          onReset={resetFilters}
          isLoading={loading}
        />
      </div>
    </div>
  );
}

export default function OpportunitiesScreen() {
  return <OpportunitiesDirectoryContent />;
}