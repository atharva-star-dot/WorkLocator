import { NextResponse } from 'next/server';
import {
  addPortfolioItem,
  getSessionUser,
  getWorkerByUserId,
  saveMediaUpload,
} from '@/lib/db';
import { MAX_IMAGE_BYTES, portfolioCreateSchema } from '@/lib/validation';

function base64ByteLength(dataUrl: string): number {
  const clean = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
  return Math.floor((clean.length * 3) / 4);
}

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const worker = await getWorkerByUserId(user.id);
  if (!worker) {
    return NextResponse.json({ error: 'Worker not found' }, { status: 404 });
  }

  try {
    const body = await req.json();
    const parsed = portfolioCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Please complete title, category, description, and work photo.' },
        { status: 400 }
      );
    }

    const d = parsed.data;
    if (base64ByteLength(d.after_image_base64) > MAX_IMAGE_BYTES) {
      return NextResponse.json({ error: 'Image exceeds 5 MB limit' }, { status: 400 });
    }
    if (d.before_image_base64 && base64ByteLength(d.before_image_base64) > MAX_IMAGE_BYTES) {
      return NextResponse.json({ error: 'Before image exceeds 5 MB limit' }, { status: 400 });
    }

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
