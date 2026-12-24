import { NextRequest, NextResponse } from 'next/server';
import { apiError, checkAccess } from '@/lib/api';
import { wordHistory } from '@/lib/server/word-history';
import { ValidationError } from '@/lib/validation';

export async function GET(request: NextRequest) {
  try {
    checkAccess(request);
    const page = Number(request.nextUrl.searchParams.get('page') ?? 1);
    if (!Number.isSafeInteger(page) || page < 1 || page > 10000)
      throw new ValidationError('Choose a valid history page.');
    return NextResponse.json(await wordHistory(page), {
      headers: { 'Cache-Control': 'no-store' },
    });
  } catch (error) {
    return apiError(error);
  }
}
