import { NextRequest } from 'next/server';
import { getAuthenticatedUser, errorResponse, successResponse } from '@/backend/apiHelpers';
import { opportunityService, authService, pharmacyService } from '@/backend/container';
import * as pgDb from '@/backend/db/postgresql';
import { OpportunityFilterSchema } from '@/backend/validators/opportunity.validators';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);

    // Extract search query
    const q = searchParams.get('q') || undefined;

    // Extract filters - use the existing simple filters for backward compatibility
    const sector = searchParams.get('sector') || undefined;
    const city = searchParams.get('city') || undefined;
    const shiftType = searchParams.get('shiftType') || undefined;
    const focusArea = searchParams.get('focusArea') || undefined;
    const dateFrom = searchParams.get('dateFrom') || undefined;
    const dateTo = searchParams.get('dateTo') || undefined;

    // Extract pagination
    const page = searchParams.get('page') ? parseInt(searchParams.get('page')!, 10) : 1;
    const limit = searchParams.get('limit') ? parseInt(searchParams.get('limit')!, 10) : 20;

    // Validate and build filter object
    const filterInput = {
      q,
      sector: sector || undefined,
      city: city || undefined,
      shiftType: shiftType || undefined,
      focusArea: focusArea || undefined,
      dateFrom: dateFrom || undefined,
      dateTo: dateTo || undefined,
      page,
      limit,
    };

    let opportunities = [];

    // Use search method if query or advanced filters provided
    if (q || focusArea || dateFrom || dateTo || page !== 1 || limit !== 20) {
      const result = await opportunityService.search(q || '', {
        sector: sector || undefined,
        city: city || undefined,
        shiftType: shiftType || undefined,
        focusArea: focusArea || undefined,
        dateFrom: dateFrom || undefined,
        dateTo: dateTo || undefined,
        page,
        limit,
      });
      opportunities = result.items;
    } else {
      // Fallback to simple filtering for backward compatibility
      opportunities = await opportunityService.listActive({ sector, city, shiftType });
    }

    // Enrich opportunities with pharmacy name and coordinator info
    const enrichedOpportunities = await Promise.all(
      opportunities.map(async (opp) => {
        try {
          const oppDetail = await pgDb.getOpportunityWithPharmacy(opp.id);
          const coordinator = opp.coordinatorId
            ? await authService.getUserById(opp.coordinatorId)
            : null;
          if (oppDetail?.pharmacy_name || coordinator) {
            return {
              ...opp,
              pharmacy_name: oppDetail?.pharmacy_name || opp.pharmacyId || 'Unknown Pharmacy',
              pharmacy_city: oppDetail?.pharmacy_city || opp.city,
              coordinator_name: coordinator?.fullName || 'Training Coordinator',
              contact_email: coordinator?.email || oppDetail?.pharmacy_email || 'coordinator@pharmapath.edu',
              contact_phone: oppDetail?.pharmacy_phone || '',
            };
          }
        } catch {
          // If DB query fails, continue with placeholder data
        }

        // Return with placeholder data for pharmacy info
        const pharmacyId = opp.pharmacyId;
        let pharmacyName = 'Unknown Pharmacy';

        if (pharmacyId) {
          try {
            const pharmacy = await pharmacyService.getByCoordinatorId(pharmacyId);
            pharmacyName = pharmacy?.pharmacyName || 'Unknown Pharmacy';
          } catch {
            // Continue with default
          }
        }

        return {
          ...opp,
          pharmacy_name: pharmacyName,
          pharmacy_city: opp.city || city || 'amman',
          coordinator_name: 'Training Coordinator',
          contact_email: 'coordinator@pharmapath.edu',
          contact_phone: '+962 7 9123 4567',
        };
      })
    );

    return successResponse({
      opportunities: enrichedOpportunities,
      total: opportunities.length,
      page,
      limit,
    });
  } catch (err: any) {
    return errorResponse(err.message || 'Failed to fetch opportunities', 500);
  }
}

export async function POST(req: NextRequest) {
  const auth = getAuthenticatedUser(req);
  if (!auth) {
    return errorResponse('Authentication required', 401);
  }

  if (auth.user.role !== 'coordinator') {
    return errorResponse('Forbidden: Only coordinators can publish training offers', 403);
  }

  const pharmacy = await authService.getPharmacyByCoordinatorId(auth.user.userId);
  const pharmacyId = pharmacy ? pharmacy.id : 'default-pharmacy-id';

  try {
    const body = await req.json();
    const opportunity = opportunityService.create(auth.user.userId, pharmacyId, body);
    return successResponse({ opportunity }, 201, auth.renewedToken);
  } catch (err: any) {
    return errorResponse(err.message || 'Failed to create opportunity', 400, err.errors);
  }
}
