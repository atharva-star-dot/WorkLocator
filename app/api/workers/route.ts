import { NextResponse } from 'next/server';
import { listWorkers } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get('q') ?? undefined;
  const trade = searchParams.get('trade') ?? undefined;
  const minExpStr = searchParams.get('minExp');
  const availableOnly = searchParams.get('available') === 'true';
  const latStr = searchParams.get('lat');
  const lngStr = searchParams.get('lng');
  const radiusStr = searchParams.get('radius');
  const sortParam = searchParams.get('sort');

  const lat = latStr !== null && latStr !== '' ? Number(latStr) : undefined;
  const lng = lngStr !== null && lngStr !== '' ? Number(lngStr) : undefined;

  const workers = await listWorkers({
    q,
    trade,
    minExp: minExpStr ? Number(minExpStr) : undefined,
    availableOnly,
    lat: typeof lat === 'number' && Number.isFinite(lat) ? lat : undefined,
    lng: typeof lng === 'number' && Number.isFinite(lng) ? lng : undefined,
    radiusKm: radiusStr ? Number(radiusStr) : 10,
    sort:
      sortParam === 'distance' || sortParam === 'trust' || sortParam === 'rating'
        ? sortParam
        : undefined,
  });

  return NextResponse.json({ workers });
}
