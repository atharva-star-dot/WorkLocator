import { afterEach, describe, expect, it } from 'vitest';
import { generateJSON } from '@/lib/ai/client';
import { getVoiceProfileFixture } from '@/lib/ai/fixtures';
import { photoAnalysisSchema, voiceProfileSchema, workerMatchesSchema } from '@/lib/ai/schemas';

describe('AI schemas and generateJSON fallback', () => {
  const origMock = process.env.GEMINI_MOCK;
  const origKey = process.env.GEMINI_API_KEY;

  afterEach(() => {
    process.env.GEMINI_MOCK = origMock;
    process.env.GEMINI_API_KEY = origKey;
  });

  it('validates valid AI output and rejects malformed payloads', () => {
    expect(voiceProfileSchema.safeParse(getVoiceProfileFixture('hi')).success).toBe(true);
    expect(voiceProfileSchema.safeParse({ trade: 'invalid_trade' }).success).toBe(false);
    expect(
      photoAnalysisSchema.safeParse({
        title: 'Pipe job',
        category: 'Plumbing',
        skill_tags: ['cpvc'],
        description: 'Neat fitting.',
      }).success
    ).toBe(true);
    expect(photoAnalysisSchema.safeParse({ title: '' }).success).toBe(false);
    expect(
      workerMatchesSchema.safeParse({
        matches: [{ worker_id: 'w1', score: 90, reason: 'Nearby expert' }],
      }).success
    ).toBe(true);
  });

  it('returns fixture when GEMINI_MOCK=true or key missing', async () => {
    process.env.GEMINI_MOCK = 'true';
    const res = await generateJSON({
      parts: ['test'],
      zodSchema: voiceProfileSchema,
      fallback: () => getVoiceProfileFixture('en'),
    });
    expect(res.meta.fallback).toBe(true);
    expect(res.data.trade).toBe('plumber');

    process.env.GEMINI_MOCK = 'false';
    delete process.env.GEMINI_API_KEY;
    const res2 = await generateJSON({
      parts: ['test'],
      zodSchema: voiceProfileSchema,
      fallback: () => getVoiceProfileFixture('mr'),
    });
    expect(res2.meta.fallback).toBe(true);
    expect(res2.data.language).toBe('mr');
  });
});
