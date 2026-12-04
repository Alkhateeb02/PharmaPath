/**
 * Opportunities Hook - Fetches real data from API and transforms for frontend
 */

import { useState, useEffect, useMemo } from 'react';
import { opportunitiesSample } from '@/data/opportunitiesSample';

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
    // Additional fields from API
    status: apiOpp.status || 'active',
    coordinatorId: apiOpp.coordinator_id,
    pharmacyId: apiOpp.pharmacy_id,
    slug: apiOpp.slug,
  };
}

async function apiFetch(path, options = {}) {
  const response = await fetch(path, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    credentials: 'include',
  });
  return response.json();
}

export function useOpportunities(filters = {}) {
  const [opportunities, setOpportunities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    let isMounted = true;

    async function fetchOpportunities() {
      try {
        // Build query string from filters
        const params = new URLSearchParams();
        if (filters.sector) params.set('sector', filters.sector);
        if (filters.city) params.set('city', filters.city);
        if (filters.shiftType) params.set('shiftType', filters.shiftType);
        if (filters.focusArea) params.set('focusArea', filters.focusArea);
        if (filters.dateFrom) params.set('dateFrom', filters.dateFrom);
        if (filters.dateTo) params.set('dateTo', filters.dateTo);
        if (filters.q) params.set('q', filters.q);

        const response = await apiFetch(`/api/opportunities?${params.toString()}`);

        if (isMounted) {
          let list = [];
          let totalCount = 0;

          if (response.opportunities && response.opportunities.length > 0) {
            list = response.opportunities.map(transformOpportunity);
            totalCount = response.total || response.opportunities.length;
          } else if (response.success === false) {
            // API call failed - fall back to sample data
            list = opportunitiesSample.map(transformOpportunity);
            totalCount = list.length;
          }

          setOpportunities(list);
          setTotal(totalCount);
        }
      } catch (err) {
        // On network error, use sample data (offline mode placeholder)
        if (isMounted) {
          setOpportunities(opportunitiesSample.map(transformOpportunity));
          setTotal(opportunitiesSample.length);
          setError(err);
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    fetchOpportunities();

    return () => {
      isMounted = false;
    };
  }, [filters]);

  return { opportunities, loading, error, total };
}

export function useOpportunityById(id) {
  const [opportunity, setOpportunity] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let isMounted = true;

    async function fetchOpportunity() {
      try {
        const response = await apiFetch(`/api/opportunities/${id}`);

        if (isMounted) {
          if (response.success && response.opportunity) {
            setOpportunity(transformOpportunity(response.opportunity));
          } else {
            setOpportunity(null);
          }
        }
      } catch (err) {
        if (isMounted) {
          setError(err);
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    if (id) {
      fetchOpportunity();
    }

    return () => {
      isMounted = false;
    };
  }, [id]);

  return { opportunity, loading, error };
}

export function useCustomOpportunities() {
  const [custom, setCustom] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchCustom() {
      try {
        const response = await apiFetch('/api/opportunities?owner=custom');
        if (response.success && response.opportunities) {
          // Custom opportunities from API
          setCustom(response.opportunities.map(transformOpportunity));
        } else {
          setCustom([]);
        }
      } catch {
        setCustom([]);
      } finally {
        setLoading(false);
      }
    }

    fetchCustom();
  }, []);

  return custom;
}

// Filter opportunities by search term and filters
export function useFilteredOpportunities(filters = {}) {
  const { opportunities, loading, error, total } = useOpportunities(filters);

  const filtered = useMemo(() => {
    if (!opportunities) return [];

    const query = (filters.q || '').trim().toLowerCase();

    return opportunities.filter(opp => {
      // Status filter
      if (opp.status === 'deleted') return false;

      // Sector filter
      if (filters.sector && opp.sector !== filters.sector) return false;

      // City filter
      if (filters.city && opp.city !== filters.city) return false;

      // Shift type / working hours filter
      if (filters.shiftType && opp.workingHours !== filters.shiftType) return false;

      // Focus area / interest filter
      if (filters.focusArea && opp.interest !== filters.focusArea) return false;

      // Date range filters
      if (filters.dateFrom && opp.availableDates.to < filters.dateFrom) return false;
      if (filters.dateTo && opp.availableDates.from > filters.dateTo) return false;

      // Text search
      if (query) {
        const title = (opp.title?.ar || '').toLowerCase();
        const org = (opp.organization?.ar || '').toLowerCase();
        const summary = (opp.summary?.ar || '').toLowerCase();
        if (!title.includes(query) && !org.includes(query) && !summary.includes(query)) {
          return false;
        }
      }

      return true;
    });
  }, [opportunities, filters]);

  return {
    opportunities: filtered,
    loading,
    error,
    total: filtered.length,
  };
}