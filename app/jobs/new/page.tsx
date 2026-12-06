'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  LocateFixed,
  MessageCircle,
  Phone,
  Sparkles,
  Star,
} from 'lucide-react';
import { useT } from '@/components/LanguageProvider';
import { VoiceRecorder } from '@/components/VoiceRecorder';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import type { VoiceJobAI } from '@/lib/ai/schemas';
import type { Job } from '@/lib/db/types';
import { findPuneArea, PUNE_AREAS } from '@/lib/geo';
import { translateTrade } from '@/lib/i18n';
import { TRADES } from '@/lib/validation';

interface MatchResult {
  worker_id: string;
  worker_code: string;
  name: string;
  trade: string;
  area: string | null;
  trust_score: number;
  verified_jobs: number;
  avg_rating: number;
  years_experience: number;
  skills: string[];
  phone: string | null;
  show_phone: boolean;
  photo_url: string | null;
  distance_km?: number;
  score: number;
  reason: string;
}

export default function NewJobPage() {
  const { lang, t } = useT();
  const { showToast } = useToast();

  const [description, setDescription] = useState('');
  const [trade, setTrade] = useState<string>('');
  const [locationText, setLocationText] = useState('Kothrud');
  const [lat, setLat] = useState<number>(18.5074);
  const [lng, setLng] = useState<number>(73.8077);
  const [budget, setBudget] = useState('');
  const [duration, setDuration] = useState('');
  const [postedByName, setPostedByName] = useState('');
  const [postedByPhone, setPostedByPhone] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [createdJob, setCreatedJob] = useState<Job | null>(null);
  const [matches, setMatches] = useState<MatchResult[]>([]);

  const handleAreaChange = (val: string) => {
    setLocationText(val);
    const matched = findPuneArea(val);
    if (matched) {
      setLat(matched.lat);
      setLng(matched.lng);
    }
  };

  const handleUseLocation = () => {
    if (!navigator.geolocation) {
      showToast('Location unavailable — choose a Pune area.', 'info');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLat(pos.coords.latitude);
        setLng(pos.coords.longitude);
        showToast(t.locationCaptured, 'success');
      },
      () => {
        showToast('Permission denied — choose your Pune area.', 'info');
      }
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (description.trim().length < 5) {
      showToast('Please enter at least 5 characters describing the work.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const jobRes = await fetch('/api/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          description: description.trim(),
          trade: trade || null,
          location_text: locationText,
          lat,
          lng,
          budget: budget ? Number(budget) : null,
          duration: duration.trim() || null,
          posted_by_name: postedByName.trim() || null,
          posted_by_phone: postedByPhone.trim() || null,
          lang,
        }),
      });
      const jobJson = (await jobRes.json()) as { job?: Job; error?: string };
      if (!jobRes.ok || !jobJson.job) {
        throw new Error(jobJson.error || 'Could not post job');
      }
      setCreatedJob(jobJson.job);

      const matchRes = await fetch('/api/ai/match-workers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          job_id: jobJson.job.id,
          description: jobJson.job.description,
          trade: jobJson.job.trade,
          lat,
          lng,
          lang,
        }),
      });
      if (matchRes.ok) {
        const matchJson = (await matchRes.json()) as { matches: MatchResult[] };
        setMatches(matchJson.matches ?? []);
      }
      showToast('Job posted & workers matched!', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to post job', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-ink">{t.postJobTitle}</h1>

      <div className="rounded-2xl border border-line bg-surface p-4 shadow-sm space-y-2">
        <VoiceRecorder<VoiceJobAI>
          endpoint="/api/ai/job-from-voice"
          idleLabel={t.voiceJobBtn}
          analyzingLabel={t.analyzingVoice}
          onResult={(data) => {
            if (data.description) setDescription(data.description);
            if (data.trade) setTrade(data.trade);
            if (data.budget) setBudget(String(data.budget));
            if (data.duration) setDuration(data.duration);
            if (data.location_text) handleAreaChange(data.location_text);
            showToast('Voice job details filled!', 'success');
          }}
          onFallback={(msg) => showToast(msg, 'info')}
        />
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-line bg-surface p-5 shadow-sm space-y-4"
      >
        <div>
          <label htmlFor="job-desc" className="block text-sm font-semibold text-ink">
            {t.jobDescLabel} *
          </label>
          <textarea
            id="job-desc"
            rows={3}
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="e.g. Need a plumber in Kothrud to fix leaking kitchen tap and bathroom pipe."
            className="mt-1 w-full rounded-xl border border-line bg-white px-3.5 py-2 text-base focus:outline-none focus:ring-2 focus:ring-brand-teal"
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="job-trade" className="block text-sm font-semibold text-ink">
              {t.tradeLabel} (optional)
            </label>
            <select
              id="job-trade"
              value={trade}
              onChange={(e) => setTrade(e.target.value)}
              className="mt-1 min-h-[48px] w-full rounded-xl border border-line bg-white px-3 py-2 text-base"
            >
              <option value="">Auto / Any</option>
              {TRADES.map((tr) => (
                <option key={tr} value={tr}>
                  {translateTrade(t, tr)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="job-area" className="block text-sm font-semibold text-ink">
              {t.areaLabel}
            </label>
            <div className="mt-1 flex gap-2">
              <select
                id="job-area"
                value={locationText}
                onChange={(e) => handleAreaChange(e.target.value)}
                className="min-h-[48px] flex-1 rounded-xl border border-line bg-white px-3 py-2 text-base"
              >
                {PUNE_AREAS.map((a) => (
                  <option key={a.name} value={a.name}>
                    {a.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleUseLocation}
                aria-label={t.useMyLocation}
                className="flex min-h-[48px] min-w-[48px] items-center justify-center rounded-xl border border-line bg-canvas text-brand-teal hover:bg-teal-50"
              >
                <LocateFixed className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="job-budget" className="block text-sm font-semibold text-ink">
              {t.budgetLabel}
            </label>
            <input
              id="job-budget"
              type="number"
              min={0}
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
              placeholder="1500"
              className="mt-1 min-h-[48px] w-full rounded-xl border border-line bg-white px-3 py-2 text-base"
            />
          </div>

          <div>
            <label htmlFor="job-duration" className="block text-sm font-semibold text-ink">
              {t.durationLabel}
            </label>
            <input
              id="job-duration"
              type="text"
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              placeholder="1 day"
              className="mt-1 min-h-[48px] w-full rounded-xl border border-line bg-white px-3 py-2 text-base"
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="job-name" className="block text-sm font-semibold text-ink">
              {t.yourNameLabel}
            </label>
            <input
              id="job-name"
              type="text"
              value={postedByName}
              onChange={(e) => setPostedByName(e.target.value)}
              placeholder="Sneha"
              className="mt-1 min-h-[48px] w-full rounded-xl border border-line bg-white px-3 py-2 text-base"
            />
          </div>

          <div>
            <label htmlFor="job-phone" className="block text-sm font-semibold text-ink">
              {t.phoneLabel}
            </label>
            <input
              id="job-phone"
              type="tel"
              value={postedByPhone}
              onChange={(e) => setPostedByPhone(e.target.value)}
              className="mt-1 min-h-[48px] w-full rounded-xl border border-line bg-white px-3 py-2 text-base"
            />
          </div>
        </div>

        <Button type="submit" variant="primary" size="xl" fullWidth loading={submitting}>
          <Sparkles className="h-5 w-5" aria-hidden="true" />
          <span>{submitting ? t.matchingWorkers : t.findMatchesBtn}</span>
        </Button>
      </form>

      {/* Secret management link */}
      {createdJob?.manage_key ? (
        <div className="rounded-2xl border border-teal-200 bg-teal-50 p-4 text-sm">
          <p className="font-semibold text-brand-teal-dark">{t.saveManageLink}</p>
          <Link
            href={`/jobs/${createdJob.id}?key=${createdJob.manage_key}`}
            className="mt-1 inline-block font-mono text-xs font-bold text-brand-teal underline"
          >
            /jobs/{createdJob.id}?key={createdJob.manage_key}
          </Link>
        </div>
      ) : null}

      {/* Top 5 Matches */}
      {matches.length > 0 ? (
        <section aria-labelledby="matches-heading" className="space-y-3">
          <h2 id="matches-heading" className="text-xl font-bold text-ink">
            {t.topMatchesTitle} ({matches.length})
          </h2>

          <div className="space-y-3">
            {matches.map((m) => {
              const cleanPhone = m.phone ? m.phone.replace(/\D/g, '') : '';
              const waPhone = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;

              return (
                <article
                  key={m.worker_id}
                  data-testid="match-card"
                  className="rounded-2xl border border-line bg-surface p-4 shadow-sm space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <Link
                        href={`/w/${m.worker_code}`}
                        className="text-lg font-bold text-ink hover:text-brand-teal hover:underline"
                      >
                        {m.name}
                      </Link>
                      <div className="text-xs font-medium text-muted">
                        {translateTrade(t, m.trade)} • {m.area} • {m.years_experience}{' '}
                        {t.yearsExpShort}
                        {typeof m.distance_km === 'number'
                          ? ` • ${m.distance_km.toFixed(1)} km`
                          : ''}
                      </div>
                    </div>

                    <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-brand-teal">
                      {m.score}% Match
                    </span>
                  </div>

                  <p className="rounded-xl bg-orange-50/70 px-3 py-2 text-sm font-medium text-ink">
                    {m.reason}
                  </p>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-muted">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" aria-hidden="true" />
                      {m.avg_rating > 0 ? m.avg_rating.toFixed(1) : 'New'} ({m.verified_jobs}{' '}
                      {t.verifiedJobs})
                    </span>

                    <div className="flex flex-wrap gap-2">
                      {m.phone && m.show_phone ? (
                        <>
                          <a
                            href={`tel:${m.phone}`}
                            className="inline-flex min-h-[44px] items-center gap-1 rounded-xl bg-brand-saffron px-3.5 text-xs font-bold text-ink"
                          >
                            <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{t.callBtn}</span>
                          </a>
                          <a
                            href={`https://wa.me/${waPhone}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex min-h-[44px] items-center gap-1 rounded-xl bg-success px-3.5 text-xs font-bold text-white"
                          >
                            <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{t.whatsappBtn}</span>
                          </a>
                        </>
                      ) : null}
                      <Link
                        href={`/w/${m.worker_code}`}
                        className="inline-flex min-h-[44px] items-center rounded-xl bg-brand-teal px-3.5 text-xs font-bold text-white"
                      >
                        {t.viewPublicProfile}
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      ) : null}
    </div>
  );
}
