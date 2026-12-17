import { NextRequest } from 'next/server';
import { getAuthenticatedUser, errorResponse, successResponse } from '@/backend/apiHelpers';
import { opportunityService, pharmacyService, authService } from '@/backend/container';
import * as pgDb from '@/backend/db/postgresql';

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  // Use async getById since we need to enrich with pharmacy data
  const opp = await opportunityService.getById(id);
  if (!opp) {
    return errorResponse('Opportunity not found', 404);
  }

  // Enrich with pharmacy and coordinator info
  let pharmacyName = 'Unknown Pharmacy';
  let coordinatorName = 'Training Coordinator';
  let contactEmail = '';
  let contactPhone = '';
  let enrichedCity = opp.city;

  try {
    const [oppDetail, coordinator] = await Promise.all([
      pgDb.getOpportunityWithPharmacy(id),
      opp.coordinatorId ? authService.getUserById(opp.coordinatorId) : Promise.resolve(null),
    ]);
    if (oppDetail?.pharmacy_name) {
      pharmacyName = oppDetail.pharmacy_name;
    }
    if (oppDetail?.pharmacy_city) {
      enrichedCity = oppDetail.pharmacy_city as typeof enrichedCity;
    }
    if (oppDetail?.pharmacy_phone) {
      contactPhone = oppDetail.pharmacy_phone;
    }
    if (oppDetail?.pharmacy_email) {
      contactEmail = oppDetail.pharmacy_email;
    }
    if (coordinator?.fullName) {
      coordinatorName = coordinator.fullName;
    }
    if (coordinator?.email && !contactEmail) {
      contactEmail = coordinator.email;
    }
  } catch {
    // If DB query fails, try to get pharmacy from service
    try {
      const pharmacy = await pharmacyService.getByCoordinatorId(opp.pharmacyId);
      if (pharmacy?.pharmacyName) {
        pharmacyName = pharmacy.pharmacyName;
      }
      if (pharmacy?.contactEmail) {
        contactEmail = pharmacy.contactEmail;
      }
      if (pharmacy?.contactPhone) {
        contactPhone = pharmacy.contactPhone;
      }
    } catch {
      // Continue with defaults
    }
  }

  // Try to get coordinator contact info from the opportunity's pharmacy
  if (!contactPhone) {
    try {
      const pharmacy = await pharmacyService.getByCoordinatorId(opp.pharmacyId);
      if (pharmacy?.contactPhone) {
        contactPhone = pharmacy.contactPhone;
        contactEmail = pharmacy.contactEmail || '';
      }
    } catch {
      // Continue with defaults
    }
  }

  // If we still don't have contact info, set placeholder
  if (!contactEmail && !contactPhone) {
    contactEmail = 'coordinator@pharmapath.edu';
    contactPhone = '+962 7 9123 4567';
  }

  const enrichedOpp = {
    ...opp,
    city: enrichedCity,
    pharmacy_name: pharmacyName,
    coordinator_name: coordinatorName,
    contact_email: contactEmail,
    contact_phone: contactPhone,
  };

  return successResponse({ opportunity: enrichedOpp });
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = getAuthenticatedUser(req);
  if (!auth) {
    return errorResponse('Authentication required', 401);
  }

  if (auth.user.role !== 'coordinator') {
    return errorResponse('Forbidden: Only coordinators can update training offers', 403);
  }

  const { id } = await params;
  try {
    const body = await req.json();
    const updated = await opportunityService.update(id, auth.user.userId, body);
    return successResponse({ opportunity: updated }, 200, auth.renewedToken);
  } catch (err: any) {
    return errorResponse(err.message || 'Failed to update opportunity', 400, err.errors);
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = getAuthenticatedUser(req);
  if (!auth) {
    return errorResponse('Authentication required', 401);
  }

  if (auth.user.role !== 'coordinator') {
    return errorResponse('Forbidden: Only coordinators can delete training offers', 403);
  }

  const { id } = await params;
  try {
    await opportunityService.softDelete(id, auth.user.userId);
    return successResponse({ message: 'Opportunity soft-deleted successfully' }, 200, auth.renewedToken);
  } catch (err: any) {
    return errorResponse(err.message || 'Failed to delete opportunity', 400);
  }
}