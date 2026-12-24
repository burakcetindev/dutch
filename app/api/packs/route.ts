import { NextRequest, NextResponse } from 'next/server';
import { apiError, checkAccess, readJson } from '@/lib/api';
import pool from '@/lib/db';
import { installPack, packDefinitions } from '@/lib/catalog/packs';
import { text } from '@/lib/validation';
export const dynamic = 'force-dynamic';
export async function GET(request: NextRequest) {
  try {
    checkAccess(request);
    const result = await pool.query('SELECT id,version FROM installed_packs');
    return NextResponse.json(
      {
        packs: packDefinitions.map((pack) => ({
          ...pack,
          installed: result.rows.some((row) => row.id === pack.id && row.version === pack.version),
        })),
      },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (error) {
    return apiError(error);
  }
}
export async function POST(request: NextRequest) {
  try {
    const body = await readJson(request);
    return NextResponse.json(await installPack(text(body?.id, 'Pack', 100, true)));
  } catch (error) {
    return apiError(error);
  }
}
