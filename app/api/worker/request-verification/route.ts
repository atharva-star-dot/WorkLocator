import { NextResponse } from 'next/server';
import {
  createVerification,
  getSessionUser,
  getWorkerByUserId,
} from '@/lib/db';
import { getDictionary, normalizeLang } from '@/lib/i18n';
import { verificationRequestSchema } from '@/lib/validation';

export async function POST(req: Request) {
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
    const parsed = verificationRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Job title is required' }, { status: 400 });
    }

    const verification = await createVerification(
      worker.id,
      parsed.data.job_title,
      parsed.data.customer_name
    );

    const origin =
      process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
      req.headers.get('origin') ||
      'http://localhost:3000';
    const url = `${origin.replace(/\/$/, '')}/verify/${verification.token}`;

    const dict = getDictionary(normalizeLang(worker.language));
    const customerLabel = parsed.data.customer_name?.trim() || 'Customer';
    const msg = dict.whatsappVerifyMsg
      .replace('{customer}', customerLabel)
      .replace('{job}', parsed.data.job_title)
      .replace('{url}', url);
    const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(msg)}`;

    return NextResponse.json({
      verification,
      token: verification.token,
      url,
      whatsappUrl,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to create verification' },
      { status: 500 }
    );
  }
}
