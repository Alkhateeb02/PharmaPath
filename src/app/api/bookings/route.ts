import { NextRequest } from 'next/server';
import { getAuthenticatedUser, errorResponse, successResponse } from '@/backend/apiHelpers';
import { applicationService, pharmacyService, authService } from '@/backend/container';
import * as pgDb from '@/backend/db/postgresql';
import { checkRateLimit } from '@/backend/security/rateLimiter';

export async function GET(req: NextRequest) {
  // Rate limiting: 30 requests/min per user
  const auth = getAuthenticatedUser(req);
  if (!auth) {
    return errorResponse('Authentication required', 401);
  }

  const rateLimit = checkRateLimit(`bookings:get:${auth.user.userId}`, 30);
  if (!rateLimit.allowed) {
    return errorResponse('Rate limit exceeded. Please try again later.', 429);
  }

  if (auth.user.role !== 'student') {
    return errorResponse('Forbidden: Only students have personal bookings', 403);
  }

  const bookings = await applicationService.listByStudent(auth.user.userId);

  // Enrich bookings with opportunity and pharmacy details
  const enrichedBookings = await Promise.all(bookings.map(async (booking) => {
    // Try to get opportunity details from database
    const oppDetails = await pgDb.getOpportunityWithPharmacy(booking.opportunityId);

    // Get pharmacy name and coordinator details
    let pharmacyName = oppDetails?.pharmacy_name || 'Unknown Pharmacy';
    let coordinatorPhone = oppDetails?.pharmacy_phone || '';
    let coordinatorEmail = oppDetails?.pharmacy_email || '';
    if (pharmacyName === 'Unknown Pharmacy' && oppDetails?.coordinatorId) {
      const pharmacy = await pharmacyService.getByCoordinatorId(oppDetails.coordinatorId);
      pharmacyName = pharmacy?.pharmacyName || 'Unknown Pharmacy';
      if (!coordinatorPhone) coordinatorPhone = pharmacy?.contactPhone || '';
      if (!coordinatorEmail) coordinatorEmail = pharmacy?.contactEmail || '';
    }
    const coordinatorUser = oppDetails?.coordinatorId
      ? await authService.getUserById(oppDetails.coordinatorId)
      : null;
    const coordinatorName = coordinatorUser?.fullName || 'Training Coordinator';
    if (!coordinatorEmail && coordinatorUser?.email) {
      coordinatorEmail = coordinatorUser.email;
    }

    const formatDateOnly = (val: unknown): string => {
      if (!val) return '';
      if (val instanceof Date) return val.toISOString().split('T')[0];
      const str = String(val);
      if (/^\d{4}-\d{2}-\d{2}/.test(str)) return str.split('T')[0];
      const parsed = new Date(str);
      return Number.isNaN(parsed.getTime()) ? str : parsed.toISOString().split('T')[0];
    };

    const startStr = formatDateOnly(oppDetails?.startDate);
    const endStr = formatDateOnly(oppDetails?.endDate);

    return {
      id: booking.id,
      opportunityId: booking.opportunityId,
      pharmacyName,
      pharmacyId: oppDetails?.pharmacyId || null,
      sector: oppDetails?.sector || 'community',
      city: oppDetails?.city || oppDetails?.pharmacy_city || 'amman',
      branch: {
        ar: oppDetails?.detailedLocation || '',
        en: oppDetails?.detailedLocationEn || oppDetails?.detailedLocation || '',
      },
      location: {
        ar: oppDetails?.detailedLocation || '',
        en: oppDetails?.detailedLocationEn || oppDetails?.detailedLocation || '',
      },
      trainingDays: {
        ar: oppDetails?.scheduleAndHours || oppDetails?.scheduleAndHoursEn || '',
        en: oppDetails?.scheduleAndHoursEn || oppDetails?.scheduleAndHours || '',
      },
      trainingTime: oppDetails?.shiftType,
      coordinator: {
        name: coordinatorName,
        phone: coordinatorPhone,
        email: coordinatorEmail,
      },
      schedule: {
        en: oppDetails?.scheduleAndHoursEn || oppDetails?.scheduleAndHours || 'N/A',
        ar: oppDetails?.scheduleAndHours || oppDetails?.scheduleAndHoursEn || 'N/A',
      },
      status: booking.status,
      decisionNote: booking.decisionNote,
      createdAt: booking.appliedAt,
      decidedAt: booking.decidedAt,
      startAt: startStr,
      endAt: endStr,
      availableSeats: oppDetails?.availableSeats,
      totalSeats: oppDetails?.totalSeats,
      note: { ar: booking.studentNote || 'No notes', en: booking.studentNote || 'No notes' },
      studentUniversity: booking.studentUniversity,
      studentAcademicYear: booking.studentAcademicYear,
      studentPhone: booking.studentPhone,
    };
  }));

  return successResponse({ bookings: enrichedBookings }, 200, auth.renewedToken);
}

export async function POST(req: NextRequest) {
  // Rate limiting: 10 applications/hour per user to prevent spam
  const auth = getAuthenticatedUser(req);
  if (!auth) {
    return errorResponse('Authentication required', 401);
  }

  const rateLimit = checkRateLimit(`bookings:apply:${auth.user.userId}`, 10, 60 * 60 * 1000); // 1 hour
  if (!rateLimit.allowed) {
    return errorResponse('Rate limit exceeded. You can only apply to 10 opportunities per hour.', 429);
  }

  if (auth.user.role !== 'student') {
    return errorResponse('Forbidden: Only students can apply for opportunities', 403);
  }

  try {
    const body = await req.json();
    const application = await applicationService.apply(auth.user.userId, body);
    return successResponse({ application }, 201, auth.renewedToken);
  } catch (err: any) {
    const issues = err?.issues || err?.errors;
    const message = Array.isArray(issues) && issues.length > 0
      ? issues.map((i: any) => i.message).join(', ')
      : err.message || 'Application failed';
    return errorResponse(message, 400, issues);
  }
}