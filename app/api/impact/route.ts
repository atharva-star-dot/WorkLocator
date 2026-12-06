import { NextResponse } from 'next/server';
import { getImpactStats } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const stats = await getImpactStats();
    return NextResponse.json(stats);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to load impact stats' },
      { status: 500 }
    );
  }
}
