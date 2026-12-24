import { queryLibrary } from '@/lib/server/library';
import { NextRequest, NextResponse } from 'next/server';
import { vocabularyRepository } from '@/lib/repository';
import { validateUpdates, validateWords, text, ValidationError } from '@/lib/validation';
import { apiError, checkAccess, checkWrite, readJson } from '@/lib/api';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    checkAccess(request);
    if (request.nextUrl.searchParams.has('paged')) {
      const p = request.nextUrl.searchParams;
      const result = await queryLibrary({
        practical: p.get('practical') === 'true',
        learned: p.get('learned') === 'true',
        search: p.get('search') || undefined,
        category: p.get('category') || undefined,
        level: p.get('level') || undefined,
        progress: p.get('progress') || undefined,
        function: p.get('function') || undefined,
        starred: p.get('starred') === 'true',
        suspended: p.get('suspended') === 'true',
        pack: p.get('pack') || undefined,
        sort: p.get('sort') || undefined,
        page: Number(p.get('page')) || 1,
        pageSize: Number(p.get('pageSize')) || 24,
      });
      return NextResponse.json(result, { headers: { 'Cache-Control': 'no-store' } });
    }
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
