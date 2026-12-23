import { NextResponse } from 'next/server';

// There is no mail transport configured. Never falsely acknowledge delivery.
export async function POST() {
  return NextResponse.json(
    { error: 'Contact delivery is not configured for this personal app.' },
    { status: 501 },
  );
}
