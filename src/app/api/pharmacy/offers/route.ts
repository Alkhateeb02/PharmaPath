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

    // Enrich offers with pharmacy name and city
    const enrichedOffers = await Promise.all(
      offers.map(async (offer) => {
        try {
          const opp = await pgDb.getOpportunityWithPharmacy(offer.id);
          return {
            ...offer,
            pharmacyName: opp ? opp.pharmacy_name : 'Unknown Pharmacy',
            city: opp ? opp.pharmacy_city : 'Unknown',
          };
        } catch {
          return { ...offer, pharmacyName: 'Unknown Pharmacy', city: 'Unknown' };
        }
      })
    );

    return successResponse({ offers: enrichedOffers }, 200, auth.renewedToken);
  } catch (err: any) {
    return errorResponse(err.message || 'Failed to fetch offers', 500);
  }
}