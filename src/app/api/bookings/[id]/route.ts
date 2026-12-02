import { NextRequest } from 'next/server';
import { getAuthenticatedUser, errorResponse, successResponse } from '@/backend/apiHelpers';
import { applicationService } from '@/backend/container';

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = getAuthenticatedUser(req);
  if (!auth) {
    return errorResponse('Authentication required', 401);
  }

  if (auth.user.role !== 'student') {
    return errorResponse('Forbidden: Only students can withdraw applications', 403);
  }

  const { id } = await params;
  try {
    const withdrawn = await applicationService.withdraw(id, auth.user.userId);
    return successResponse(
      { application: withdrawn, message: 'Application withdrawn successfully' },
      200,
      auth.renewedToken
    );
  } catch (err: any) {
    return errorResponse(err.message || 'Withdrawal failed', 400);
  }
}
