import { NextResponse } from 'next/server';
import { z } from 'zod';
import { generateJSON } from '@/lib/ai/client';
import { getPhotoAnalysisFixture } from '@/lib/ai/fixtures';
import { buildPhotoAnalysisPrompt } from '@/lib/ai/prompts';
import { photoAnalysisSchema } from '@/lib/ai/schemas';
import { normalizeLang } from '@/lib/i18n';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { readJsonBodyWithCap, validateBase64Image } from '@/lib/upload-security';

const MAX_PHOTO_JSON_BYTES = 7_500_000;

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

  const bodyRes = await readJsonBodyWithCap(req, MAX_PHOTO_JSON_BYTES);
  if (!bodyRes.ok) return bodyRes.response;

  const parsed = requestSchema.safeParse(bodyRes.data);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Valid image data is required' }, { status: 400 });
  }

  const imgCheck = validateBase64Image(parsed.data.imageBase64, parsed.data.mimeType);
  if (!imgCheck.ok) {
    return NextResponse.json({ error: imgCheck.error }, { status: imgCheck.status });
  }

  const lang = normalizeLang(parsed.data.lang);
  const trade = parsed.data.trade;

  try {
    const result = await generateJSON({
      parts: [
        buildPhotoAnalysisPrompt(trade, lang),
        { inlineData: { data: imgCheck.cleanBase64, mimeType: imgCheck.mimeType } },
      ],
      zodSchema: photoAnalysisSchema,
      fallback: () => getPhotoAnalysisFixture(trade, lang),
    });

    return NextResponse.json({ data: result.data, meta: result.meta });
  } catch {
    return NextResponse.json({
      data: getPhotoAnalysisFixture(trade, lang),
      meta: { fallback: true, reason: 'exception' },
    });
  }
}
