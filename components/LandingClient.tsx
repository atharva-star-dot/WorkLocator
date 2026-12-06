'use client';

import Link from 'next/link';
import {
  ArrowRight,
  Award,
  Camera,
  CheckCircle2,
  Hammer,
  Mic,
  Search,
  Star,
  Timer,
  Users,
} from 'lucide-react';
import { useT } from './LanguageProvider';
import { StatCard } from './ui/StatCard';
import type { ImpactStats } from '@/lib/db/types';
import { formatAvgOnboardingSec, formatAvgRating } from '@/lib/impact';

export function LandingClient({ stats }: { stats: ImpactStats }) {
  const { t } = useT();

  return (
    <div className="space-y-8">
      {/* Hero */}
      <section className="rounded-2xl border border-line bg-surface p-5 shadow-sm sm:p-7">
        <div className="inline-flex items-center gap-2 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-brand-teal">
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          <span>KAAM-SETU • Pune</span>
        </div>

        <h1 className="mt-3 text-2xl font-bold leading-snug text-ink sm:text-3xl">
          {t.tagline}
        </h1>
        <p className="mt-1.5 text-base font-medium text-brand-teal">
          {t.taglineLocal}
        </p>
        <p className="mt-2 text-base text-muted">{t.pitch}</p>

        {/* Dual Role CTAs */}
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <Link
            href="/onboard"
            className="flex min-h-[64px] items-center justify-between gap-3 rounded-2xl bg-brand-saffron px-5 py-3.5 text-ink shadow-sm transition-colors hover:bg-orange-400 focus:outline-none focus:ring-2 focus:ring-brand-teal focus:ring-offset-2"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/50 text-ink">
                <Hammer className="h-6 w-6" aria-hidden="true" />
              </span>
              <div>
                <div className="text-lg font-bold leading-tight">{t.ctaWorker}</div>
                <div className="text-xs font-semibold text-ink/90">{t.ctaWorkerSub}</div>
              </div>
            </div>
            <ArrowRight className="h-5 w-5 shrink-0" aria-hidden="true" />
          </Link>

          <Link
            href="/workers"
            className="flex min-h-[64px] items-center justify-between gap-3 rounded-2xl bg-brand-teal px-5 py-3.5 text-white shadow-sm transition-colors hover:bg-brand-teal-dark focus:outline-none focus:ring-2 focus:ring-brand-saffron focus:ring-offset-2"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/20">
                <Search className="h-6 w-6" aria-hidden="true" />
              </span>
              <div>
                <div className="text-lg font-bold leading-tight">{t.ctaCustomer}</div>
                <div className="text-xs font-medium text-white/95">{t.ctaCustomerSub}</div>
              </div>
            </div>
            <ArrowRight className="h-5 w-5 shrink-0" aria-hidden="true" />
          </Link>
        </div>

        {/* Trust strip */}
        <p className="mt-5 rounded-xl bg-canvas px-3 py-2 text-center text-xs font-medium text-muted">
          {t.trustStrip}
        </p>
      </section>

      {/* Live Impact Counters */}
      <section aria-labelledby="live-impact-heading" className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 id="live-impact-heading" className="text-lg font-bold text-ink">
            {t.liveImpactTitle}
          </h2>
          <Link
            href="/impact"
            className="inline-flex min-h-[44px] items-center gap-1 text-sm font-semibold text-brand-teal hover:underline"
          >
            <span>{t.impactTitle}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatCard
            label={t.statWorkers}
            value={stats.workersOnboarded}
            icon={<Users className="h-5 w-5" aria-hidden="true" />}
          />
          <StatCard
            label={t.statVerifiedJobs}
            value={stats.verifiedJobs}
            icon={<Award className="h-5 w-5" aria-hidden="true" />}
          />
          <StatCard
            label={t.statAvgRating}
            value={formatAvgRating(stats.avgRating)}
            icon={<Star className="h-5 w-5" aria-hidden="true" />}
          />
          <StatCard
            label={t.statAvgOnboard}
            value={formatAvgOnboardingSec(stats.avgOnboardingSec)}
            icon={<Timer className="h-5 w-5" aria-hidden="true" />}
          />
        </div>
      </section>

      {/* How it works */}
      <section aria-labelledby="how-heading" className="space-y-3">
        <h2 id="how-heading" className="text-lg font-bold text-ink">
          {t.howItWorksTitle}
        </h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-line bg-surface p-4 shadow-sm">
            <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-brand-saffron">
              <Mic className="h-5 w-5" aria-hidden="true" />
            </div>
            <h3 className="text-base font-bold text-ink">1. {t.step1Title}</h3>
            <p className="mt-1 text-sm text-muted">{t.step1Desc}</p>
          </div>
          <div className="rounded-2xl border border-line bg-surface p-4 shadow-sm">
            <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-brand-teal">
              <Camera className="h-5 w-5" aria-hidden="true" />
            </div>
            <h3 className="text-base font-bold text-ink">2. {t.step2Title}</h3>
            <p className="mt-1 text-sm text-muted">{t.step2Desc}</p>
          </div>
          <div className="rounded-2xl border border-line bg-surface p-4 shadow-sm">
            <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-green-50 text-success">
              <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
            </div>
            <h3 className="text-base font-bold text-ink">3. {t.step3Title}</h3>
            <p className="mt-1 text-sm text-muted">{t.step3Desc}</p>
          </div>
        </div>
      </section>

      {/* Secondary quick links */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface px-4 py-3 text-sm">
        <Link href="/jobs/new" className="min-h-[44px] inline-flex items-center font-semibold text-brand-saffron-dark hover:underline">
          {t.postJobBtn} →
        </Link>
        <Link href="/login" className="min-h-[44px] inline-flex items-center font-semibold text-brand-teal hover:underline">
          {t.loginTitle} →
        </Link>
        <Link href="/about" className="min-h-[44px] inline-flex items-center font-semibold text-muted hover:text-ink">
          {t.aboutTitle}
        </Link>
      </div>
    </div>
  );
}
