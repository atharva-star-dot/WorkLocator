import { NextResponse } from 'next/server';
import { requireOwnedWorker } from '@/lib/authz';
import { logEvent } from '@/lib/db';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { eventCreateSchema } from '@/lib/validation';

export async function POST(req: Request) {
  const ip = getClientIp(req.headers);
  const limit = checkRateLimit(`events:${ip}`, 30, 60_000);
  if (!limit.allowed) {
    return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
  }

  try {
    const body = await req.json();
    const parsed = eventCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid event payload' }, { status: 400 });
    }

    if (parsed.data.type !== 'report') {
      const auth = await requireOwnedWorker(parsed.data.worker_id);
      if (!auth.ok) return auth.response;
    }

    await logEvent(parsed.data);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'Failed to log event' }, { status: 500 });
  }
}
