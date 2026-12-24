import { NextRequest, NextResponse } from 'next/server';
import { apiError, checkAccess, readJson } from '@/lib/api';
import { text, ValidationError } from '@/lib/validation';
import {
  abandonSession,
  answerSession,
  getSession,
  requireUUID,
  revealSession,
  startSession,
  studyOptions,
} from '@/lib/server/study-sessions';
export const dynamic = 'force-dynamic';
export async function GET(request: NextRequest) {
  try {
    checkAccess(request);
    const session = await getSession(requireUUID(request.nextUrl.searchParams.get('id')));
    return session
      ? NextResponse.json(session, { headers: { 'Cache-Control': 'no-store' } })
      : NextResponse.json({ error: 'Session not found.' }, { status: 404 });
  } catch (error) {
    return apiError(error);
  }
}
export async function POST(request: NextRequest) {
  try {
    const body = await readJson(request);
    if (body?.action === 'start')
      return NextResponse.json(
        await startSession(studyOptions(body.options), requireUUID(body.requestId)),
      );
    const id = requireUUID(body?.id);
    if (body.action === 'abandon') return NextResponse.json(await abandonSession(id));
    if (!Number.isInteger(body.position) || body.position < 0 || body.position > 30)
      throw new ValidationError('Invalid challenge position.');
    if (body.action === 'reveal') {
      const session = await revealSession(id, body.position);
      return session
        ? NextResponse.json(session)
        : NextResponse.json({ error: 'Session not found.' }, { status: 404 });
    }
    if (body.action !== 'answer') throw new ValidationError('Choose a valid study action.');
    if (body.grade !== undefined && !['again', 'hard', 'good', 'easy'].includes(body.grade))
      throw new ValidationError('Choose a valid recall rating.');
    const result = await answerSession({
      id,
      position: body.position,
      requestId: requireUUID(body.requestId),
      answer: text(body.answer, 'Answer', 512),
      grade: body.grade,
    });
    return result
      ? NextResponse.json(result)
      : NextResponse.json({ error: 'Session not found.' }, { status: 404 });
  } catch (error) {
    return apiError(error);
  }
}
