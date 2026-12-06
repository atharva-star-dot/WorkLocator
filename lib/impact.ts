export function computeAvgOnboardingSec(
  events: Array<{ type: string; duration_ms: number | null }>
): number | null {
  const durationsSec = events
    .filter(
      (e) =>
        e.type === 'onboarding_completed' &&
        typeof e.duration_ms === 'number' &&
        Number.isFinite(e.duration_ms) &&
        e.duration_ms > 0
    )
    .map((e) => (e.duration_ms as number) / 1000);

  if (durationsSec.length === 0) return null;
  return Math.round(durationsSec.reduce((sum, sec) => sum + sec, 0) / durationsSec.length);
}

export function computeAvgRating(
  verifications: Array<{ status?: string; rating: number | null }>
): number | null {
  const ratings = verifications
    .filter(
      (v) =>
        (v.status === undefined || v.status === 'confirmed') &&
        typeof v.rating === 'number' &&
        Number.isFinite(v.rating) &&
        v.rating > 0
    )
    .map((v) => v.rating as number);

  if (ratings.length === 0) return null;
  return Number((ratings.reduce((sum, r) => sum + r, 0) / ratings.length).toFixed(2));
}

export function formatAvgRating(avgRating: number | null | undefined): string {
  if (typeof avgRating !== 'number' || !Number.isFinite(avgRating) || avgRating <= 0) {
    return '—';
  }
  return `${avgRating} ★`;
}

export function formatAvgOnboardingSec(avgOnboardingSec: number | null | undefined): string {
  if (
    typeof avgOnboardingSec !== 'number' ||
    !Number.isFinite(avgOnboardingSec) ||
    avgOnboardingSec <= 0
  ) {
    return '—';
  }
  return `${avgOnboardingSec}s`;
}
