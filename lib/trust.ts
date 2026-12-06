export interface TrustInput {
  verifiedJobsCount: number;
  avgRating: number;
  portfolioCount: number;
  name?: string | null;
  trade?: string | null;
  skills?: string[] | null;
  area?: string | null;
  bioEn?: string | null;
}

export function computeProfileCompleteness(input: Pick<TrustInput, 'name' | 'trade' | 'skills' | 'area' | 'bioEn'>): number {
  let comp = 0;
  if (input.name && input.name.trim().length > 0) comp += 20;
  if (input.trade && input.trade.trim().length > 0) comp += 20;
  if (input.skills && input.skills.length > 0) comp += 20;
  if (input.area && input.area.trim().length > 0) comp += 20;
  if (input.bioEn && input.bioEn.trim().length > 0) comp += 20;
  return comp;
}

/**
 * Pure TypeScript mirror of SQL `recompute_trust(p_worker)` formula:
 * least(100, v_jobs*12 + round(v_avg*8) + v_port*3 + round(v_comp*0.2))
 */
export function computeTrustScore(input: TrustInput): {
  trustScore: number;
  verifiedJobs: number;
  avgRating: number;
  completeness: number;
} {
  const completeness = computeProfileCompleteness(input);
  const vJobs = Math.max(0, Math.floor(input.verifiedJobsCount));
  const vAvg = vJobs > 0 ? Math.max(0, Math.min(5, input.avgRating)) : 0;
  const vPort = Math.max(0, Math.floor(input.portfolioCount));

  const rawScore =
    vJobs * 12 +
    Math.round(vAvg * 8) +
    vPort * 3 +
    Math.round(completeness * 0.2);

  return {
    trustScore: Math.min(100, Math.max(0, rawScore)),
    verifiedJobs: vJobs,
    avgRating: Number(vAvg.toFixed(2)),
    completeness,
  };
}

export const WORKER_CODE_REGEX = /^WL-[A-Z]{2}-\d{4,}$/;

export function formatWorkerCode(seq: number, cityCode = 'PN'): string {
  const safeCode = cityCode.toUpperCase().slice(0, 2).padEnd(2, 'X');
  return `WL-${safeCode}-${String(seq).padStart(4, '0')}`;
}
