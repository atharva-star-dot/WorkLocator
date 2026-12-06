'use client';

import { useState } from 'react';
import Image from 'next/image';

export function BeforeAfterSlider({
  beforeUrl,
  afterUrl,
  alt,
}: {
  beforeUrl: string;
  afterUrl: string;
  alt: string;
}) {
  const [split, setSplit] = useState(50);

  return (
    <div className="space-y-2">
      <div className="relative aspect-[3/2] w-full overflow-hidden rounded-2xl border border-line bg-gray-100">
        <Image src={afterUrl} alt={`${alt} (After)`} fill className="object-cover" />
        <div
          className="absolute inset-0 overflow-hidden"
          style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }}
        >
          <Image src={beforeUrl} alt={`${alt} (Before)`} fill className="object-cover" />
        </div>

        <div
          className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow"
          style={{ left: `${split}%` }}
        />
        <span className="absolute left-2 top-2 rounded-full bg-black/70 px-2.5 py-0.5 text-xs font-bold text-white">
          Before
        </span>
        <span className="absolute right-2 top-2 rounded-full bg-brand-teal/90 px-2.5 py-0.5 text-xs font-bold text-white">
          After
        </span>
      </div>

      <label className="flex items-center gap-3 text-xs font-medium text-muted">
        <span>Before / After</span>
        <input
          type="range"
          min={5}
          max={95}
          value={split}
          aria-label="Compare before and after photo"
          onChange={(e) => setSplit(Number(e.target.value))}
          className="w-full accent-brand-teal"
        />
      </label>
    </div>
  );
}
