import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getJobById, getJobPrivate, updateApplicationStatus } from '@/lib/db';

const updateSchema = z.object({
  key: z.string().min(1),
  application_id: z.string().min(1),
  status: z.enum(['shortlisted', 'hired', 'rejected']),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const job = await getJobById(id);
  if (!job) {
    return NextResponse.json({ error: 'Job not found' }, { status: 404 });
  }
  const priv = await getJobPrivate(id);

  try {
    const body = await req.json();
    const parsed = updateSchema.safeParse(body);
    if (!parsed.success || !priv || parsed.data.key !== priv.manage_key) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const updated = await updateApplicationStatus(
      parsed.data.application_id,
      job.id,
      parsed.data.status
    );
    return NextResponse.json({ application: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Update failed' },
      { status: 400 }
    );
  }
}
