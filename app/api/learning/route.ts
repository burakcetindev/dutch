import { NextRequest, NextResponse } from 'next/server';
import { apiError, checkAccess } from '@/lib/api';
import { collectionSummary } from '@/lib/server/library';
import { gameSummary } from '@/lib/server/game-progress';
import { practiceHistory } from '@/lib/server/practice-history';
import { transaction } from '@/lib/server/transaction';
export const dynamic = 'force-dynamic';
export async function GET(request: NextRequest) {
  try {
    checkAccess(request);
    const [collection, { game, history }] = await Promise.all([
      collectionSummary(),
      transaction(
        async (client) => ({
          game: await gameSummary(client),
          history: await practiceHistory(client),
        }),
        true,
      ),
    ]);
    return NextResponse.json(
      { collection, game, practiceHistory: history },
      {
        headers: { 'Cache-Control': 'no-store' },
      },
    );
  } catch (error) {
    return apiError(error);
  }
}
