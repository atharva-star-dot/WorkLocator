'use client';

import { MapPin } from 'lucide-react';
import { useT } from './LanguageProvider';

export function DistanceTag({ distanceKm }: { distanceKm?: number }) {
  const { t } = useT();
  if (typeof distanceKm !== 'number' || !Number.isFinite(distanceKm)) return null;

  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-orange-50 px-2.5 py-1 text-xs font-semibold text-brand-saffron-dark">
      <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
      <span>
        {distanceKm.toFixed(1)} {t.kmAway}
      </span>
    </span>
  );
}
