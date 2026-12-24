import { NextRequest, NextResponse } from 'next/server';
import { apiError, readJson } from '@/lib/api';
import { restoreArchive } from '@/lib/server/archive';
export async function POST(request: NextRequest) {
  try {
    const body = await readJson(request, 50 * 1024 * 1024);
    return NextResponse.json(await restoreArchive(body?.backup, body?.confirmation));
  } catch (error) {
    return apiError(error);
  }
}
