import { NextResponse } from 'next/server';
import { generateJSON } from '@/lib/ai/client';
import { getVoiceJobFixture } from '@/lib/ai/fixtures';
import { VOICE_JOB_PROMPT } from '@/lib/ai/prompts';
import { voiceJobSchema } from '@/lib/ai/schemas';
import { normalizeLang } from '@/lib/i18n';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { enforceMultipartCap, validateAudioFile } from '@/lib/upload-security';

const MAX_AUDIO_MULTIPART_BYTES = 2_500_000;

export async function POST(req: Request) {
  const ip = getClientIp(req.headers);
  const limit = checkRateLimit(`voice-job:${ip}`, 15, 60_000);
  if (!limit.allowed) {
    return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
  }

  const capErr = enforceMultipartCap(req, MAX_AUDIO_MULTIPART_BYTES);
  if (capErr) return capErr;

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json({ error: 'Invalid multipart form data' }, { status: 400 });
  }

  const audioCheck = validateAudioFile(formData.get('audio'));
  if (!audioCheck.ok) return audioCheck.response;

  const lang = normalizeLang(
    typeof formData.get('lang') === 'string' ? String(formData.get('lang')) : 'en'
  );

  try {
    const buf = await audioCheck.file.arrayBuffer();
    const base64Audio = Buffer.from(buf).toString('base64');

    const result = await generateJSON({
      parts: [
        VOICE_JOB_PROMPT,
        { inlineData: { data: base64Audio, mimeType: audioCheck.mimeType } },
      ],
      zodSchema: voiceJobSchema,
      fallback: () => getVoiceJobFixture(lang),
    });

    return NextResponse.json({ data: result.data, meta: result.meta });
  } catch {
    return NextResponse.json({
      data: getVoiceJobFixture(lang),
      meta: { fallback: true, reason: 'exception' },
    });
  }
}
