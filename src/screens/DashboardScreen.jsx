'use client';

import { useState, useCallback } from 'react';
import DashboardHeader from '@/components/dashboard/DashboardHeader';
import DashboardStats from '@/components/dashboard/DashboardStats';
import TrainingCountdownSection from '@/components/dashboard/TrainingCountdownSection';
import AcceptedPharmacySection from '@/components/dashboard/AcceptedPharmacySection';
import BookingsHistorySection from '@/components/dashboard/BookingsHistorySection';
import StudentProfileSection from '@/components/dashboard/StudentProfileSection';
import { useStudentData, useIsAuthenticated } from '@/hooks/useStudentData';

export default function DashboardScreen() {
  const { profile, bookings, loading, error, refetch } = useStudentData();
  const { isAuthenticated } = useIsAuthenticated();
  const [editProfileOpen, setEditProfileOpen] = useState(false);

  // Handler to save profile via API
  const handleSaveProfile = useCallback(async (formData) => {
    try {
      const response = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          fullName: formData.fullName,
          city: formData.city,
          preferredSector: formData.sector,
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to save profile');
      }

      // Refresh the profile data
      if (refetch) {
        await refetch();
      }
      setEditProfileOpen(false);
    } catch (err) {
      console.error('Failed to update profile:', err);
      alert('Failed to save profile changes');
    }
  }, [refetch]);

  const handleEditProfile = () => {
    setEditProfileOpen(true);
  };

  // Show loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-[#f4faf8] py-5 transition-colors sm:py-8 dark:bg-[#051411] flex items-center justify-center">
        <p className="text-[#004339] dark:text-[#99dcd2]">Loading dashboard...</p>
      </div>
    );
  }

  // Show error or not authenticated
  if (error || !isAuthenticated) {
    return (
      <div className="min-h-screen bg-[#f4faf8] py-5 transition-colors sm:py-8 dark:bg-[#051411] flex items-center justify-center">
        <p className="text-[#7a0019] dark:text-[#ff6b81]">
          {error?.message || 'Please sign in to access your dashboard'}
        </p>
      </div>
    );
  }

  // Use placeholder data if profile or bookings not available
  const safeProfile = profile || {
    fullName: 'Your Profile',
    email: 'your.email@example.com',
    role: 'student',
    city: 'amman',
    sector: 'community',
    registrationDate: new Date().toISOString().split('T')[0],
  };

  const safeBookings = bookings || [];

  // Calculate placeholder stats when no real data
  const acceptedPlacement = safeBookings.find(b => b.status === 'accepted');

  return (
    <div className="min-h-screen bg-[#f4faf8] py-5 transition-colors sm:py-8 dark:bg-[#051411]">
      <div className="mx-auto max-w-7xl space-y-5 px-4 sm:px-6 lg:px-8">
        {/* Top Student Bar */}
        <DashboardHeader
          profile={safeProfile}
          onEditProfile={handleEditProfile}
        />

        {/* 4-Metric Summary Strip */}
        <DashboardStats
          placement={acceptedPlacement || undefined}
          bookings={safeBookings}
        />

        {/* Row 1: Countdown & Accepted Pharmacy (Equal-Height 6 + 6 Columns) */}
        <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <TrainingCountdownSection placement={acceptedPlacement || undefined} />
          </div>
          <div className="lg:col-span-6">
            <AcceptedPharmacySection placement={acceptedPlacement || undefined} />
          </div>
        </div>

        {/* Row 2: Bookings History & Registered Profile (Equal-Height 8 + 4 Columns) */}
        <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <BookingsHistorySection bookings={safeBookings} />
          </div>
          <div className="lg:col-span-4">
            <StudentProfileSection
              profile={safeProfile}
              onSaveProfile={handleSaveProfile}
              externalEditOpen={editProfileOpen}
              onCloseExternalEdit={() => setEditProfileOpen(false)}
            />
          </div>
        </div>
      </div>
    </div>
  );
}