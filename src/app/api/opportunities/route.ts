import { NextRequest } from 'next/server';
import { getAuthenticatedUser, errorResponse, successResponse } from '@/backend/apiHelpers';
import { opportunityService, authService } from '@/backend/container';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const sector = searchParams.get('sector') || undefined;
    const city = searchParams.get('city') || undefined;
    const shiftType = searchParams.get('shiftType') || undefined;

    const opportunities = opportunityService.listActive({ sector, city, shiftType });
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

  const pharmacy = authService.getPharmacyByCoordinatorId(auth.user.userId);
  const pharmacyId = pharmacy ? pharmacy.id : 'default-pharmacy-id';

  try {
    const body = await req.json();
    const opportunity = opportunityService.create(auth.user.userId, pharmacyId, body);
    return successResponse({ opportunity }, 201, auth.renewedToken);
  } catch (err: any) {
    return errorResponse(err.message || 'Failed to create opportunity', 400, err.errors);
  }
}
