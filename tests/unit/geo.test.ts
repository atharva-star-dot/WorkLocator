import { describe, expect, it } from 'vitest';
import { findPuneArea, haversineKm } from '@/lib/geo';

describe('geo utilities', () => {
  it('computes known Kothrud to Hadapsar distance accurately (~10-14 km)', () => {
    const kothrud = findPuneArea('Kothrud')!;
    const hadapsar = findPuneArea('Hadapsar')!;
    const dist = haversineKm(kothrud.lat, kothrud.lng, hadapsar.lat, hadapsar.lng);
    expect(dist).toBeGreaterThan(10);
    expect(dist).toBeLessThan(14);
  });

  it('returns 0 for identical coordinates', () => {
    expect(haversineKm(18.52, 73.85, 18.52, 73.85)).toBe(0);
  });
});
