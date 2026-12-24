import { NextRequest, NextResponse } from 'next/server';
import { apiError, readJson } from '@/lib/api';
import { saveSettings } from '@/lib/server/game-progress';
export async function PUT(request: NextRequest) {
  try {
    const body = await readJson(request);
    return NextResponse.json(await saveSettings(body || {}));
  } catch (error) {
    return apiError(error);
  }
}
