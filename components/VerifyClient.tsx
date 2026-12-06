'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { CheckCircle2, ShieldCheck } from 'lucide-react';
import { translateTrade } from '@/lib/i18n';
import { useT } from './LanguageProvider';
import { StarRating } from './StarRating';
import { Button } from './ui/Button';
import { useToast } from './ui/Toast';

export interface VerifyPageData {
  token: string;
  job_title: string;
  customer_name: string | null;
  status: string;
  rating: number | null;
  comment: string | null;
  worker: {
    name: string;
    trade: string;
    worker_code: string;
    photo_url: string | null;
    area: string | null;
  };
}

export function VerifyClient({ data }: { data: VerifyPageData }) {
  const { t } = useT();
  const { showToast } = useToast();

  const [confirmedToggle, setConfirmedToggle] = useState(true);
  const [rating, setRating] = useState<number>(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [doneResult, setDoneResult] = useState<{
    trust_score: number;
    verified_jobs: number;
  } | null>(null);
  const [alreadyConfirmed, setAlreadyConfirmed] = useState(data.status === 'confirmed');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirmedToggle) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/verify/${data.token}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rating,
          comment: comment.trim() || null,
        }),
      });
      if (res.status === 409) {
        setAlreadyConfirmed(true);
        return;
      }
      const json = (await res.json()) as {
        confirmed?: boolean;
        trust_score?: number;
        verified_jobs?: number;
        error?: string;
      };
      if (!res.ok || !json.confirmed) {
        throw new Error(json.error || 'Could not confirm work');
      }
      setDoneResult({
        trust_score: json.trust_score ?? 0,
        verified_jobs: json.verified_jobs ?? 1,
      });
      showToast(t.verifySuccessTitle, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Verification failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (alreadyConfirmed) {
    return (
      <section className="mx-auto max-w-md rounded-2xl border border-teal-200 bg-surface p-6 text-center shadow-sm space-y-4">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-teal-50 text-brand-teal">
          <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
        </div>
        <h1 className="text-2xl font-bold text-ink">{t.alreadyConfirmedTitle}</h1>
        <p className="text-sm text-muted">{t.alreadyConfirmedDesc}</p>
        <Link
          href={`/w/${data.worker.worker_code}`}
          className="inline-flex min-h-[48px] items-center justify-center rounded-2xl bg-brand-teal px-5 text-sm font-bold text-white"
        >
          {t.viewPublicProfile}
        </Link>
      </section>
    );
  }

  if (doneResult) {
    return (
      <section className="mx-auto max-w-md rounded-2xl border border-green-200 bg-surface p-6 text-center shadow-sm space-y-4">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-green-50 text-success">
          <ShieldCheck className="h-8 w-8" aria-hidden="true" />
        </div>
        <h1 className="text-2xl font-bold text-ink">{t.verifySuccessTitle}</h1>
        <p className="text-sm text-muted">{t.verifySuccessDesc}</p>
        <div className="rounded-xl bg-canvas p-3 text-sm font-bold text-brand-teal">
          {t.trustScore}: {doneResult.trust_score}/100 • {doneResult.verified_jobs} {t.verifiedJobs}
        </div>
        <Link
          href={`/w/${data.worker.worker_code}`}
          className="inline-flex min-h-[48px] items-center justify-center rounded-2xl bg-brand-teal px-5 text-sm font-bold text-white"
        >
          {t.viewPublicProfile}
        </Link>
      </section>
    );
  }

  const initials = data.worker.name
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();

  return (
    <form
      onSubmit={handleSubmit}
      className="mx-auto max-w-md rounded-2xl border border-line bg-surface p-5 shadow-sm space-y-5"
    >
      <div>
        <h1 className="text-2xl font-bold text-ink">{t.verifyPageTitle}</h1>
        <p className="mt-1 text-sm text-muted">{t.verifyQuestion}</p>
      </div>

      <div className="flex items-center gap-3 rounded-xl border border-line bg-canvas p-3.5">
        {data.worker.photo_url ? (
          <Image
            src={data.worker.photo_url}
            alt={data.worker.name}
            width={56}
            height={56}
            className="h-14 w-14 rounded-xl object-cover"
          />
        ) : (
          <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-brand-teal font-bold text-white">
            {initials || 'WL'}
          </div>
        )}
        <div>
          <div className="font-bold text-ink">{data.worker.name}</div>
          <div className="text-xs font-medium text-brand-teal">
            {translateTrade(t, data.worker.trade)} • {data.worker.worker_code}
          </div>
          <div className="mt-0.5 text-sm font-semibold text-ink">{data.job_title}</div>
        </div>
      </div>

      <button
        type="button"
        onClick={() => setConfirmedToggle((prev) => !prev)}
        aria-pressed={confirmedToggle}
        className={`flex min-h-[56px] w-full items-center justify-center gap-2 rounded-2xl border-2 px-4 font-bold transition-colors ${
          confirmedToggle
            ? 'border-success bg-green-50 text-success'
            : 'border-line bg-canvas text-muted'
        }`}
      >
        <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
        <span>{t.confirmWorkBtn}</span>
      </button>

      <div>
        <div className="mb-2 text-sm font-semibold text-ink">{t.ratingLabel}</div>
        <StarRating value={rating} onChange={setRating} size="lg" />
      </div>

      <div>
        <label htmlFor="verify-comment" className="block text-sm font-semibold text-ink">
          {t.commentLabel}
        </label>
        <textarea
          id="verify-comment"
          rows={3}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Clean work and finished on time."
          className="mt-1 w-full rounded-xl border border-line bg-white px-3.5 py-2 text-base"
        />
      </div>

      <Button
        type="submit"
        variant="primary"
        size="xl"
        fullWidth
        loading={submitting}
        disabled={!confirmedToggle}
      >
        {t.submitVerifyBtn}
      </Button>
    </form>
  );
}
