import { NextRequest } from 'next/server';
import { getAuthenticatedUser, errorResponse, successResponse } from '@/backend/apiHelpers';
import { applicationService, pharmacyService, authService } from '@/backend/container';
import * as pgDb from '@/backend/db/postgresql';

export async function GET(req: NextRequest) {
  const auth = getAuthenticatedUser(req);
  if (!auth) {
    return errorResponse('Authentication required', 401);
  }

  if (auth.user.role !== 'coordinator') {
    return errorResponse('Forbidden: Only coordinators can access their applications', 403);
  }

  try {
    const statusFilter = req.nextUrl.searchParams.get('status') || undefined;

    const filter = statusFilter ? { status: statusFilter as 'pending' | 'accepted' | 'rejected' | 'withdrawn' | 'canceled' } : undefined;

    const applications = await applicationService.listByCoordinator(auth.user.userId, filter);

    // Enrich applications with opportunity title and pharmacy name
    const enrichedApplications = await Promise.all(
      applications.map(async (app) => {
        try {
          const [opp, student] = await Promise.all([
            pgDb.getOpportunityWithPharmacy(app.opportunityId),
            app.studentId ? authService.getUserById(app.studentId) : Promise.resolve(null),
          ]);
          return {
            ...app,
            studentName: student?.fullName || 'Unknown Student',
            studentNameEn: student?.fullName || 'Unknown Student',
            studentEmail: student?.email || '',
            opportunityTitle: opp ? opp.title : 'Unknown',
            opportunityTitleEn: opp ? opp.titleEn : 'Unknown',
            pharmacyName: opp ? opp.pharmacy_name : 'Unknown Pharmacy',
            city: opp ? opp.pharmacy_city : 'Unknown',
            title_ar: opp ? opp.title : '',
            title_en: opp ? opp.titleEn : '',
            detailed_location_ar: opp ? opp.detailedLocation : '',
            detailed_location_en: opp ? opp.detailedLocationEn : '',
            schedule_and_hours_ar: opp ? opp.scheduleAndHours : '',
            schedule_and_hours_en: opp ? opp.scheduleAndHoursEn : '',
            requirements_ar: opp ? opp.requirements : [],
            requirements_en: opp ? opp.requirementsEn : [],
            program_summary_ar: opp ? opp.programSummary : '',
            program_summary_en: opp ? opp.programSummaryEn : '',
            start_date: opp ? opp.startDate : null,
            end_date: opp ? opp.endDate : null,
            shift_type: opp ? opp.shiftType : 'morning',
            focus_area: opp ? opp.focusArea : 'counseling',
            available_seats: opp ? opp.availableSeats : 1,
            total_seats: opp ? opp.totalSeats : 1,
            coordinator_name: opp ? 'Unknown Coordinator' : 'Unknown Coordinator',
            contact_email: 'coordinator@pharmapath.edu',
            contact_phone: '+962 7 9123 4567',
          };
        } catch {
          return {
            ...app,
            opportunityTitle: 'Unknown',
            pharmacyName: 'Unknown Pharmacy',
            city: 'Unknown',
            title_ar: 'Unknown',
            title_en: 'Unknown',
            detailed_location_ar: '',
            detailed_location_en: '',
            schedule_and_hours_ar: '',
            schedule_and_hours_en: '',
            requirements_ar: [],
            requirements_en: [],
            program_summary_ar: '',
            program_summary_en: '',
            start_date: null,
            end_date: null,
            shift_type: 'morning',
            focus_area: 'counseling',
            available_seats: 1,
            total_seats: 1,
            coordinator_name: 'Unknown Coordinator',
            contact_email: '',
            contact_phone: '',
          };
        }
      })
    );

    return successResponse({ applications: enrichedApplications }, 200, auth.renewedToken);
  } catch (err: any) {
    return errorResponse(err.message || 'Failed to fetch applications', 500);
  }
}