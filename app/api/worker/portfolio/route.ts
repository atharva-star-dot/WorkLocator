import { NextResponse } from 'next/server';
import { requireOwnedWorker } from '@/lib/authz';
import { addPortfolioItem, saveMediaUpload } from '@/lib/db';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { readJsonBodyWithCap, validateBase64Image } from '@/lib/upload-security';
import { portfolioCreateSchema } from '@/lib/validation';

const MAX_PORTFOLIO_JSON_BYTES = 15_000_000;

export async function POST(req: Request) {
  const ip = getClientIp(req.headers);
  const limit = checkRateLimit(`portfolio-upload:${ip}`, 20, 60_000);
  if (!limit.allowed) {
    return NextResponse.json({ error: 'Too many uploads, please wait a minute.' }, { status: 429 });
  }

  const bodyRes = await readJsonBodyWithCap<Record<string, unknown>>(req, MAX_PORTFOLIO_JSON_BYTES);
  if (!bodyRes.ok) return bodyRes.response;

  const body = bodyRes.data;
  const auth = await requireOwnedWorker(body?.worker_id);
  if (!auth.ok) return auth.response;
  const worker = auth.worker;

  const parsed = portfolioCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Please complete title, category, description, and work photo.' },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const afterCheck = validateBase64Image(d.after_image_base64);
  if (!afterCheck.ok) {
    return NextResponse.json({ error: afterCheck.error }, { status: afterCheck.status });
  }

  if (d.before_image_base64) {
    const beforeCheck = validateBase64Image(d.before_image_base64);
    if (!beforeCheck.ok) {
      return NextResponse.json({ error: beforeCheck.error }, { status: beforeCheck.status });
    }
  }

  try {
    const afterUrl = await saveMediaUpload(worker.id, d.after_image_base64);
    const beforeUrl = d.before_image_base64
      ? await saveMediaUpload(worker.id, d.before_image_base64)
      : null;

    const result = await addPortfolioItem({
      worker_id: worker.id,
      title: d.title,
      category: d.category,
      skill_tags: d.skill_tags,
      description: d.description,
      quality_note: d.quality_note ?? null,
      before_url: beforeUrl,
      after_url: afterUrl,
    });

    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to save portfolio item' },
      { status: 500 }
    );
  }
}
