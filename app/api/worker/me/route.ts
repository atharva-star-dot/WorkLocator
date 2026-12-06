import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireOwnedWorker } from '@/lib/authz';
import { updateWorker } from '@/lib/db';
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
  try {
    const body = (await req.json()) as Record<string, unknown>;
    const auth = await requireOwnedWorker(body?.worker_id);
    if (!auth.ok) return auth.response;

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
    const updated = await updateWorker(auth.worker.id, patch, auth.user.id);
    return NextResponse.json({ worker: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to update profile' },
      { status: 500 }
    );
  }
}
