'use client';

import Image from 'next/image';
import Link from 'next/link';
import { Briefcase, CheckCircle2, MapPin, Star } from 'lucide-react';
import type { Worker } from '@/lib/db/types';
import { translateAvailability, translateTrade } from '@/lib/i18n';
import { DistanceTag } from './DistanceTag';
import { useT } from './LanguageProvider';
import { SkillChips } from './SkillChips';
import { TrustBadge } from './TrustBadge';

export function WorkerCard({
  worker,
  compareSelected = false,
  onToggleCompare,
}: {
  worker: Worker;
  compareSelected?: boolean;
  onToggleCompare?: (worker: Worker) => void;
}) {
  const { t } = useT();
  const initials = worker.name
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();

  return (
    <article className="rounded-2xl border border-line bg-surface p-4 shadow-sm transition-shadow hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          {worker.photo_url ? (
            <Image
              src={worker.photo_url}
              alt={worker.name}
              width={56}
              height={56}
              className="h-14 w-14 shrink-0 rounded-2xl object-cover"
            />
          ) : (
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-brand-teal text-lg font-bold text-white">
              {initials || 'WL'}
            </div>
          )}

          <div>
            <Link
              href={`/w/${worker.worker_code}`}
              className="text-lg font-bold text-ink hover:text-brand-teal hover:underline"
            >
              {worker.name}
            </Link>
            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs font-medium text-muted">
              <span className="inline-flex items-center gap-1 font-semibold text-brand-teal">
                <Briefcase className="h-3.5 w-3.5" aria-hidden="true" />
                {translateTrade(t, worker.trade)}
              </span>
              {worker.area ? (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  {worker.area}
                </span>
              ) : null}
              <span>
                • {worker.years_experience} {t.yearsExpShort}
              </span>
            </div>
          </div>
        </div>

        <TrustBadge score={worker.trust_score} verifiedJobs={worker.verified_jobs} compact />
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span
          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
            worker.availability === 'available'
              ? 'bg-green-50 text-success'
              : 'bg-gray-100 text-muted'
          }`}
        >
          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
          {translateAvailability(t, worker.availability)}
        </span>

        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800">
          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" aria-hidden="true" />
          {worker.avg_rating > 0 ? worker.avg_rating.toFixed(1) : 'New'} ({worker.verified_jobs}{' '}
          {t.verifiedJobs})
        </span>

        <DistanceTag distanceKm={worker.distance_km} />
      </div>

      {worker.skills.length > 0 ? (
        <div className="mt-3">
          <SkillChips skills={worker.skills} max={4} />
        </div>
      ) : null}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
        <span className="font-mono text-xs font-semibold text-muted">{worker.worker_code}</span>
        <div className="flex items-center gap-2">
          {onToggleCompare ? (
            <button
              type="button"
              onClick={() => onToggleCompare(worker)}
              aria-pressed={compareSelected}
              className={`min-h-[44px] rounded-xl border px-3 text-xs font-semibold transition-colors ${
                compareSelected
                  ? 'border-brand-teal bg-teal-50 text-brand-teal'
                  : 'border-line bg-surface text-ink hover:bg-canvas'
              }`}
            >
              {t.compareBtn}
            </button>
          ) : null}
          <Link
            href={`/w/${worker.worker_code}`}
            className="inline-flex min-h-[44px] items-center rounded-xl bg-brand-teal px-4 text-sm font-semibold text-white hover:bg-brand-teal-dark"
          >
            {t.viewPublicProfile}
          </Link>
        </div>
      </div>
    </article>
  );
}
