import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getSessionUser, getWorkerByUserId, updateWorker } from '@/lib/db';
import { findPuneArea } from '@/lib/geo';
import { AVAILABILITIES, TRADES } from '@/lib/validation';

const patchSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  trade: z.enum(TRADES).optional(),
  skills: z.array(z.string().trim().min(1).max(60)).max(20).optional(),
  years_experience: z.coerce.number().int().min(0).max(65).optional(),
  area: z.string().trim().max(100).optional().nullable(),
  availability: z.enum(AVAILABILITIES).optional(),
  preferred_work: z.string().trim().max(60).optional().nullable(),
  bio_local: z.string().trim().max(800).optional().nullable(),
  bio_en: z.string().trim().max(800).optional().nullable(),
  phone: z.string().trim().max(20).optional().nullable(),
  show_phone: z.boolean().optional(),
});

export async function PATCH(req: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const worker = await getWorkerByUserId(user.id);
  if (!worker) {
    return NextResponse.json({ error: 'Worker profile not found' }, { status: 404 });
  }

  try {
    const body = await req.json();
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid profile update' }, { status: 400 });
    }
    const patch: Record<string, unknown> = { ...parsed.data };
    if (parsed.data.area) {
      const matched = findPuneArea(parsed.data.area);
      if (matched) {
        patch.lat = matched.lat;
        patch.lng = matched.lng;
      }
    }
    const updated = await updateWorker(worker.id, patch);
    return NextResponse.json({ worker: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to update profile' },
      { status: 500 }
    );
  }
}
