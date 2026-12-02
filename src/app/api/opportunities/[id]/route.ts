import { NextRequest } from 'next/server';
import { getAuthenticatedUser, errorResponse, successResponse } from '@/backend/apiHelpers';
import { opportunityService } from '@/backend/container';

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const opp = opportunityService.getById(id);
  if (!opp) {
    return errorResponse('Opportunity not found', 404);
  }
  return successResponse({ opportunity: opp });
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
    opportunityService.softDelete(id, auth.user.userId);
    return successResponse({ message: 'Opportunity soft-deleted successfully' }, 200, auth.renewedToken);
  } catch (err: any) {
    return errorResponse(err.message || 'Failed to delete opportunity', 400);
  }
}