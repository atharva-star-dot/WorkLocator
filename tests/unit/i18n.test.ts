import { describe, expect, it } from 'vitest';
import { dictionaries } from '@/lib/i18n';

describe('i18n dictionary parity', () => {
  it('ensures en, hi, and mr have identical key sets and non-empty strings', () => {
    const enKeys = Object.keys(dictionaries.en).sort();
    const hiKeys = Object.keys(dictionaries.hi).sort();
    const mrKeys = Object.keys(dictionaries.mr).sort();

    expect(hiKeys).toEqual(enKeys);
    expect(mrKeys).toEqual(enKeys);

    for (const key of enKeys) {
      expect(dictionaries.en[key as keyof typeof dictionaries.en].trim().length).toBeGreaterThan(0);
      expect(dictionaries.hi[key as keyof typeof dictionaries.hi].trim().length).toBeGreaterThan(0);
      expect(dictionaries.mr[key as keyof typeof dictionaries.mr].trim().length).toBeGreaterThan(0);
    }
  });
});
