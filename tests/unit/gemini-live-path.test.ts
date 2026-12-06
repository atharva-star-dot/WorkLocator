import { afterEach, describe, expect, it, vi } from 'vitest';

const generateContentMock = vi.fn();

vi.mock('@google/genai', () => ({
  GoogleGenAI: vi.fn(() => ({
    models: {
      generateContent: generateContentMock,
    },
  })),
}));

import { generateJSON, getGeminiClient } from '@/lib/ai/client';
import { getVoiceProfileFixture } from '@/lib/ai/fixtures';
import { voiceProfileSchema } from '@/lib/ai/schemas';

describe('Gemini live API path when GEMINI_MOCK=false', () => {
  const origMock = process.env.GEMINI_MOCK;
  const origKey = process.env.GEMINI_API_KEY;

  afterEach(() => {
    process.env.GEMINI_MOCK = origMock;
    process.env.GEMINI_API_KEY = origKey;
    generateContentMock.mockReset();
  });

  it('invokes @google/genai models.generateContent and returns meta.fallback=false', async () => {
    process.env.GEMINI_MOCK = 'false';
    process.env.GEMINI_API_KEY = 'test-live-key';

    generateContentMock.mockResolvedValueOnce({
      text: '```json\n{"name":"Suresh","trade":"electrician","skills":["wiring"],"years_experience":6,"area":"Baner","availability":"available","language":"en","bio_local":"Electrician","bio_en":"Electrician in Baner."}\n```',
    });

    expect(getGeminiClient()).not.toBeNull();

    const res = await generateJSON({
      parts: ['hello'],
      zodSchema: voiceProfileSchema,
      fallback: () => getVoiceProfileFixture('en'),
    });

    expect(generateContentMock).toHaveBeenCalledTimes(1);
    expect(res.meta.fallback).toBe(false);
    expect(res.data.name).toBe('Suresh');
    expect(res.data.trade).toBe('electrician');
  });
});
