'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  BadgeCheck,
  CreditCard,
  ExternalLink,
  LogOut,
  Save,
} from 'lucide-react';
import type { Application, PortfolioItem, Verification, Worker } from '@/lib/db/types';
import { PUNE_AREAS } from '@/lib/geo';
import { translateAvailability, translateTrade } from '@/lib/i18n';
import { computeProfileCompleteness } from '@/lib/trust';
import { AVAILABILITIES, type Availability } from '@/lib/validation';
import { useT } from './LanguageProvider';
import { PhotoUploader } from './PhotoUploader';
import { PortfolioGrid } from './PortfolioGrid';
import { TrustBadge } from './TrustBadge';
import { VerificationRequester } from './VerificationRequester';
import { Button } from './ui/Button';
import { useToast } from './ui/Toast';

export function WorkerDashboardClient({
  initialWorker,
  initialPortfolio,
  initialVerifications,
  initialApplications,
  portfolioUploaderSlot,
  verificationSlot,
}: {
  initialWorker: Worker;
  initialPortfolio: PortfolioItem[];
  initialVerifications: Verification[];
  initialApplications: Application[];
  portfolioUploaderSlot?: React.ReactNode;
  verificationSlot?: React.ReactNode;
}) {
  const router = useRouter();
  const { t } = useT();
  const { showToast } = useToast();

  const [worker, setWorker] = useState<Worker>(initialWorker);
  const [portfolio, setPortfolio] = useState<PortfolioItem[]>(initialPortfolio);
  const [name, setName] = useState(initialWorker.name);
  const [area, setArea] = useState(initialWorker.area ?? 'Kothrud');
  const [skillsText, setSkillsText] = useState(initialWorker.skills.join(', '));
  const [bioLocal, setBioLocal] = useState(initialWorker.bio_local ?? '');
  const [phone, setPhone] = useState(initialWorker.phone ?? '');
  const [showPhone, setShowPhone] = useState(initialWorker.show_phone);
  const [otp, setOtp] = useState('');
  const [saving, setSaving] = useState(false);

  const completeness = computeProfileCompleteness({
    name: worker.name,
    trade: worker.trade,
    skills: worker.skills,
    area: worker.area,
    bioEn: worker.bio_en,
  });

  const handleAvailability = async (nextAvail: Availability) => {
    setWorker((prev) => ({ ...prev, availability: nextAvail }));
    try {
      const res = await fetch('/api/worker/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ availability: nextAvail }),
      });
      if (res.ok) {
        const json = (await res.json()) as { worker: Worker };
        setWorker(json.worker);
        showToast('Availability updated', 'success');
      }
    } catch {
      showToast('Failed to update availability', 'error');
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const skills = skillsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const res = await fetch('/api/worker/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          area,
          skills,
          bio_local: bioLocal.trim() || null,
          phone: phone.trim() || null,
          show_phone: showPhone,
        }),
      });
      const json = (await res.json()) as { worker?: Worker; error?: string };
      if (!res.ok || !json.worker) throw new Error(json.error || 'Update failed');
      setWorker(json.worker);
      showToast('Profile saved', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Save failed', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDemoOtp = async () => {
    try {
      const res = await fetch('/api/worker/verify-phone', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ otp: otp.trim() || '123456', phone: phone.trim() || undefined }),
      });
      const json = (await res.json()) as { worker?: Worker; error?: string };
      if (!res.ok || !json.worker) throw new Error(json.error || 'OTP failed');
      setWorker(json.worker);
      showToast(t.phoneVerifiedDemo, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'OTP failed', 'error');
    }
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
    router.refresh();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="rounded-2xl border border-line bg-surface p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-ink">{t.dashboardTitle}</h1>
            <p className="mt-0.5 text-sm font-medium text-muted">
              {worker.name} • {translateTrade(t, worker.trade)} •{' '}
              <span className="font-mono font-bold text-brand-teal">{worker.worker_code}</span>
            </p>
          </div>
          <div className="flex items-center gap-2">
            <TrustBadge score={worker.trust_score} verifiedJobs={worker.verified_jobs} />
          </div>
        </div>

        {/* Completeness meter */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="text-muted">{t.profileCompleteness}</span>
            <span className="text-brand-teal">{completeness}%</span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-gray-200">
            <div
              className="h-full rounded-full bg-brand-teal transition-all"
              style={{ width: `${completeness}%` }}
            />
          </div>
        </div>

        {/* Quick availability */}
        <div>
          <div className="mb-2 text-xs font-semibold text-muted">{t.availabilityLabel}</div>
          <div className="grid grid-cols-3 gap-2">
            {AVAILABILITIES.map((av) => {
              const active = worker.availability === av;
              return (
                <button
                  key={av}
                  type="button"
                  onClick={() => handleAvailability(av)}
                  className={`min-h-[44px] rounded-xl border px-2 text-xs font-bold transition-colors ${
                    active
                      ? 'border-brand-teal bg-brand-teal text-white'
                      : 'border-line bg-canvas text-ink hover:bg-white'
                  }`}
                >
                  {translateAvailability(t, av)}
                </button>
              );
            })}
          </div>
        </div>

        {/* Share & QR shortcuts */}
        <div className="flex flex-wrap gap-2 border-t border-line pt-3">
          <Link
            href={`/w/${worker.worker_code}`}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-teal-50 px-3.5 text-sm font-semibold text-brand-teal hover:bg-teal-100"
          >
            <ExternalLink className="h-4 w-4" aria-hidden="true" />
            <span>{t.viewPublicProfile}</span>
          </Link>
          <Link
            href={`/card/${worker.worker_code}`}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-line bg-surface px-3.5 text-sm font-semibold text-ink hover:bg-canvas"
          >
            <CreditCard className="h-4 w-4" aria-hidden="true" />
            <span>{t.openIdCard}</span>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="ml-auto inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 text-sm font-semibold text-muted hover:text-danger"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>{t.logoutBtn}</span>
          </button>
        </div>
      </section>

      {/* Portfolio Uploader & Grid */}
      {portfolioUploaderSlot || (
        <PhotoUploader
          workerTrade={worker.trade}
          onSaved={(item, updated) => {
            setPortfolio((prev) => [item, ...prev]);
            setWorker(updated);
          }}
        />
      )}

      <section className="space-y-3">
        <h2 className="text-lg font-bold text-ink">
          {t.portfolioTitle} ({portfolio.length})
        </h2>
        <PortfolioGrid items={portfolio} />
      </section>

      {/* Verification Request */}
      {verificationSlot || (
        <VerificationRequester initialVerifications={initialVerifications} />
      )}

      {/* Applications */}
      <section className="rounded-2xl border border-line bg-surface p-5 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-ink">
            {t.jobsTitle} ({initialApplications.length})
          </h2>
          <Link href="/jobs" className="text-sm font-semibold text-brand-teal hover:underline">
            Browse Jobs →
          </Link>
        </div>
        {initialApplications.length === 0 ? (
          <p className="text-sm text-muted">No job applications yet.</p>
        ) : (
          <ul className="space-y-2">
            {initialApplications.map((app) => (
              <li
                key={app.id}
                className="flex items-center justify-between rounded-xl border border-line bg-canvas p-3 text-sm"
              >
                <div>
                  <div className="font-semibold text-ink">{app.job?.title || app.job?.description || 'Job'}</div>
                  <div className="text-xs text-muted">{app.job?.location_text}</div>
                </div>
                <span className="rounded-full bg-teal-50 px-2.5 py-1 text-xs font-bold capitalize text-brand-teal">
                  {app.status}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Profile Editor & Demo OTP */}
      <form
        onSubmit={handleSaveProfile}
        className="rounded-2xl border border-line bg-surface p-5 shadow-sm space-y-4"
      >
        <h2 className="text-lg font-bold text-ink">{t.reviewTitle}</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="dash-name" className="block text-sm font-semibold text-ink">
              {t.fullName}
            </label>
            <input
              id="dash-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 min-h-[48px] w-full rounded-xl border border-line bg-white px-3 py-2 text-base"
            />
          </div>
          <div>
            <label htmlFor="dash-area" className="block text-sm font-semibold text-ink">
              {t.areaLabel}
            </label>
            <select
              id="dash-area"
              value={area}
              onChange={(e) => setArea(e.target.value)}
              className="mt-1 min-h-[48px] w-full rounded-xl border border-line bg-white px-3 py-2 text-base"
            >
              {PUNE_AREAS.map((a) => (
                <option key={a.name} value={a.name}>
                  {a.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="dash-skills" className="block text-sm font-semibold text-ink">
            {t.skillsLabel}
          </label>
          <input
            id="dash-skills"
            type="text"
            value={skillsText}
            onChange={(e) => setSkillsText(e.target.value)}
            className="mt-1 min-h-[48px] w-full rounded-xl border border-line bg-white px-3 py-2 text-base"
          />
        </div>

        <div>
          <label htmlFor="dash-bio" className="block text-sm font-semibold text-ink">
            {t.bioLocalLabel}
          </label>
          <textarea
            id="dash-bio"
            rows={2}
            value={bioLocal}
            onChange={(e) => setBioLocal(e.target.value)}
            className="mt-1 w-full rounded-xl border border-line bg-white px-3 py-2 text-base"
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="dash-phone" className="block text-sm font-semibold text-ink">
              {t.phoneLabel}
            </label>
            <input
              id="dash-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="mt-1 min-h-[48px] w-full rounded-xl border border-line bg-white px-3 py-2 text-base"
            />
          </div>
          <label className="flex min-h-[48px] items-center gap-2 pt-5 text-sm font-medium text-ink">
            <input
              type="checkbox"
              checked={showPhone}
              onChange={(e) => setShowPhone(e.target.checked)}
              className="h-5 w-5 rounded border-line text-brand-teal"
            />
            <span>{t.showPhoneLabel}</span>
          </label>
        </div>

        <Button type="submit" variant="teal" size="md" loading={saving}>
          <Save className="h-4 w-4" aria-hidden="true" />
          <span>Save Profile Changes</span>
        </Button>

        {/* Demo phone OTP */}
        {!worker.phone_verified ? (
          <div className="rounded-xl border border-teal-200 bg-teal-50/60 p-3.5 space-y-2">
            <div className="flex items-center gap-1.5 text-sm font-bold text-brand-teal">
              <BadgeCheck className="h-4 w-4" aria-hidden="true" />
              <span>{t.verifyOtpDemoTitle}</span>
            </div>
            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                placeholder="123456"
                aria-label="Demo OTP code"
                className="min-h-[44px] w-32 rounded-xl border border-line bg-white px-3 text-sm"
              />
              <Button type="button" variant="secondary" size="md" onClick={handleDemoOtp}>
                {t.verifyOtpBtn}
              </Button>
            </div>
          </div>
        ) : null}
      </form>

      {/* Summary of verifications */}
      {initialVerifications.length > 0 ? (
        <section className="rounded-2xl border border-line bg-surface p-5 shadow-sm space-y-2">
          <h2 className="text-base font-bold text-ink">
            {t.confirmedVerifications}: {initialVerifications.filter((v) => v.status === 'confirmed').length} •{' '}
            {t.pendingVerifications}: {initialVerifications.filter((v) => v.status === 'pending').length}
          </h2>
        </section>
      ) : null}
    </div>
  );
}
