import { NextRequest, NextResponse } from 'next/server';
import { readJson, apiError } from '@/lib/api';
import { text, ValidationError } from '@/lib/validation';
import { vocabularyRepository } from '@/lib/repository';

export async function POST(request: NextRequest) {
  try {
    const body = await readJson(request);
    const id = text(body?.id, 'ID', 255, true);
    if (!['again', 'hard', 'good', 'easy'].includes(body.rating))
      throw new ValidationError('Choose again, hard, good, or easy.');
    if (
      typeof body.requestId !== 'string' ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(body.requestId)
    )
      throw new ValidationError('A unique review request ID is required.');
    const word = await vocabularyRepository.review(id, body.rating, body.requestId);
    return word
      ? NextResponse.json({ success: true, word })
      : NextResponse.json({ error: 'Word not found.' }, { status: 404 });
  } catch (error) {
    return apiError(error);
  }
}
