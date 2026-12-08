import { NextRequest } from 'next/server';
import { getAuthenticatedUser, errorResponse, successResponse } from '@/backend/apiHelpers';
import { opportunityService } from '@/backend/container';
import * as pgDb from '@/backend/db/postgresql';

export async function GET(req: NextRequest) {
  const auth = getAuthenticatedUser(req);
  if (!auth) {
    return errorResponse('Authentication required', 401);
  }

  if (auth.user.role !== 'coordinator') {
    return errorResponse('Forbidden: Only coordinators can access their offers', 403);
  }

  try {
    const offers = await opportunityService.listByCoordinator(auth.user.userId);

    const today = new Date().toISOString().split('T')[0];

    // Enrich offers with pharmacy name, city, acceptedCount, and effective status
    const enrichedOffers = await Promise.all(
      offers.map(async (offer) => {
        let acceptedCount = 0;
        let effectiveStatus = offer.status;
        const startStr = offer.startDate ? String(offer.startDate).split('T')[0] : '';

        try {
          const countRes = await pgDb.query(
            `SELECT COUNT(*)::int AS count FROM applications WHERE opportunity_id = $1 AND status = 'accepted'`,
            [offer.id]
          );
          acceptedCount = countRes.rows[0]?.count ?? 0;
        } catch {
          acceptedCount = 0;
        }

        // Rule B: Auto-deactivate if full or startDate has arrived/passed
        if (
          effectiveStatus === 'active' &&
          (offer.availableSeats <= 0 || (startStr && today >= startStr))
        ) {
          effectiveStatus = 'archived';
          await pgDb.updateOpportunity(offer.id, { status: 'archived' }).catch(() => {});
        }

        try {
          const opp = await pgDb.getOpportunityWithPharmacy(offer.id);
          return {
            ...offer,
            status: effectiveStatus,
            acceptedCount,
            pharmacyName: opp ? opp.pharmacy_name : 'Unknown Pharmacy',
            city: opp ? opp.pharmacy_city : offer.city || 'Unknown',
          };
        } catch {
          return {
            ...offer,
            status: effectiveStatus,
            acceptedCount,
            pharmacyName: 'Unknown Pharmacy',
            city: offer.city || 'Unknown',
          };
        }
      })
    );

    return successResponse({ offers: enrichedOffers }, 200, auth.renewedToken);
  } catch (err: any) {
    return errorResponse(err.message || 'Failed to fetch offers', 500);
  }
}