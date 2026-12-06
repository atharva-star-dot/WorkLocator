import { NextResponse } from 'next/server';
import { generateJSON } from '@/lib/ai/client';
import { getVoiceProfileFixture } from '@/lib/ai/fixtures';
import { VOICE_PROFILE_PROMPT } from '@/lib/ai/prompts';
import { voiceProfileSchema } from '@/lib/ai/schemas';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { MAX_AUDIO_BYTES } from '@/lib/validation';
import { normalizeLang } from '@/lib/i18n';

export async function POST(req: Request) {
  const ip = getClientIp(req.headers);
  const limit = checkRateLimit(`voice-profile:${ip}`, 15, 60_000);
  if (!limit.allowed) {
    return NextResponse.json({ error: 'Too many requests, please wait a minute.' }, { status: 429 });
  }

  try {
    const formData = await req.formData();
    const audio = formData.get('audio');
    const langParam = normalizeLang(typeof formData.get('lang') === 'string' ? String(formData.get('lang')) : 'hi');

    if (!(audio instanceof File)) {
      return NextResponse.json({ error: 'Audio file is required' }, { status: 400 });
    }
    if (audio.size === 0 || audio.size > MAX_AUDIO_BYTES) {
      return NextResponse.json({ error: 'Audio file must be under 2 MB' }, { status: 400 });
    }

    const arrayBuf = await audio.arrayBuffer();
    const base64Audio = Buffer.from(arrayBuf).toString('base64');
    const mimeType = audio.type && audio.type.startsWith('audio/') ? audio.type : 'audio/webm';

    const result = await generateJSON({
      parts: [
        VOICE_PROFILE_PROMPT,
        { inlineData: { data: base64Audio, mimeType } },
      ],
      zodSchema: voiceProfileSchema,
      fallback: () => getVoiceProfileFixture(langParam),
    });

    return NextResponse.json({
      data: result.data,
      meta: result.meta,
    });
  } catch {
    const fallbackLang = normalizeLang('hi');
    return NextResponse.json({
      data: getVoiceProfileFixture(fallbackLang),
      meta: { fallback: true, reason: 'exception' },
    });
  }
}
