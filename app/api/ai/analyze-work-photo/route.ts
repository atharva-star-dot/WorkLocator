import { NextResponse } from 'next/server';
import { z } from 'zod';
import { generateJSON } from '@/lib/ai/client';
import { getPhotoAnalysisFixture } from '@/lib/ai/fixtures';
import { buildPhotoAnalysisPrompt } from '@/lib/ai/prompts';
import { photoAnalysisSchema } from '@/lib/ai/schemas';
import { normalizeLang } from '@/lib/i18n';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { MAX_IMAGE_BYTES } from '@/lib/validation';

const requestSchema = z.object({
  imageBase64: z.string().min(10),
  mimeType: z.string().default('image/jpeg'),
  trade: z.string().default('plumber'),
  lang: z.string().default('hi'),
});

export async function POST(req: Request) {
  const ip = getClientIp(req.headers);
  const limit = checkRateLimit(`photo-ai:${ip}`, 20, 60_000);
  if (!limit.allowed) {
    return NextResponse.json({ error: 'Too many requests, please wait a minute.' }, { status: 429 });
  }

  try {
    const body = await req.json();
    const parsed = requestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Valid image data is required' }, { status: 400 });
    }

    const cleanBase64 = parsed.data.imageBase64.includes(',')
      ? parsed.data.imageBase64.split(',')[1]
      : parsed.data.imageBase64;
    const approxBytes = Math.floor((cleanBase64.length * 3) / 4);
    if (approxBytes > MAX_IMAGE_BYTES) {
      return NextResponse.json({ error: 'Image must be 5 MB or smaller' }, { status: 400 });
    }

    const lang = normalizeLang(parsed.data.lang);
    const trade = parsed.data.trade;
    const mimeType = parsed.data.mimeType.startsWith('image/')
      ? parsed.data.mimeType
      : 'image/jpeg';

    const result = await generateJSON({
      parts: [
        buildPhotoAnalysisPrompt(trade, lang),
        { inlineData: { data: cleanBase64, mimeType } },
      ],
      zodSchema: photoAnalysisSchema,
      fallback: () => getPhotoAnalysisFixture(trade, lang),
    });

    return NextResponse.json({ data: result.data, meta: result.meta });
  } catch {
    return NextResponse.json({
      data: getPhotoAnalysisFixture('plumber', 'hi'),
      meta: { fallback: true, reason: 'exception' },
    });
  }
}
