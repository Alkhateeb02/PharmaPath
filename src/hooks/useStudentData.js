/**
 * Student Data Hook - Fetches real data from API instead of static localStorage
 */

import { useState, useEffect, useCallback } from 'react';
import { apiFetch } from '@/lib/apiClient';

const API_BASE = '/api';

export function useStudentProfile() {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchProfile = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiFetch(`${API_BASE}/auth/me`);
      if (data.user) {
        setProfile({
          fullName: data.user.fullName,
          email: data.user.email,
          role: data.user.accountType,
          city: data.user.city || null,
          sector: data.user.preferredSector || null,
          registrationDate: data.user.createdAt ? data.user.createdAt.split('T')[0] : null,
        });
      } else {
        setProfile(null);
      }
      setError(null);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  return { profile, loading, error, refetch: fetchProfile };
}

export function useStudentBookings() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchBookings = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiFetch(`${API_BASE}/bookings`);
      if (data.bookings && data.bookings.length > 0) {
        // Transform API response to match expected format
        setBookings(data.bookings.map(b => ({
          id: b.id,
          opportunityId: b.opportunityId,
          pharmacyName: b.pharmacyName || 'Unknown Pharmacy',
          pharmacyId: b.pharmacyId,
          sector: b.sector || 'community',
          city: b.city || 'amman',
          branch: b.branch,
          location: b.location,
          trainingDays: b.trainingDays,
          trainingTime: b.trainingTime,
          schedule: b.schedule || { en: 'N/A', ar: 'N/A' },
          coordinator: b.coordinator || null,
          status: b.status || 'pending',
          decisionNote: b.decisionNote,
          createdAt: b.createdAt,
          bookingDate: b.createdAt ? String(b.createdAt).split('T')[0] : '',
          decidedAt: b.decidedAt,
          startAt: b.startAt,
          endAt: b.endAt,
          trainingPeriod: b.startAt && b.endAt ? `${String(b.startAt).split('T')[0]} → ${String(b.endAt).split('T')[0]}` : '',
          availableSeats: b.availableSeats,
          totalSeats: b.totalSeats,
          note: b.note || { ar: 'No notes', en: 'No notes' },
          studentUniversity: b.studentUniversity,
          studentAcademicYear: b.studentAcademicYear,
          studentPhone: b.studentPhone,
        })));
      } else {
        setBookings([]);
      }
      setError(null);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  return { bookings, loading, error, refetch: fetchBookings };
}

export function useStudentData() {
  const { profile, loading: profileLoading, error: profileError, refetch: refetchProfile } = useStudentProfile();
  const { bookings, loading: bookingsLoading, error: bookingsError, refetch: refetchBookings } = useStudentBookings();

  const refetch = useCallback(async () => {
    await Promise.all([refetchProfile(), refetchBookings()]);
  }, [refetchProfile, refetchBookings]);

  return {
    profile,
    bookings,
    loading: profileLoading || bookingsLoading,
    error: profileError || bookingsError,
    refetch,
  };
}

export function useIsAuthenticated(pathname) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [userRole, setUserRole] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function checkAuth() {
      try {
        const data = await apiFetch(`${API_BASE}/auth/me`);
        if (!cancelled) {
          setIsAuthenticated(!!data.user);
          setUserRole(data.user?.accountType || null);
        }
      } catch {
        if (!cancelled) {
          setIsAuthenticated(false);
          setUserRole(null);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    checkAuth();

    return () => {
      cancelled = true;
    };
  }, [pathname]);

  return { isAuthenticated, userRole, loading };
}

/**
 * Update profile via API
 */
export async function updateStudentProfile(fields) {
  try {
    const data = await apiFetch(`${API_BASE}/profile`, {
      method: 'PATCH',
      body: JSON.stringify(fields),
    });
    return data;
  } catch (err) {
    throw err;
  }
}

/**
 * Apply for opportunity
 */
export async function applyForOpportunity(opportunityId, applicationData) {
  try {
    const data = await apiFetch(`${API_BASE}/bookings`, {
      method: 'POST',
      body: JSON.stringify({
        opportunityId,
        preferredShift: applicationData.preferredShift,
        studentUniversity: applicationData.studentUniversity,
        studentAcademicYear: applicationData.studentAcademicYear,
        studentPhone: applicationData.studentPhone,
        studentNote: applicationData.studentNote,
      }),
    });
    return data;
  } catch (err) {
    throw err;
  }
}