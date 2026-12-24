import { NextRequest, NextResponse } from 'next/server';
import { apiError, checkAccess } from '@/lib/api';
import { exportArchive } from '@/lib/server/archive';
export const dynamic = 'force-dynamic';
export async function GET(request: NextRequest) {
  try {
    checkAccess(request);
    return NextResponse.json(await exportArchive(), {
      headers: {
        'Cache-Control': 'no-store',
        'Content-Disposition': 'attachment; filename="dutch-recovery.json"',
      },
    });
  } catch (error) {
    return apiError(error);
  }
}
