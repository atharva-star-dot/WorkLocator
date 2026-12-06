'use client';

import { X } from 'lucide-react';
import { useT } from './LanguageProvider';
import { Button } from './ui/Button';

export interface FilterValues {
  radiusKm: number;
  minExp: number;
  availableOnly: boolean;
  sort: 'distance' | 'trust' | 'rating';
}

export function FilterSheet({
  open,
  values,
  hasLocation,
  onClose,
  onChange,
  onReset,
}: {
  open: boolean;
  values: FilterValues;
  hasLocation: boolean;
  onClose: () => void;
  onChange: (next: FilterValues) => void;
  onReset: () => void;
}) {
  const { t } = useT();
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.filtersBtn}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center"
    >
      <div className="w-full max-w-md rounded-t-2xl bg-surface p-5 shadow-xl sm:rounded-2xl space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-ink">{t.filtersBtn}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close filters"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-line hover:bg-canvas"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div>
          <label htmlFor="filter-radius" className="block text-sm font-semibold text-ink">
            {t.radiusLabel}: {values.radiusKm} km
          </label>
          <div className="mt-2 grid grid-cols-5 gap-2">
            {[1, 3, 5, 10, 25].map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => onChange({ ...values, radiusKm: r })}
                className={`min-h-[44px] rounded-xl border text-sm font-bold ${
                  values.radiusKm === r
                    ? 'border-brand-teal bg-brand-teal text-white'
                    : 'border-line bg-canvas text-ink'
                }`}
              >
                {r}km
              </button>
            ))}
          </div>
        </div>

        <div>
          <label htmlFor="filter-min-exp" className="block text-sm font-semibold text-ink">
            {t.minExpLabel}
          </label>
          <select
            id="filter-min-exp"
            value={values.minExp}
            onChange={(e) => onChange({ ...values, minExp: Number(e.target.value) })}
            className="mt-1 min-h-[48px] w-full rounded-xl border border-line bg-white px-3 text-base"
          >
            <option value={0}>Any (0+ yrs)</option>
            <option value={2}>2+ yrs</option>
            <option value={5}>5+ yrs</option>
            <option value={10}>10+ yrs</option>
          </select>
        </div>

        <div>
          <label htmlFor="filter-sort" className="block text-sm font-semibold text-ink">
            {t.sortLabel}
          </label>
          <select
            id="filter-sort"
            value={values.sort}
            onChange={(e) =>
              onChange({
                ...values,
                sort: e.target.value as FilterValues['sort'],
              })
            }
            className="mt-1 min-h-[48px] w-full rounded-xl border border-line bg-white px-3 text-base"
          >
            {hasLocation ? <option value="distance">{t.sortDistance}</option> : null}
            <option value="trust">{t.sortTrust}</option>
            <option value="rating">{t.sortRating}</option>
          </select>
        </div>

        <label className="flex min-h-[48px] items-center gap-2.5 text-sm font-semibold text-ink">
          <input
            type="checkbox"
            checked={values.availableOnly}
            onChange={(e) => onChange({ ...values, availableOnly: e.target.checked })}
            className="h-5 w-5 rounded border-line text-brand-teal"
          />
          <span>{t.onlyAvailableLabel}</span>
        </label>

        <div className="grid grid-cols-2 gap-3 pt-2">
          <Button type="button" variant="secondary" size="md" onClick={onReset}>
            {t.clearFilters}
          </Button>
          <Button type="button" variant="teal" size="md" onClick={onClose}>
            {t.applyFilters}
          </Button>
        </div>
      </div>
    </div>
  );
}
