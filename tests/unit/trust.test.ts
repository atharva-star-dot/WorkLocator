import { describe, expect, it } from 'vitest';
import {
  computeProfileCompleteness,
  computeTrustScore,
  formatWorkerCode,
  WORKER_CODE_REGEX,
} from '@/lib/trust';

describe('trust score & worker code', () => {
  it('matches SQL recompute_trust formula and caps at 100', () => {
    const mid = computeTrustScore({
      verifiedJobsCount: 3,
      avgRating: 4.5,
      portfolioCount: 4,
      name: 'Ramesh',
      trade: 'plumber',
      skills: ['pipe fitting'],
      area: 'Kothrud',
      bioEn: 'Plumber bio',
    });
    // 3*12 + round(4.5*8)=36 + 4*3 + round(100*0.2)=20 => 36 + 36 + 12 + 20 = 104 -> capped at 100
    expect(mid.trustScore).toBe(100);

    const starter = computeTrustScore({
      verifiedJobsCount: 1,
      avgRating: 4,
      portfolioCount: 2,
      name: 'Ramesh',
      trade: 'plumber',
      skills: ['pipe'],
      area: null,
      bioEn: null,
    });
    // comp = 60 -> round(60*0.2)=12; 1*12 + 32 + 6 + 12 = 62
    expect(starter.completeness).toBe(60);
    expect(starter.trustScore).toBe(62);
  });

  it('computes profile completeness cleanly', () => {
    expect(
      computeProfileCompleteness({
        name: 'A',
        trade: 'plumber',
        skills: [],
        area: 'Baner',
        bioEn: null,
      })
    ).toBe(60);
  });

  it('formats worker codes matching WL-XX-0000 regex', () => {
    expect(formatWorkerCode(101, 'PN')).toBe('WL-PN-0101');
    expect(WORKER_CODE_REGEX.test(formatWorkerCode(101, 'PN'))).toBe(true);
    expect(WORKER_CODE_REGEX.test('WL-PN-12345')).toBe(true);
    expect(WORKER_CODE_REGEX.test('BAD-12')).toBe(false);
  });
});
