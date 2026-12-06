import { NextResponse } from 'next/server';
import { createJob, listJobs, logEvent } from '@/lib/db';
import { findPuneArea } from '@/lib/geo';
import { jobCreateSchema } from '@/lib/validation';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const trade = searchParams.get('trade') ?? undefined;
  const jobs = await listJobs(trade);
  // Strip manage_key from public job listings
  const safeJobs = jobs.map((j) => ({ ...j, manage_key: undefined }));
  return NextResponse.json({ jobs: safeJobs });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = jobCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Please describe the work (minimum 5 characters).' },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const matched = findPuneArea(d.location_text);
    const lat = d.lat ?? matched?.lat ?? 18.5204;
    const lng = d.lng ?? matched?.lng ?? 73.8567;

    const job = await createJob({
      title: d.title?.trim() || d.description.slice(0, 60),
      description: d.description,
      trade: d.trade ?? null,
      location_text: d.location_text?.trim() || matched?.name || 'Pune',
      lat,
      lng,
      budget: d.budget ?? null,
      duration: d.duration ?? null,
      posted_by_name: d.posted_by_name ?? null,
      posted_by_phone: d.posted_by_phone ?? null,
    });

    await logEvent({
      type: 'job_posted',
      meta: { trade: d.trade ?? 'unspecified' },
    });

    return NextResponse.json({ job }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to create job' },
      { status: 500 }
    );
  }
}
