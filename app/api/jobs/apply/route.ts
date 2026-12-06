import { NextResponse } from 'next/server';
import { z } from 'zod';
import { applyToJob, getSessionUser, getWorkerByUserId } from '@/lib/db';

const applySchema = z.object({
  job_id: z.string().min(1),
});

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: 'Please login as a worker to apply.' }, { status: 401 });
  }
  const worker = await getWorkerByUserId(user.id);
  if (!worker) {
    return NextResponse.json({ error: 'Worker profile not found' }, { status: 404 });
  }

  try {
    const body = await req.json();
    const parsed = applySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'job_id is required' }, { status: 400 });
    }
    const application = await applyToJob(parsed.data.job_id, worker.id);
    return NextResponse.json({ application }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Could not apply' },
      { status: 409 }
    );
  }
}
