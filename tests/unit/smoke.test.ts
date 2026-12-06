import { describe, expect, it } from 'vitest';
import { computeTrustScore } from '@/lib/trust';

describe('Phase 1 smoke', () => {
  it('computes initial completeness score accurately', () => {
    const result = computeTrustScore({
      verifiedJobsCount: 0,
      avgRating: 0,
      portfolioCount: 0,
      name: 'Ramesh',
      trade: 'plumber',
      skills: ['pipe fitting'],
      area: 'Kothrud',
      bioEn: 'Experienced plumber.',
    });
    expect(result.trustScore).toBe(20);
  });
});
