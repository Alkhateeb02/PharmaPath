'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import PharmacyHeader from '@/components/pharmacy/PharmacyHeader';
import PharmacyStats from '@/components/pharmacy/PharmacyStats';
import PharmacyApplicationsSection from '@/components/pharmacy/PharmacyApplicationsSection';
import PharmacyProfileSection from '@/components/pharmacy/PharmacyProfileSection';
import PharmacyAddOfferSection from '@/components/pharmacy/PharmacyAddOfferSection';
import PharmacyOffersSection from '@/components/pharmacy/PharmacyOffersSection';

const API_BASE = '/api';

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

function transformApplication(apiApp) {
  if (!apiApp) return null;

  return {
    id: apiApp.id,
    opportunityId: apiApp.opportunityId,
    studentName: apiApp.studentName || 'Unknown Student',
    studentNameEn: apiApp.studentNameEn || 'Unknown Student',
    university: { ar: apiApp.student_university || 'Unknown', en: apiApp.student_university || 'Unknown' },
    academicYear: { ar: apiApp.student_academic_year || 'Unknown', en: apiApp.student_academic_year || 'Unknown' },
    email: apiApp.student_email || '',
    phone: apiApp.student_phone || '',
    opportunityTitle: { ar: apiApp.opportunityTitle || 'Unknown', en: apiApp.opportunityTitle || 'Unknown' },
    appliedDate: apiApp.appliedAt ? apiApp.appliedAt.split('T')[0] : new Date().toISOString().split('T')[0],
    preferredShift: apiApp.preferredShift || 'morning',
    note: apiApp.studentNote || '',
    status: apiApp.status || 'pending',
    decisionNote: apiApp.decisionNote || null,
  };
}

export default function PharmacyDashboardScreen() {
  const router = useRouter();
  const [profile, setProfile] = useState(null);
  const [applications, setApplications] = useState([]);
  const [offers, setOffers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [addOfferOpen, setAddOfferOpen] = useState(false);

  useEffect(() => {
    let isMounted = true;

    async function fetchDashboardData() {
      try {
        // Fetch profile
        const profileRes = await apiFetch('/api/auth/me');
        if (isMounted) {
          if (profileRes.user) {
            setProfile({
              fullName: profileRes.user.fullName,
              email: profileRes.user.email,
              role: profileRes.user.accountType,
              city: profileRes.user.city || 'amman',
              sector: profileRes.user.preferredSector || 'community',
              registrationDate: profileRes.user.createdAt ? profileRes.user.createdAt.split('T')[0] : null,
              pharmacyName: profileRes.pharmacy?.pharmacyName || 'Pharmacy Name',
              licenseNumber: profileRes.pharmacy?.licenseNumber || '',
              phone: profileRes.pharmacy?.contactPhone || '',
            });

            // Fetch applications
            const appsRes = await apiFetch('/api/pharmacy/applications');
            if (isMounted) {
              const transformedApps = (appsRes.applications || []).map(transformApplication);
              setApplications(transformedApps);
            }

            // Fetch offers
            const offersRes = await apiFetch('/api/pharmacy/offers');
            if (isMounted) {
              const transformedOffers = (offersRes.offers || []).map(transformOpportunity);
              setOffers(transformedOffers);
            }
          } else {
            // Not authenticated, redirect to login
            router.push('/auth/login');
          }
        }
      } catch (err) {
        console.error('Failed to fetch dashboard data:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    fetchDashboardData();

    return () => {
      isMounted = false;
    };
  }, [router]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f4faf8] py-5 transition-colors sm:py-8 dark:bg-[#051411] flex items-center justify-center">
        <p className="text-[#004339] dark:text-[#99dcd2]">Loading dashboard...</p>
      </div>
    );
  }

  // Show placeholder if no data
  const safeProfile = profile || {
    fullName: 'Your Profile',
    email: 'your.email@example.com',
    role: 'coordinator',
    city: 'amman',
    sector: 'community',
    pharmacyName: 'Your Pharmacy',
    licenseNumber: '',
    phone: '',
  };

  const safeApplications = applications || [];
  const safeOffers = offers || [];

  return (
    <div className="min-h-screen bg-[#f4faf8] py-5 transition-colors sm:py-8 dark:bg-[#051411]">
      <div className="mx-auto max-w-7xl space-y-5 px-4 sm:px-6 lg:px-8">
        {/* Top Pharmacy Bar */}
        <PharmacyHeader
          profile={safeProfile}
          onEditProfile={() => setEditProfileOpen(true)}
          onFocusAddOffer={() => setAddOfferOpen(true)}
        />

        {/* 4-Metric Summary Strip */}
        <PharmacyStats offers={safeOffers} applications={safeApplications} />

        {/* Row 1: Student Applications (Accept / Reject) & Pharmacy Profile */}
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <PharmacyApplicationsSection
              applications={safeApplications}
              onAccept={(id) => {
                // TODO: Implement accept via API
                console.log('Accept application:', id);
              }}
              onReject={(id) => {
                // TODO: Implement reject via API
                console.log('Reject application:', id);
              }}
            />
          </div>
          <div className="lg:col-span-4">
            <PharmacyProfileSection
              profile={safeProfile}
              onSaveProfile={() => setEditProfileOpen(false)}
              externalEditOpen={editProfileOpen}
              onCloseExternalEdit={() => setEditProfileOpen(false)}
            />
          </div>
        </div>

        {/* Row 2: Published Offers + Add Offer Button (opens modal) */}
        <PharmacyOffersSection
          offers={safeOffers}
          onDeleteOffer={(id) => {
            // TODO: Implement delete via API
            console.log('Delete offer:', id);
          }}
          onOpenAddOffer={() => setAddOfferOpen(true)}
        />

        {/* Add New Offer Modal Window */}
        <PharmacyAddOfferSection
          isOpen={addOfferOpen}
          onClose={() => setAddOfferOpen(false)}
          profile={safeProfile}
          onAddOffer={async (data) => {
            try {
              // Transform form data to match API schema
              const apiData = {
                title: data.titleAr,
                titleEn: data.titleEn || data.titleAr,
                sector: data.sector,
                city: data.city,
                detailedLocation: data.locationAr,
                detailedLocationEn: data.locationEn || data.locationAr,
                scheduleAndHours: data.scheduleAr,
                scheduleAndHoursEn: data.scheduleEn || data.scheduleAr,
                startDate: data.dateFrom,
                endDate: data.dateTo,
                programSummary: data.summaryAr,
                programSummaryEn: data.summaryEn || data.summaryAr,
                // Convert multi-line string to array
                requirements: data.requirementsAr
                  ? data.requirementsAr.split('\n').map((r) => r.trim()).filter((r) => r)
                  : [],
                requirementsEn: data.requirementsEn
                  ? data.requirementsEn.split('\n').map((r) => r.trim()).filter((r) => r)
                  : [],
                availableSeats: parseInt(data.availablePositions) || 1,
                shiftType: data.workingHours,
                focusArea: data.interest,
              };

              const res = await apiFetch('/api/opportunities', {
                method: 'POST',
                body: JSON.stringify(apiData),
              });

              if (res.opportunity) {
                // Refresh the offers list
                const offersRes = await apiFetch('/api/pharmacy/offers');
                const transformedOffers = (offersRes.offers || []).map(transformOpportunity);
                setOffers(transformedOffers);

                // Show success message (in a real app, use a toast library)
                alert(data.language === 'ar' ? 'تم نشر الإعلان بنجاح!' : 'Offer published successfully!');

                setAddOfferOpen(false);
              } else {
                alert(data.language === 'ar' ? 'خطأ في النشر: ' + (res.error || 'حدث خطأ') : 'Error publishing offer: ' + (res.error || 'An error occurred'));
              }
            } catch (err) {
              console.error('Failed to add offer:', err);
              alert('Network error - please try again');
            }
          }}
        />
      </div>
    </div>
  );
}