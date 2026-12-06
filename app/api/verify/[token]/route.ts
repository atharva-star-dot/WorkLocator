import { NextResponse } from 'next/server';
import { confirmVerification, getVerificationByToken } from '@/lib/db';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { verificationConfirmSchema } from '@/lib/validation';

export const dynamic = 'force-dynamic';

export async function GET(
  _req: Request,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  const found = await getVerificationByToken(token);
  if (!found) {
    return NextResponse.json({ error: 'Verification link not found' }, { status: 404 });
  }

  const { verification, worker } = found;
  return NextResponse.json({
    token: verification.token,
    job_title: verification.job_title,
    customer_name: verification.customer_name,
    status: verification.status,
    rating: verification.rating,
    comment: verification.comment,
    worker: {
      name: worker.name,
      trade: worker.trade,
      worker_code: worker.worker_code,
      photo_url: worker.photo_url,
      area: worker.area,
    },
  });
}

export async function POST(
  req: Request,
  context: { params: Promise<{ token: string }> }
) {
  const ip = getClientIp(req.headers);
  const limit = checkRateLimit(`verify-confirm:${ip}`, 20, 60_000);
  if (!limit.allowed) {
    return NextResponse.json({ error: 'Too many requests, please wait.' }, { status: 429 });
  }

  const { token } = await context.params;
  try {
    const body = await req.json();
    const parsed = verificationConfirmSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Rating between 1 and 5 is required' }, { status: 400 });
    }

    const res = await confirmVerification(
      token,
      parsed.data.rating,
      parsed.data.comment ?? null
    );
    if (res.alreadyConfirmed) {
      return NextResponse.json(
        { error: 'Thanks, already confirmed', alreadyConfirmed: true },
        { status: 409 }
      );
    }

    return NextResponse.json({
      confirmed: true,
      trust_score: res.worker.trust_score,
      verified_jobs: res.worker.verified_jobs,
      avg_rating: res.worker.avg_rating,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Verification failed' },
      { status: 404 }
    );
  }
}
