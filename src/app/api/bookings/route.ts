import { NextRequest } from 'next/server';
import { getAuthenticatedUser, errorResponse, successResponse } from '@/backend/apiHelpers';
import { applicationService, pharmacyService } from '@/backend/container';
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

    // Get pharmacy name from pharmacy service
    let pharmacyName = 'Unknown Pharmacy';
    if (oppDetails?.pharmacyId) {
      const pharmacy = await pharmacyService.getByCoordinatorId(oppDetails.pharmacyId);
      pharmacyName = pharmacy?.pharmacyName || 'Unknown Pharmacy';
    }

    return {
      id: booking.id,
      opportunityId: booking.opportunityId,
      pharmacyName: pharmacyName,
      pharmacyId: oppDetails?.pharmacyId || null,
      sector: oppDetails?.sector || 'community',
      city: oppDetails?.city || oppDetails?.pharmacy_city || 'amman',
      branch: oppDetails?.detailedLocationEn,
      location: oppDetails?.detailedLocationEn,
      trainingDays: oppDetails?.scheduleAndHoursEn,
      trainingTime: oppDetails?.shiftType,
      schedule: { en: oppDetails?.scheduleAndHoursEn || 'N/A', ar: 'N/A' },
      status: booking.status,
      decisionNote: booking.decisionNote,
      createdAt: booking.appliedAt,
      decidedAt: booking.decidedAt,
      startAt: oppDetails?.startDate,
      endAt: oppDetails?.endDate,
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
    return errorResponse(err.message || 'Application failed', 400, err.errors);
  }
}