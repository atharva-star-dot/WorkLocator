import { NextResponse } from 'next/server';
import { z } from 'zod';
import { generateJSON } from '@/lib/ai/client';
import {
  getMatchWorkersFixture,
  type MatchCandidateSummary,
} from '@/lib/ai/fixtures';
import { buildMatchWorkersPrompt } from '@/lib/ai/prompts';
import { workerMatchesSchema } from '@/lib/ai/schemas';
import { listWorkers, logEvent } from '@/lib/db';
import { normalizeLang } from '@/lib/i18n';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { readJsonBodyWithCap } from '@/lib/upload-security';

const requestSchema = z.object({
  job_id: z.string().optional().nullable(),
  description: z.string().trim().min(3).max(2000),
  trade: z.string().optional().nullable(),
  lat: z.number().optional().nullable(),
  lng: z.number().optional().nullable(),
  lang: z.string().default('en'),
});

export async function POST(req: Request) {
  const ip = getClientIp(req.headers);
  const limit = checkRateLimit(`match-workers:${ip}`, 20, 60_000);
  if (!limit.allowed) {
    return NextResponse.json({ error: 'Too many requests, please wait.' }, { status: 429 });
  }

  try {
    const bodyRes = await readJsonBodyWithCap(req, 32_768);
    if (!bodyRes.ok) return bodyRes.response;
    const parsed = requestSchema.safeParse(bodyRes.data);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Job description is required' }, { status: 400 });
    }

    const { description, trade, lat, lng } = parsed.data;
    const lang = normalizeLang(parsed.data.lang);

    let candidates = await listWorkers({
      trade: trade && trade !== 'all' ? trade : undefined,
      lat: typeof lat === 'number' ? lat : undefined,
      lng: typeof lng === 'number' ? lng : undefined,
      radiusKm: 15,
      sort: typeof lat === 'number' ? 'distance' : 'trust',
    });

    if (candidates.length < 5) {
      const broad = await listWorkers({
        lat: typeof lat === 'number' ? lat : undefined,
        lng: typeof lng === 'number' ? lng : undefined,
        radiusKm: 25,
        sort: 'trust',
      });
      const seen = new Set(candidates.map((c) => c.id));
      for (const w of broad) {
        if (!seen.has(w.id)) candidates.push(w);
      }
    }

    if (candidates.length === 0) {
      candidates = await listWorkers({ sort: 'trust' });
    }

    const topCandidates = candidates.slice(0, 15);
    const summaries: MatchCandidateSummary[] = topCandidates.map((w) => ({
      worker_id: w.id,
      name: w.name,
      trade: w.trade,
      skills: w.skills,
      years_experience: w.years_experience,
      trust_score: w.trust_score,
      verified_jobs: w.verified_jobs,
      avg_rating: w.avg_rating,
      distance_km: w.distance_km,
    }));

    const aiRes = await generateJSON({
      parts: [buildMatchWorkersPrompt(description, lang, JSON.stringify(summaries))],
      zodSchema: workerMatchesSchema,
      fallback: () => ({
        matches: getMatchWorkersFixture(description, trade, summaries, lang),
      }),
    });

    const candidateMap = new Map(topCandidates.map((w) => [w.id, w]));
    const validMatches = aiRes.data.matches.filter((m) => candidateMap.has(m.worker_id));

    const fallbackList = getMatchWorkersFixture(description, trade, summaries, lang);
    const mergedIds = new Set(validMatches.map((m) => m.worker_id));
    for (const f of fallbackList) {
      if (validMatches.length >= 5) break;
      if (!mergedIds.has(f.worker_id)) {
        validMatches.push(f);
        mergedIds.add(f.worker_id);
      }
    }

    const enriched = validMatches.slice(0, 5).map((m) => {
      const w = candidateMap.get(m.worker_id)!;
      return {
        worker_id: w.id,
        worker_code: w.worker_code,
        name: w.name,
        trade: w.trade,
        area: w.area,
        trust_score: w.trust_score,
        verified_jobs: w.verified_jobs,
        avg_rating: w.avg_rating,
        years_experience: w.years_experience,
        skills: w.skills,
        phone: null,
        show_phone: w.show_phone,
        photo_url: w.photo_url,
        distance_km: w.distance_km,
        score: Math.round(m.score),
        reason: m.reason,
      };
    });

    await logEvent({
      type: 'match_run',
      meta: { job_id: parsed.data.job_id ?? null, count: enriched.length },
    });

    return NextResponse.json({
      matches: enriched,
      meta: aiRes.meta,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Matching failed' },
      { status: 500 }
    );
  }
}
