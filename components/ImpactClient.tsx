'use client';

import { Award, Briefcase, Camera, Sparkles, Star, Timer, Users } from 'lucide-react';
import type { ImpactStats } from '@/lib/db/types';
import { translateTrade } from '@/lib/i18n';
import { formatAvgOnboardingSec, formatAvgRating } from '@/lib/impact';
import { useT } from './LanguageProvider';
import { StatCard } from './ui/StatCard';

const LANG_LABELS: Record<string, string> = {
  hi: 'हिन्दी (Hindi)',
  mr: 'मराठी (Marathi)',
  en: 'English',
};

export function ImpactClient({ stats }: { stats: ImpactStats }) {
  const { t } = useT();
  const maxTrade = Math.max(1, ...stats.byTrade.map((b) => b.count));
  const totalLang = Math.max(
    1,
    stats.byLanguage.reduce((sum, l) => sum + l.count, 0)
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink">{t.impactTitle}</h1>
        <p className="mt-1 text-sm text-muted">{t.impactSubtitle}</p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <StatCard
          label={t.statWorkers}
          value={stats.workersOnboarded}
          icon={<Users className="h-5 w-5" aria-hidden="true" />}
        />
        <StatCard
          label={t.statAvgOnboard}
          value={formatAvgOnboardingSec(stats.avgOnboardingSec)}
          icon={<Timer className="h-5 w-5" aria-hidden="true" />}
        />
        <StatCard
          label={t.portfolioTitle}
          value={stats.portfolioItems}
          icon={<Camera className="h-5 w-5" aria-hidden="true" />}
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
          label={t.jobsTitle}
          value={stats.jobsPosted}
          subtext={`${stats.matchesRun} AI matches run`}
          icon={<Briefcase className="h-5 w-5" aria-hidden="true" />}
        />
      </div>

      {/* Workers by Trade (CSS bars) */}
      <section className="rounded-2xl border border-line bg-surface p-5 shadow-sm space-y-3">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-brand-teal" aria-hidden="true" />
          <h2 className="text-lg font-bold text-ink">{t.workersByTrade}</h2>
        </div>

        <div className="space-y-2.5">
          {stats.byTrade.map((item) => {
            const pct = Math.round((item.count / maxTrade) * 100);
            return (
              <div key={item.trade} className="space-y-1">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-ink">{translateTrade(t, item.trade)}</span>
                  <span className="text-brand-teal">{item.count}</span>
                </div>
                <div className="h-3 w-full overflow-hidden rounded-full bg-gray-100">
                  <div
                    className="h-full rounded-full bg-brand-teal transition-all"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Languages Used */}
      <section className="rounded-2xl border border-line bg-surface p-5 shadow-sm space-y-3">
        <h2 className="text-lg font-bold text-ink">{t.languagesUsed}</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          {stats.byLanguage.map((item) => {
            const pct = Math.round((item.count / totalLang) * 100);
            return (
              <div key={item.language} className="rounded-xl border border-line bg-canvas p-3.5">
                <div className="text-sm font-bold text-ink">
                  {LANG_LABELS[item.language] || item.language}
                </div>
                <div className="mt-1 text-xl font-bold text-brand-saffron-dark">{pct}%</div>
                <div className="text-xs text-muted">{item.count} workers</div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
