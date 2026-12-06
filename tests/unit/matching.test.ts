import { describe, expect, it } from 'vitest';
import { deterministicMatchScore, getMatchWorkersFixture } from '@/lib/ai/fixtures';

describe('deterministic worker matching fallback', () => {
  it('ranks skill-matched nearby trusted workers ahead of distant unmatched workers', () => {
    const strongCandidate = {
      worker_id: 'w1',
      name: 'Ramesh',
      trade: 'plumber',
      skills: ['pipe fitting', 'tap repair', 'leakage'],
      years_experience: 12,
      trust_score: 90,
      verified_jobs: 4,
      avg_rating: 4.8,
      distance_km: 1.5,
    };
    const weakCandidate = {
      worker_id: 'w2',
      name: 'Other',
      trade: 'painter',
      skills: ['wall putty'],
      years_experience: 2,
      trust_score: 25,
      verified_jobs: 0,
      avg_rating: 0,
      distance_km: 20,
    };

    const s1 = deterministicMatchScore('pipe fitting and tap leakage repair', 'plumber', strongCandidate);
    const s2 = deterministicMatchScore('pipe fitting and tap leakage repair', 'plumber', weakCandidate);
    expect(s1).toBeGreaterThan(s2);

    const ranked = getMatchWorkersFixture(
      'pipe fitting and tap leakage repair',
      'plumber',
      [weakCandidate, strongCandidate],
      'en'
    );
    expect(ranked[0].worker_id).toBe('w1');
    expect(ranked[0].reason.length).toBeGreaterThan(5);
  });
});
