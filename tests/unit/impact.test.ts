import { describe, expect, it } from 'vitest';
import {
  computeAvgOnboardingSec,
  computeAvgRating,
  formatAvgOnboardingSec,
  formatAvgRating,
} from '@/lib/impact';

describe('impact stats real calculations and empty-state formatting', () => {
  it('returns null and formats as "—" when there are no ratings or onboarding events', () => {
    const emptyRating = computeAvgRating([]);
    const unratedOnly = computeAvgRating([
      { status: 'pending', rating: 5 },
      { status: 'confirmed', rating: null },
    ]);
    const emptyOnboarding = computeAvgOnboardingSec([]);
    const nonOnboardingOnly = computeAvgOnboardingSec([
      { type: 'job_posted', duration_ms: 45_000 },
      { type: 'onboarding_completed', duration_ms: null },
      { type: 'onboarding_completed', duration_ms: 0 },
    ]);

    expect(emptyRating).toBeNull();
    expect(unratedOnly).toBeNull();
    expect(emptyOnboarding).toBeNull();
    expect(nonOnboardingOnly).toBeNull();

    expect(formatAvgRating(emptyRating)).toBe('—');
    expect(formatAvgRating(0)).toBe('—');
    expect(formatAvgRating(undefined)).toBe('—');

    expect(formatAvgOnboardingSec(emptyOnboarding)).toBe('—');
    expect(formatAvgOnboardingSec(0)).toBe('—');
    expect(formatAvgOnboardingSec(undefined)).toBe('—');
  });

  it('computes averages from real confirmed ratings and onboarding_completed durations', () => {
    const avgRating = computeAvgRating([
      { status: 'confirmed', rating: 5 },
      { status: 'confirmed', rating: 4 },
      { status: 'pending', rating: 1 },
    ]);
    const avgSec = computeAvgOnboardingSec([
      { type: 'onboarding_completed', duration_ms: 60_000 },
      { type: 'onboarding_completed', duration_ms: 90_000 },
      { type: 'match_run', duration_ms: 5_000 },
    ]);

    expect(avgRating).toBe(4.5);
    expect(avgSec).toBe(75);
    expect(formatAvgRating(avgRating)).toBe('4.5 ★');
    expect(formatAvgOnboardingSec(avgSec)).toBe('75s');
  });
});
