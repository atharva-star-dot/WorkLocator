import { describe, expect, it } from 'vitest';
import { computeResizedDimensions } from '@/lib/image';

describe('image compression utilities', () => {
  it('resizes landscape and portrait dimensions to at most 1280px preserving aspect ratio', () => {
    const land = computeResizedDimensions(2560, 1440, 1280);
    expect(land.width).toBe(1280);
    expect(land.height).toBe(720);

    const port = computeResizedDimensions(1000, 2000, 1280);
    expect(port.width).toBe(640);
    expect(port.height).toBe(1280);

    const small = computeResizedDimensions(800, 600, 1280);
    expect(small.width).toBe(800);
    expect(small.height).toBe(600);
  });
});
