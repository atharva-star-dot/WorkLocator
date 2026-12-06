'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  BadgeCheck,
  Briefcase,
  CheckCircle2,
  CreditCard,
  Flag,
  MapPin,
  MessageCircle,
  Phone,
  Share2,
} from 'lucide-react';
import type { PortfolioItem, Verification, Worker } from '@/lib/db/types';
import { translateAvailability, translateTrade } from '@/lib/i18n';
import { useT } from './LanguageProvider';
import { QRCard } from './QRCard';
import { SkillChips } from './SkillChips';
import { StarRating } from './StarRating';
import { TrustBadge } from './TrustBadge';
import { useToast } from './ui/Toast';
import { PortfolioGrid } from './PortfolioGrid';

export function PublicProfileClient({
  worker,
  portfolio,
  verifications,
  qrDataUrl,
  profileUrl,
}: {
  worker: Worker;
  portfolio: PortfolioItem[];
  verifications: Verification[];
  qrDataUrl: string;
  profileUrl: string;
}) {
  const { t } = useT();
  const { showToast } = useToast();
  const [bioMode, setBioMode] = useState<'local' | 'en'>('local');
  const [reported, setReported] = useState(false);

  const initials = worker.name
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();

  const confirmedVerifications = verifications.filter((v) => v.status === 'confirmed');
  const displayBio =
    bioMode === 'en'
      ? worker.bio_en || worker.bio_local || ''
      : worker.bio_local || worker.bio_en || '';

  const handleShare = async () => {
    try {
      if (navigator.share) {
        await navigator.share({
          title: `${worker.name} — ${t.appName}`,
          url: profileUrl,
        });
      } else {
        await navigator.clipboard.writeText(profileUrl);
        showToast(t.linkCopied, 'success');
      }
    } catch {
      try {
        await navigator.clipboard.writeText(profileUrl);
        showToast(t.linkCopied, 'success');
      } catch {
        // Ignore clipboard errors
      }
    }
  };

  const handleReport = async () => {
    setReported(true);
    await fetch('/api/events', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'report',
        worker_id: worker.id,
        meta: { worker_code: worker.worker_code },
      }),
    }).catch(() => undefined);
    showToast(t.reportSent, 'info');
  };

  const cleanPhone = worker.phone ? worker.phone.replace(/\D/g, '') : '';
  const waPhone = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;

  return (
    <div className="space-y-6">
      {/* Header Card */}
      <section className="rounded-2xl border border-line bg-surface p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3.5">
            {worker.photo_url ? (
              <Image
                src={worker.photo_url}
                alt={worker.name}
                width={76}
                height={76}
                className="h-20 w-20 shrink-0 rounded-2xl object-cover"
              />
            ) : (
              <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-brand-teal text-2xl font-bold text-white">
                {initials || 'WL'}
              </div>
            )}

            <div>
              <h1 className="text-2xl font-bold text-ink">{worker.name}</h1>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-sm font-medium text-muted">
                <span className="inline-flex items-center gap-1 font-semibold text-brand-teal">
                  <Briefcase className="h-4 w-4" aria-hidden="true" />
                  {translateTrade(t, worker.trade)}
                </span>
                {worker.area ? (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-4 w-4" aria-hidden="true" />
                    {worker.area}, {worker.city}
                  </span>
                ) : null}
              </div>

              <div className="mt-2 flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-canvas px-2.5 py-1 font-mono text-xs font-bold text-ink">
                  {worker.worker_code}
                </span>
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
                <span className="text-xs font-semibold text-muted">
                  {worker.years_experience} {t.yearsExpShort}
                </span>
                {worker.phone_verified ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2.5 py-1 text-xs font-semibold text-brand-teal">
                    <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    {t.phoneVerifiedDemo}
                  </span>
                ) : null}
              </div>
            </div>
          </div>

          <TrustBadge score={worker.trust_score} verifiedJobs={worker.verified_jobs} />
        </div>

        {/* Rating summary */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
          <StarRating value={worker.avg_rating} />
          <div className="flex flex-wrap items-center gap-2">
            {worker.phone && worker.show_phone ? (
              <>
                <a
                  href={`tel:${worker.phone}`}
                  className="inline-flex min-h-[48px] items-center gap-1.5 rounded-2xl bg-brand-saffron px-4 text-sm font-bold text-ink hover:bg-orange-400"
                >
                  <Phone className="h-4 w-4" aria-hidden="true" />
                  <span>{t.callBtn}</span>
                </a>
                <a
                  href={`https://wa.me/${waPhone}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-[48px] items-center gap-1.5 rounded-2xl bg-success px-4 text-sm font-bold text-white hover:opacity-90"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  <span>{t.whatsappBtn}</span>
                </a>
              </>
            ) : null}
            <button
              type="button"
              onClick={handleShare}
              className="inline-flex min-h-[48px] items-center gap-1.5 rounded-2xl border border-line bg-surface px-4 text-sm font-semibold text-ink hover:bg-canvas"
            >
              <Share2 className="h-4 w-4" aria-hidden="true" />
              <span>{t.shareBtn}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Bio + Skills */}
      <section className="rounded-2xl border border-line bg-surface p-5 shadow-sm space-y-4">
        {displayBio ? (
          <div>
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-base font-bold text-ink">{t.bioLocalLabel}</h2>
              {worker.bio_local && worker.bio_en && worker.bio_local !== worker.bio_en ? (
                <div className="inline-flex rounded-full border border-line bg-canvas p-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setBioMode('local')}
                    className={`min-h-[34px] rounded-full px-3 font-semibold ${
                      bioMode === 'local' ? 'bg-brand-teal text-white' : 'text-ink'
                    }`}
                  >
                    Local
                  </button>
                  <button
                    type="button"
                    onClick={() => setBioMode('en')}
                    className={`min-h-[34px] rounded-full px-3 font-semibold ${
                      bioMode === 'en' ? 'bg-brand-teal text-white' : 'text-ink'
                    }`}
                  >
                    EN
                  </button>
                </div>
              ) : null}
            </div>
            <p className="text-base text-ink">{displayBio}</p>
          </div>
        ) : null}

        {worker.skills.length > 0 ? (
          <div>
            <h2 className="mb-2 text-base font-bold text-ink">{t.skillsLabel}</h2>
            <SkillChips skills={worker.skills} max={15} />
          </div>
        ) : null}
      </section>

      {/* Portfolio */}
      <section className="space-y-3">
        <h2 className="text-lg font-bold text-ink">{t.portfolioTitle}</h2>
        <PortfolioGrid items={portfolio} />
      </section>

      {/* Verified Jobs */}
      <section className="rounded-2xl border border-line bg-surface p-5 shadow-sm space-y-3">
        <h2 className="text-lg font-bold text-ink">
          {t.verifiedWorkTitle} ({confirmedVerifications.length})
        </h2>
        {confirmedVerifications.length === 0 ? (
          <p className="text-sm text-muted">{t.noVerificationsYet}</p>
        ) : (
          <ul className="space-y-3">
            {confirmedVerifications.map((v) => (
              <li key={v.token} className="rounded-xl border border-line bg-canvas p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-ink">{v.job_title}</span>
                  <StarRating value={v.rating ?? 5} size="sm" />
                </div>
                {v.comment ? <p className="mt-1 text-sm text-muted">&ldquo;{v.comment}&rdquo;</p> : null}
                <p className="mt-1 text-xs font-medium text-brand-teal">
                  — {v.customer_name ? v.customer_name.split(' ')[0] : 'Customer'} • Verified
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* QR & ID Card */}
      <section className="flex flex-col items-center justify-between gap-4 rounded-2xl border border-line bg-surface p-5 shadow-sm sm:flex-row">
        <div className="space-y-2 text-center sm:text-left">
          <h2 className="text-lg font-bold text-ink">{t.openIdCard}</h2>
          <p className="text-sm text-muted">{t.scanToSeeWork}</p>
          <Link
            href={`/card/${worker.worker_code}`}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl bg-brand-teal px-5 text-sm font-bold text-white hover:bg-brand-teal-dark"
          >
            <CreditCard className="h-4 w-4" aria-hidden="true" />
            <span>{t.printCardBtn}</span>
          </Link>
        </div>
        <QRCard workerCode={worker.worker_code} initialDataUrl={qrDataUrl} profileUrl={profileUrl} />
      </section>

      <div className="flex justify-end">
        <button
          type="button"
          disabled={reported}
          onClick={handleReport}
          className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-medium text-muted hover:text-danger disabled:opacity-50"
        >
          <Flag className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{reported ? t.reportSent : t.reportProfileBtn}</span>
        </button>
      </div>
    </div>
  );
}
