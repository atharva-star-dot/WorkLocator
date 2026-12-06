import { NextResponse } from 'next/server';
import { generateJSON } from '@/lib/ai/client';
import { getVoiceJobFixture } from '@/lib/ai/fixtures';
import { VOICE_JOB_PROMPT } from '@/lib/ai/prompts';
import { voiceJobSchema } from '@/lib/ai/schemas';
import { normalizeLang } from '@/lib/i18n';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { MAX_AUDIO_BYTES } from '@/lib/validation';

export async function POST(req: Request) {
  const ip = getClientIp(req.headers);
  const limit = checkRateLimit(`voice-job:${ip}`, 15, 60_000);
  if (!limit.allowed) {
    return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
  }

  try {
    const formData = await req.formData();
    const audio = formData.get('audio');
    const lang = normalizeLang(
      typeof formData.get('lang') === 'string' ? String(formData.get('lang')) : 'en'
    );

    if (!(audio instanceof File) || audio.size === 0 || audio.size > MAX_AUDIO_BYTES) {
      return NextResponse.json({ error: 'Valid audio file under 2 MB required' }, { status: 400 });
    }

    const buf = await audio.arrayBuffer();
    const base64Audio = Buffer.from(buf).toString('base64');
    const mimeType = audio.type && audio.type.startsWith('audio/') ? audio.type : 'audio/webm';

    const result = await generateJSON({
      parts: [
        VOICE_JOB_PROMPT,
        { inlineData: { data: base64Audio, mimeType } },
      ],
      zodSchema: voiceJobSchema,
      fallback: () => getVoiceJobFixture(lang),
    });

    return NextResponse.json({ data: result.data, meta: result.meta });
  } catch {
    return NextResponse.json({
      data: getVoiceJobFixture('en'),
      meta: { fallback: true, reason: 'exception' },
    });
  }
}
