import { NextRequest } from 'next/server';
import { getAuthenticatedUser, errorResponse, successResponse } from '@/backend/apiHelpers';
import { pharmacyService } from '@/backend/container';

/**
 * GET /api/pharmacies
 * Public endpoint to list all pharmacies with optional filtering
 */
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);

    // Optional filters for search
    const city = searchParams.get('city') || undefined;
    const query = searchParams.get('q') || undefined;

    const pharmacies = await pharmacyService.listPublic(city, query);
    return successResponse({ pharmacies });
  } catch (err: any) {
    return errorResponse(err.message || 'Failed to fetch pharmacies', 500);
  }
}

/**
 * POST /api/pharmacies
 * Create a new pharmacy (for admin/coordinator use)
 * Note: Currently pharmacies are auto-created from coordinator registration
 */
export async function POST(req: NextRequest) {
  // This endpoint exists for future admin use
  // Currently, pharmacies are auto-created during coordinator registration
  return errorResponse('This endpoint is not available. Pharmacies are created automatically when coordinators register.', 403);
}