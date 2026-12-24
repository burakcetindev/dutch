import { NextRequest, NextResponse } from 'next/server';
import { apiError, checkAccess } from '@/lib/api';
import { collectionSummary } from '@/lib/server/library';
import { gameSummary } from '@/lib/server/game-progress';
import { transaction } from '@/lib/server/transaction';
export const dynamic = 'force-dynamic';
export async function GET(request: NextRequest) {
  try {
    checkAccess(request);
    const [collection, game] = await Promise.all([
      collectionSummary(),
      transaction((client) => gameSummary(client), true),
    ]);
    return NextResponse.json({ collection, game }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    return apiError(error);
  }
}
