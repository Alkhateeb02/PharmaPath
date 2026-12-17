'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import PharmacyHeader from '@/components/pharmacy/PharmacyHeader';
import PharmacyStats from '@/components/pharmacy/PharmacyStats';
import PharmacyApplicationsSection from '@/components/pharmacy/PharmacyApplicationsSection';
import PharmacyProfileSection from '@/components/pharmacy/PharmacyProfileSection';
import PharmacyAddOfferSection from '@/components/pharmacy/PharmacyAddOfferSection';
import PharmacyOffersSection from '@/components/pharmacy/PharmacyOffersSection';
import PharmacyReactivateOfferModal from '@/components/pharmacy/PharmacyReactivateOfferModal';
import { apiFetch, transformOpportunity } from '@/lib/apiClient';

function transformApplication(apiApp) {
  if (!apiApp) return null;

  const studentName = apiApp.studentName || apiApp.student_name || 'Unknown Student';
  const university = apiApp.studentUniversity || apiApp.student_university || 'Unknown';
  const academicYear = apiApp.studentAcademicYear || apiApp.student_academic_year || 'Unknown';
  const email = apiApp.studentEmail || apiApp.student_email || '';
  const phone = apiApp.studentPhone || apiApp.student_phone || '';

  return {
    id: apiApp.id,
    opportunityId: apiApp.opportunityId,
    studentName,
    studentNameEn: apiApp.studentNameEn || studentName,
    university: { ar: university, en: university },
    academicYear: { ar: academicYear, en: academicYear },
    email,
    phone,
    opportunityTitle: {
      ar: apiApp.opportunityTitle || 'Unknown',
      en: apiApp.opportunityTitleEn || apiApp.opportunityTitle || 'Unknown',
    },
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
  const [editingOffer, setEditingOffer] = useState(null);
  const [reactivatingOffer, setReactivatingOffer] = useState(null);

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
              coordinatorName: profileRes.user.fullName,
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
            // Not authenticated or expired session: redirect to home page
            router.replace('/');
            return;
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

  const handleSaveProfile = async (formData) => {
    try {
      const [pharmacyRes, userRes] = await Promise.all([
        fetch('/api/pharmacy/profile', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({
            pharmacyName: formData.pharmacyName,
            city: formData.city,
            contactPhone: formData.phone,
            licenseNumber: formData.licenseNumber,
          }),
        }),
        fetch('/api/profile', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({
            fullName: formData.coordinatorName || formData.fullName,
            city: formData.city,
            preferredSector: formData.sector,
          }),
        }),
      ]);

      if (!pharmacyRes.ok || !userRes.ok) {
        const errData = await (!pharmacyRes.ok ? pharmacyRes : userRes).json().catch(() => ({}));
        throw new Error(errData.error || 'Failed to save profile');
      }

      setProfile((prev) => ({
        ...prev,
        fullName: formData.coordinatorName || formData.fullName || prev?.fullName,
        coordinatorName: formData.coordinatorName || prev?.coordinatorName,
        pharmacyName: formData.pharmacyName || prev?.pharmacyName,
        city: formData.city || prev?.city,
        sector: formData.sector || prev?.sector,
        phone: formData.phone ?? prev?.phone,
        licenseNumber: formData.licenseNumber ?? prev?.licenseNumber,
      }));
      setEditProfileOpen(false);
    } catch (err) {
      console.error('Failed to save pharmacy profile:', err);
    }
  };

  const handleApplicationDecision = async (applicationId, decision) => {
    try {
      const res = await fetch(`/api/pharmacy/applications/${applicationId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ decision }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Failed to update application status');
      }

      setApplications((prev) =>
        prev.map((app) =>
          app.id === applicationId
            ? { ...app, status: data.application?.status || decision }
            : app
        )
      );

      if (decision === 'accepted') {
        const offersRes = await apiFetch('/api/pharmacy/offers');
        if (offersRes.offers) {
          setOffers(offersRes.offers.map(transformOpportunity));
        }
      }
    } catch (err) {
      console.error('Failed to decide on application:', err);
      alert(err.message || 'Failed to update application status');
    }
  };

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
              onAccept={(id) => handleApplicationDecision(id, 'accepted')}
              onReject={(id) => handleApplicationDecision(id, 'rejected')}
            />
          </div>
          <div className="lg:col-span-4">
            <PharmacyProfileSection
              profile={safeProfile}
              onSaveProfile={handleSaveProfile}
              externalEditOpen={editProfileOpen}
              onCloseExternalEdit={() => setEditProfileOpen(false)}
            />
          </div>
        </div>

        {/* Row 2: Published Offers + Add Offer Button (opens modal) */}
        <PharmacyOffersSection
          offers={safeOffers}
          onEditOffer={(offer) => setEditingOffer(offer)}
          onActivateOffer={async (id) => {
            try {
              const res = await fetch(`/api/opportunities/${id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify({ status: 'active' }),
              });
              const data = await res.json().catch(() => ({}));
              if (!res.ok) {
                throw new Error(data.error || 'Failed to activate offer');
              }
              setOffers((prev) =>
                prev.map((o) => (o.id === id ? { ...o, status: 'active' } : o))
              );
            } catch (err) {
              console.error('Failed to activate offer:', err);
              alert(err.message || 'Failed to activate offer');
            }
          }}
          onDeactivateOffer={async (id) => {
            try {
              const res = await fetch(`/api/opportunities/${id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify({ status: 'archived' }),
              });
              const data = await res.json().catch(() => ({}));
              if (!res.ok) {
                throw new Error(data.error || 'Failed to deactivate offer');
              }
              setOffers((prev) =>
                prev.map((o) => (o.id === id ? { ...o, status: 'archived' } : o))
              );
            } catch (err) {
              console.error('Failed to deactivate offer:', err);
              alert(err.message || 'Failed to deactivate offer');
            }
          }}
          onReactivateOffer={(offer) => setReactivatingOffer(offer)}
          onDeleteOffer={async (id) => {
            try {
              const res = await fetch(`/api/opportunities/${id}`, {
                method: 'DELETE',
                credentials: 'include',
              });
              const data = await res.json().catch(() => ({}));
              if (!res.ok) {
                throw new Error(data.error || 'Failed to delete offer');
              }
              setOffers((prev) => prev.filter((o) => o.id !== id));
            } catch (err) {
              console.error('Failed to delete offer:', err);
              alert(err.message || 'Failed to delete offer');
            }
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
        <PharmacyAddOfferSection
          isOpen={Boolean(editingOffer)}
          initialOffer={editingOffer}
          onClose={() => setEditingOffer(null)}
          profile={safeProfile}
          onAddOffer={async (data) => {
            if (!editingOffer) return;
            try {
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
                requirements: data.requirementsAr
                  ? data.requirementsAr.split('\n').map((r) => r.trim()).filter((r) => r)
                  : [],
                requirementsEn: data.requirementsEn
                  ? data.requirementsEn.split('\n').map((r) => r.trim()).filter((r) => r)
                  : [],
                availableSeats: parseInt(data.availablePositions, 10) || 1,
                shiftType: data.workingHours,
                focusArea: data.interest,
              };

              const res = await fetch(`/api/opportunities/${editingOffer.id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify(apiData),
              });
              const resData = await res.json().catch(() => ({}));
              if (!res.ok) {
                throw new Error(resData.error || 'Failed to update offer');
              }

              const offersRes = await apiFetch('/api/pharmacy/offers');
              if (offersRes.offers) {
                setOffers(offersRes.offers.map(transformOpportunity));
              }
              setEditingOffer(null);
            } catch (err) {
              console.error('Failed to update offer:', err);
              alert(err.message || 'Failed to update offer');
            }
          }}
        />

        <PharmacyReactivateOfferModal
          offer={reactivatingOffer}
          onClose={() => setReactivatingOffer(null)}
          onReactivate={async (id, payload) => {
            const res = await fetch(`/api/opportunities/${id}`, {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              credentials: 'include',
              body: JSON.stringify(payload),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
              throw new Error(data.error || 'Failed to reactivate offer');
            }
            const offersRes = await apiFetch('/api/pharmacy/offers');
            if (offersRes.offers) {
              setOffers(offersRes.offers.map(transformOpportunity));
            }
          }}
        />
      </div>
    </div>
  );
}