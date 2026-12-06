import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireOwnedWorker } from '@/lib/authz';
import { applyToJob } from '@/lib/db';

const applySchema = z.object({
  job_id: z.string().min(1),
});

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as Record<string, unknown>;
    const auth = await requireOwnedWorker(body?.worker_id);
    if (!auth.ok) return auth.response;

    const parsed = applySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'job_id is required' }, { status: 400 });
    }
    const application = await applyToJob(parsed.data.job_id, auth.worker.id);
    return NextResponse.json({ application }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Could not apply' },
      { status: 409 }
    );
  }
}
