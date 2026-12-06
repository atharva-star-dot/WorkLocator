import { NextResponse } from 'next/server';
import { getDatabaseBackend } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const backend = getDatabaseBackend();
    return NextResponse.json({ ok: true, backend });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : 'Database backend is not configured',
      },
      { status: 500 }
    );
  }
}
