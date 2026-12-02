import { NextRequest } from 'next/server';
import { getAuthenticatedUser, errorResponse, successResponse } from '@/backend/apiHelpers';
import { opportunityService, authService } from '@/backend/container';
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
      return successResponse({
        opportunities: result.items,
        total: result.total,
        page,
        limit,
      });
    }

    // Fallback to simple filtering for backward compatibility
    const opportunities = await opportunityService.listActive({ sector, city, shiftType });
    return successResponse({ opportunities });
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
