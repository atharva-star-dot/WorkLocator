'use client';

import { useState } from 'react';
import Image from 'next/image';
import { X } from 'lucide-react';
import type { PortfolioItem } from '@/lib/db/types';
import { BeforeAfterSlider } from './BeforeAfterSlider';
import { useT } from './LanguageProvider';
import { SkillChips } from './SkillChips';

export function PortfolioGrid({ items }: { items: PortfolioItem[] }) {
  const { t } = useT();
  const [selected, setSelected] = useState<PortfolioItem | null>(null);

  if (items.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-line bg-surface p-6 text-center text-sm text-muted">
        {t.noPortfolioYet}
      </div>
    );
  }

  return (
    <>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setSelected(item)}
            className="group overflow-hidden rounded-2xl border border-line bg-surface text-left shadow-sm transition-shadow hover:shadow-md focus:outline-none focus:ring-2 focus:ring-brand-teal"
          >
            <div className="relative aspect-[3/2] w-full bg-gray-100">
              <Image
                src={item.after_url}
                alt={item.description || item.title}
                fill
                className="object-cover transition-transform group-hover:scale-[1.02]"
              />
              {item.before_url ? (
                <span className="absolute bottom-2 right-2 rounded-full bg-brand-teal px-2.5 py-0.5 text-xs font-bold text-white">
                  Before / After
                </span>
              ) : null}
            </div>
            <div className="p-3.5 space-y-2">
              <div className="font-bold text-ink">{item.title}</div>
              <p className="line-clamp-2 text-xs text-muted">{item.description}</p>
              {item.skill_tags.length > 0 ? <SkillChips skills={item.skill_tags} max={3} /> : null}
            </div>
          </button>
        ))}
      </div>

      {selected ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selected.title}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
        >
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-surface p-5 shadow-xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold text-ink">{selected.title}</h3>
                <p className="text-xs font-semibold uppercase tracking-wide text-brand-teal">
                  {selected.category}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close modal"
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-line hover:bg-canvas"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {selected.before_url ? (
              <BeforeAfterSlider
                beforeUrl={selected.before_url}
                afterUrl={selected.after_url}
                alt={selected.description || selected.title}
              />
            ) : (
              <div className="relative aspect-[3/2] w-full overflow-hidden rounded-2xl bg-gray-100">
                <Image
                  src={selected.after_url}
                  alt={selected.description || selected.title}
                  fill
                  className="object-cover"
                />
              </div>
            )}

            <p className="text-sm text-ink">{selected.description}</p>
            {selected.quality_note ? (
              <p className="rounded-xl bg-teal-50 px-3 py-2 text-xs font-medium text-brand-teal-dark">
                {selected.quality_note}
              </p>
            ) : null}
            <SkillChips skills={selected.skill_tags} max={10} />
          </div>
        </div>
      ) : null}
    </>
  );
}
