import { NextRequest, NextResponse } from 'next/server';
import { vocabularyRepository } from '@/lib/repository';
import { validateUpdates, validateWords, text, ValidationError } from '@/lib/validation';
import { apiError, checkAccess, checkWrite, readJson } from '@/lib/api';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    checkAccess(request);
    return NextResponse.json(
      { vocabulary: await vocabularyRepository.all() },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await readJson(request);
    return NextResponse.json({
      success: true,
      ...(await vocabularyRepository.import(validateWords(body?.words))),
    });
  } catch (error) {
    return apiError(error);
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await readJson(request);
    const id = text(body?.id, 'ID', 255, true);
    const expected =
      body.expectedUpdatedAt === undefined
        ? undefined
        : text(body.expectedUpdatedAt, 'Version', 100, true);
    const word = await vocabularyRepository.update(id, validateUpdates(body.updates), expected);
    return word
      ? NextResponse.json({ success: true, word })
      : NextResponse.json({ error: 'Word not found.' }, { status: 404 });
  } catch (error) {
    return apiError(error);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    checkWrite(request);
    const id = text(request.nextUrl.searchParams.get('id'), 'ID', 255, true);
    if (!id) throw new ValidationError('Word ID required.');
    return (await vocabularyRepository.delete(id))
      ? NextResponse.json({ success: true })
      : NextResponse.json({ error: 'Word not found.' }, { status: 404 });
  } catch (error) {
    return apiError(error);
  }
}
