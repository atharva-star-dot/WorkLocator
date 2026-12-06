import { GoogleGenAI } from '@google/genai';
import type { ZodType } from 'zod';

let cachedClient: GoogleGenAI | null = null;

function isMockEnabled(): boolean {
  return process.env.GEMINI_MOCK?.trim().toLowerCase() === 'true';
}

export function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || isMockEnabled()) {
    return null;
  }
  if (!cachedClient) {
    cachedClient = new GoogleGenAI({ apiKey });
  }
  return cachedClient;
}

export interface GenerateJSONOptions<T> {
  parts: Array<string | { inlineData: { data: string; mimeType: string } }>;
  responseSchema?: Record<string, unknown>;
  zodSchema: ZodType<T>;
  fallback: () => T;
  timeoutMs?: number;
}

export async function generateJSON<T>(
  opts: GenerateJSONOptions<T>
): Promise<{ data: T; meta: { fallback: boolean; reason?: string } }> {
  if (isMockEnabled()) {
    return { data: opts.fallback(), meta: { fallback: true, reason: 'mock_enabled' } };
  }

  const client = getGeminiClient();
  if (!client) {
    return { data: opts.fallback(), meta: { fallback: true, reason: 'missing_api_key' } };
  }

  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
  const timeoutMs = opts.timeoutMs ?? 25_000;

  for (let attempt = 0; attempt < 2; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await Promise.race([
        client.models.generateContent({
          model,
          contents: [{ role: 'user', parts: opts.parts.map((p) => (typeof p === 'string' ? { text: p } : p)) }],
          config: {
            responseMimeType: 'application/json',
            ...(opts.responseSchema ? { responseSchema: opts.responseSchema } : {}),
            abortSignal: controller.signal,
          },
        }),
        new Promise<never>((_, reject) => {
          controller.signal.addEventListener('abort', () => reject(new Error('Gemini timeout')));
        }),
      ]);

      clearTimeout(timer);

      const rawText = response.text;
      if (!rawText) throw new Error('Empty Gemini response');
      const cleanedText = rawText
        .replace(/^```(?:json)?\s*/i, '')
        .replace(/\s*```$/, '')
        .trim();
      const parsedJson = JSON.parse(cleanedText);
      const validated = opts.zodSchema.safeParse(parsedJson);
      if (validated.success) {
        return { data: validated.data, meta: { fallback: false } };
      }
      throw new Error('Zod validation failed');
    } catch {
      clearTimeout(timer);
      if (attempt === 1) {
        return { data: opts.fallback(), meta: { fallback: true, reason: 'gemini_failed' } };
      }
    }
  }

  return { data: opts.fallback(), meta: { fallback: true, reason: 'gemini_failed' } };
}
