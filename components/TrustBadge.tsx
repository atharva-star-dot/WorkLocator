'use client';

import { ShieldCheck } from 'lucide-react';
import { useT } from './LanguageProvider';

export function TrustBadge({
  score,
  verifiedJobs,
  compact = false,
}: {
  score: number;
  verifiedJobs: number;
  compact?: boolean;
}) {
  const { t } = useT();
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const radius = 16;
  const circ = 2 * Math.PI * radius;
  const dashOffset = circ - (clamped / 100) * circ;

  return (
    <div className="inline-flex items-center gap-2 rounded-2xl border border-teal-200 bg-teal-50/70 px-3 py-1.5">
      <div className="relative flex h-10 w-10 items-center justify-center">
        <svg className="h-10 w-10 -rotate-90" viewBox="0 0 40 40" aria-hidden="true">
          <circle
            cx="20"
            cy="20"
            r={radius}
            fill="none"
            stroke="#CCFBF1"
            strokeWidth="4"
          />
          <circle
            cx="20"
            cy="20"
            r={radius}
            fill="none"
            stroke="#0F766E"
            strokeWidth="4"
            strokeDasharray={circ}
            strokeDashoffset={dashOffset}
            strokeLinecap="round"
          />
        </svg>
        <span className="absolute text-xs font-bold text-brand-teal">{clamped}</span>
      </div>
      <div className="text-left">
        <div className="flex items-center gap-1 text-xs font-bold text-brand-teal">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{t.trustScore}</span>
        </div>
        {!compact ? (
          <div className="text-xs font-medium text-ink">
            {verifiedJobs} {t.verifiedJobs}
          </div>
        ) : null}
      </div>
    </div>
  );
}
