'use client';

import { Star } from 'lucide-react';

export function StarRating({
  value,
  onChange,
  size = 'md',
}: {
  value: number;
  onChange?: (rating: number) => void;
  size?: 'sm' | 'md' | 'lg';
}) {
  const starSize = size === 'sm' ? 'h-4 w-4' : size === 'lg' ? 'h-7 w-7' : 'h-5 w-5';

  if (!onChange) {
    return (
      <div className="inline-flex items-center gap-1" aria-label={`Rated ${value} out of 5`}>
        {[1, 2, 3, 4, 5].map((n) => (
          <Star
            key={n}
            className={`${starSize} ${
              n <= Math.round(value) ? 'fill-amber-400 text-amber-500' : 'text-gray-300'
            }`}
            aria-hidden="true"
          />
        ))}
        <span className="ml-1 text-sm font-semibold text-ink">{value > 0 ? value.toFixed(1) : '—'}</span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2" role="radiogroup" aria-label="Star rating">
      {[1, 2, 3, 4, 5].map((n) => {
        const active = n <= value;
        return (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={value === n}
            aria-label={`${n} star${n > 1 ? 's' : ''}`}
            onClick={() => onChange(n)}
            className="flex min-h-[48px] min-w-[48px] items-center justify-center rounded-xl border border-line bg-surface hover:bg-amber-50 focus:outline-none focus:ring-2 focus:ring-brand-teal"
          >
            <Star
              className={`${starSize} ${
                active ? 'fill-amber-400 text-amber-500' : 'text-gray-300'
              }`}
              aria-hidden="true"
            />
          </button>
        );
      })}
    </div>
  );
}
