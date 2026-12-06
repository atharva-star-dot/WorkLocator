'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Briefcase, Calendar, CheckCircle2, IndianRupee, MapPin, PlusCircle } from 'lucide-react';
import type { Job } from '@/lib/db/types';
import { translateTrade } from '@/lib/i18n';
import { TRADES } from '@/lib/validation';
import { useT } from './LanguageProvider';
import { Button } from './ui/Button';
import { EmptyState } from './ui/EmptyState';
import { useToast } from './ui/Toast';

export function JobsListClient({
  initialJobs,
  appliedJobIds,
  isWorkerLoggedIn,
}: {
  initialJobs: Job[];
  appliedJobIds: string[];
  isWorkerLoggedIn: boolean;
}) {
  const { t } = useT();
  const { showToast } = useToast();
  const [trade, setTrade] = useState('all');
  const [applied, setApplied] = useState<Set<string>>(() => new Set(appliedJobIds));
  const [submittingId, setSubmittingId] = useState<string | null>(null);

  const filtered =
    trade === 'all' ? initialJobs : initialJobs.filter((j) => j.trade === trade);

  const handleApply = async (jobId: string) => {
    setSubmittingId(jobId);
    try {
      const res = await fetch('/api/jobs/apply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ job_id: jobId }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(json.error || 'Could not apply');
      setApplied((prev) => {
        const next = new Set(prev);
        next.add(jobId);
        return next;
      });
      showToast('Applied successfully!', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to apply', 'error');
    } finally {
      setSubmittingId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold text-ink">{t.jobsTitle}</h1>
        <Link
          href="/jobs/new"
          className="inline-flex min-h-[48px] items-center gap-1.5 rounded-2xl bg-brand-saffron px-4 text-sm font-bold text-ink hover:bg-orange-400"
        >
          <PlusCircle className="h-4 w-4" aria-hidden="true" />
          <span>{t.postJobBtn}</span>
        </Link>
      </div>

      {/* Trade filter */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setTrade('all')}
          className={`min-h-[40px] shrink-0 rounded-full border px-3.5 text-xs font-bold ${
            trade === 'all'
              ? 'border-brand-teal bg-brand-teal text-white'
              : 'border-line bg-surface text-ink'
          }`}
        >
          All
        </button>
        {TRADES.filter((tr) => tr !== 'other').map((tr) => (
          <button
            key={tr}
            type="button"
            onClick={() => setTrade(tr)}
            className={`min-h-[40px] shrink-0 rounded-full border px-3.5 text-xs font-bold ${
              trade === tr
                ? 'border-brand-teal bg-brand-teal text-white'
                : 'border-line bg-surface text-ink'
            }`}
          >
            {translateTrade(t, tr)}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState title={t.emptyJobs} actionLabel={t.postJobBtn} actionHref="/jobs/new" />
      ) : (
        <div className="space-y-3">
          {filtered.map((job) => {
            const hasApplied = applied.has(job.id);
            return (
              <article
                key={job.id}
                className="rounded-2xl border border-line bg-surface p-4 shadow-sm space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <Link
                      href={`/jobs/${job.id}`}
                      className="text-lg font-bold text-ink hover:text-brand-teal hover:underline"
                    >
                      {job.title || job.description.slice(0, 60)}
                    </Link>
                    {job.trade ? (
                      <div className="mt-0.5 inline-flex items-center gap-1 rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-brand-teal">
                        <Briefcase className="h-3 w-3" aria-hidden="true" />
                        {translateTrade(t, job.trade)}
                      </div>
                    ) : null}
                  </div>
                  {job.budget ? (
                    <span className="inline-flex items-center gap-0.5 rounded-full bg-orange-50 px-3 py-1 text-xs font-bold text-brand-saffron-dark">
                      <IndianRupee className="h-3.5 w-3.5" aria-hidden="true" />
                      {job.budget}
                    </span>
                  ) : null}
                </div>

                <p className="text-sm text-ink">{job.description}</p>

                <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-muted">
                  {job.location_text ? (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                      {job.location_text}
                    </span>
                  ) : null}
                  {job.duration ? (
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                      {job.duration}
                    </span>
                  ) : null}
                </div>

                <div className="border-t border-line pt-3">
                  {isWorkerLoggedIn ? (
                    hasApplied ? (
                      <span className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-green-50 px-4 text-sm font-bold text-success">
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                        <span>{t.appliedBadge}</span>
                      </span>
                    ) : (
                      <Button
                        type="button"
                        variant="teal"
                        size="md"
                        loading={submittingId === job.id}
                        onClick={() => handleApply(job.id)}
                      >
                        {t.applyJobBtn}
                      </Button>
                    )
                  ) : (
                    <Link
                      href="/login"
                      className="inline-flex min-h-[44px] items-center text-sm font-semibold text-brand-teal hover:underline"
                    >
                      {t.loginToApply} →
                    </Link>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
