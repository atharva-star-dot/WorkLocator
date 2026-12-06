'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Camera,
  CheckCircle2,
  CreditCard,
  Keyboard,
  LocateFixed,
  Shield,
  UserCheck,
} from 'lucide-react';
import { useT } from '@/components/LanguageProvider';
import { QRCard } from '@/components/QRCard';
import { VoiceRecorder } from '@/components/VoiceRecorder';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import type { VoiceProfileAI } from '@/lib/ai/schemas';
import type { Worker } from '@/lib/db/types';
import { findPuneArea, PUNE_AREAS } from '@/lib/geo';
import { translateTrade } from '@/lib/i18n';
import { AVAILABILITIES, TRADES, type Availability, type Lang, type Trade } from '@/lib/validation';

type Step = 'lang' | 'voice' | 'form' | 'done';

export default function OnboardPage() {
  const router = useRouter();
  const { lang, setLang, t } = useT();
  const { showToast } = useToast();

  const startTimeRef = useRef<number>(Date.now());
  const [step, setStep] = useState<Step>('lang');
  const [fallbackBanner, setFallbackBanner] = useState<string>('');
  const [saving, setSaving] = useState(false);
  const [createdWorker, setCreatedWorker] = useState<Worker | null>(null);

  const [name, setName] = useState('');
  const [trade, setTrade] = useState<Trade>('plumber');
  const [skillsText, setSkillsText] = useState('');
  const [yearsExp, setYearsExp] = useState('3');
  const [area, setArea] = useState('Kothrud');
  const [lat, setLat] = useState<number | null>(18.5074);
  const [lng, setLng] = useState<number | null>(73.8077);
  const [locCaptured, setLocCaptured] = useState(false);
  const [availability, setAvailability] = useState<Availability>('available');
  const [preferredWork, setPreferredWork] = useState('both');
  const [bioLocal, setBioLocal] = useState('');
  const [bioEn, setBioEn] = useState('');
  const [phone, setPhone] = useState('');
  const [showPhone, setShowPhone] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleSelectLanguage = (picked: Lang) => {
    setLang(picked);
    startTimeRef.current = Date.now();
    setStep('voice');
  };

  const applyVoiceResult = (data: VoiceProfileAI) => {
    if (data.name) setName(data.name);
    if (data.trade) setTrade(data.trade);
    if (data.skills?.length) setSkillsText(data.skills.join(', '));
    if (typeof data.years_experience === 'number') {
      setYearsExp(String(data.years_experience));
    }
    if (data.area) {
      const matched = findPuneArea(data.area);
      setArea(matched?.name ?? data.area);
      if (matched) {
        setLat(matched.lat);
        setLng(matched.lng);
      }
    }
    if (data.availability) setAvailability(data.availability);
    if (data.bio_local) setBioLocal(data.bio_local);
    if (data.bio_en) setBioEn(data.bio_en);
    setFallbackBanner('');
    setStep('form');
  };

  const handleVoiceFallback = (reason: string) => {
    setFallbackBanner(reason);
    setStep('form');
  };

  const handleAreaChange = (val: string) => {
    setArea(val);
    const matched = findPuneArea(val);
    if (matched) {
      setLat(matched.lat);
      setLng(matched.lng);
    }
  };

  const handleGeolocate = () => {
    if (!navigator.geolocation) {
      showToast('Location unavailable — choose your Pune area below.', 'info');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLat(pos.coords.latitude);
        setLng(pos.coords.longitude);
        setLocCaptured(true);
        showToast(t.locationCaptured, 'success');
      },
      () => {
        showToast('Permission denied — select your Pune area below.', 'info');
      },
      { timeout: 8000 }
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || password.length < 6) {
      showToast('Please enter your name, login email/mobile, and a 6+ char password.', 'error');
      return;
    }
    setSaving(true);
    try {
      const skills = skillsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const durationMs = Math.max(1000, Date.now() - startTimeRef.current);
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          trade,
          skills,
          years_experience: Number(yearsExp) || 0,
          area,
          city: 'Pune',
          lat,
          lng,
          availability,
          preferred_work: preferredWork,
          language: lang,
          bio_local: bioLocal.trim() || bioEn.trim() || null,
          bio_en: bioEn.trim() || bioLocal.trim() || null,
          phone: phone.trim() || null,
          show_phone: showPhone,
          email: email.trim(),
          password,
          duration_ms: durationMs,
        }),
      });
      const json = (await res.json()) as { worker?: Worker; signedIn?: boolean; error?: string };
      if (!res.ok || !json.worker) {
        throw new Error(json.error || 'Could not create profile');
      }

      // Ensure the newly created worker session cookie is active immediately
      let isSignedIn = Boolean(json.signedIn);
      if (!isSignedIn) {
        const meRes = await fetch('/api/auth/me');
        if (meRes.ok) {
          const meJson = (await meRes.json()) as { user: { id: string } | null };
          isSignedIn = Boolean(meJson.user);
        }
      }
      if (!isSignedIn) {
        await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: email.trim(), password }),
        });
      }

      setCreatedWorker(json.worker);
      setStep('done');
      router.refresh();
      showToast(t.onboardSuccessTitle, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Save failed', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-ink">{t.onboardTitle}</h1>
        {step !== 'lang' && step !== 'done' ? (
          <button
            type="button"
            onClick={() => setStep(step === 'form' ? 'voice' : 'lang')}
            className="inline-flex min-h-[44px] items-center gap-1 rounded-xl px-3 text-sm font-semibold text-brand-teal hover:bg-teal-50"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{t.backBtn}</span>
          </button>
        ) : null}
      </div>

      {/* Step 1: Language selection */}
      {step === 'lang' ? (
        <section className="rounded-2xl border border-line bg-surface p-5 shadow-sm space-y-4">
          <div>
            <h2 className="text-xl font-bold text-ink">{t.pickLangTitle}</h2>
            <p className="mt-1 text-sm text-muted">{t.pickLangSubtitle}</p>
          </div>
          <div className="grid gap-3">
            <button
              type="button"
              onClick={() => handleSelectLanguage('hi')}
              className="flex min-h-[64px] items-center justify-between rounded-2xl border-2 border-brand-saffron bg-orange-50/60 px-5 py-4 text-left hover:bg-orange-100/70 focus:outline-none focus:ring-2 focus:ring-brand-teal"
            >
              <div>
                <div className="text-xl font-bold text-ink">हिन्दी</div>
                <div className="text-xs font-medium text-muted">Hindi — बोलकर प्रोफ़ाइल बनाएं</div>
              </div>
              <span className="rounded-full bg-brand-saffron px-3 py-1 text-xs font-bold text-ink">
                चुनें
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleSelectLanguage('mr')}
              className="flex min-h-[64px] items-center justify-between rounded-2xl border-2 border-brand-teal bg-teal-50/50 px-5 py-4 text-left hover:bg-teal-100/60 focus:outline-none focus:ring-2 focus:ring-brand-teal"
            >
              <div>
                <div className="text-xl font-bold text-ink">मराठी</div>
                <div className="text-xs font-medium text-muted">Marathi — बोलून प्रोफाइल तयार करा</div>
              </div>
              <span className="rounded-full bg-brand-teal px-3 py-1 text-xs font-bold text-white">
                निवडा
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleSelectLanguage('en')}
              className="flex min-h-[64px] items-center justify-between rounded-2xl border-2 border-line bg-surface px-5 py-4 text-left hover:bg-canvas focus:outline-none focus:ring-2 focus:ring-brand-teal"
            >
              <div>
                <div className="text-xl font-bold text-ink">English</div>
                <div className="text-xs font-medium text-muted">Speak or type in English</div>
              </div>
              <span className="rounded-full bg-ink px-3 py-1 text-xs font-bold text-white">
                Select
              </span>
            </button>
          </div>
        </section>
      ) : null}

      {/* Step 2: Voice intro */}
      {step === 'voice' ? (
        <section className="rounded-2xl border border-line bg-surface p-5 shadow-sm space-y-5">
          <div>
            <h2 className="text-xl font-bold text-ink">{t.voiceStepTitle}</h2>
            <p className="mt-1.5 rounded-xl bg-canvas p-3 text-sm font-medium text-ink">
              {t.voiceHint}
            </p>
          </div>

          <VoiceRecorder<VoiceProfileAI>
            endpoint="/api/ai/profile-from-voice"
            onResult={(data) => applyVoiceResult(data)}
            onFallback={handleVoiceFallback}
          />

          <div className="flex items-start gap-2 rounded-xl bg-teal-50/70 p-3 text-xs text-brand-teal-dark">
            <Shield className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t.voicePrivacy}</span>
          </div>

          <div className="border-t border-line pt-4">
            <Button
              type="button"
              variant="secondary"
              size="lg"
              fullWidth
              onClick={() => {
                setFallbackBanner('');
                setStep('form');
              }}
            >
              <Keyboard className="h-5 w-5" aria-hidden="true" />
              <span>{t.switchToManual}</span>
            </Button>
          </div>
        </section>
      ) : null}

      {/* Step 3: Review & edit form */}
      {step === 'form' ? (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-line bg-surface p-5 shadow-sm space-y-4"
        >
          <h2 className="text-xl font-bold text-ink">{t.reviewTitle}</h2>

          {fallbackBanner ? (
            <div
              role="status"
              className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900"
            >
              {fallbackBanner}
            </div>
          ) : null}

          <div>
            <label htmlFor="onboard-name" className="block text-sm font-semibold text-ink">
              {t.fullName} *
            </label>
            <input
              id="onboard-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Ramesh Shinde"
              className={`mt-1 min-h-[48px] w-full rounded-xl border px-3.5 py-2 text-base focus:outline-none focus:ring-2 focus:ring-brand-teal ${
                !name.trim() ? 'border-brand-saffron bg-orange-50/20' : 'border-line bg-white'
              }`}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="onboard-trade" className="block text-sm font-semibold text-ink">
                {t.tradeLabel} *
              </label>
              <select
                id="onboard-trade"
                value={trade}
                onChange={(e) => setTrade(e.target.value as Trade)}
                className="mt-1 min-h-[48px] w-full rounded-xl border border-line bg-white px-3 py-2 text-base focus:outline-none focus:ring-2 focus:ring-brand-teal"
              >
                {TRADES.map((tr) => (
                  <option key={tr} value={tr}>
                    {translateTrade(t, tr)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="onboard-exp" className="block text-sm font-semibold text-ink">
                {t.experienceLabel}
              </label>
              <input
                id="onboard-exp"
                type="number"
                min={0}
                max={65}
                value={yearsExp}
                onChange={(e) => setYearsExp(e.target.value)}
                className="mt-1 min-h-[48px] w-full rounded-xl border border-line bg-white px-3.5 py-2 text-base focus:outline-none focus:ring-2 focus:ring-brand-teal"
              />
            </div>
          </div>

          <div>
            <label htmlFor="onboard-skills" className="block text-sm font-semibold text-ink">
              {t.skillsLabel}
            </label>
            <input
              id="onboard-skills"
              type="text"
              value={skillsText}
              onChange={(e) => setSkillsText(e.target.value)}
              placeholder="pipe fitting, tap repair, leakage"
              className="mt-1 min-h-[48px] w-full rounded-xl border border-line bg-white px-3.5 py-2 text-base focus:outline-none focus:ring-2 focus:ring-brand-teal"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="onboard-area" className="block text-sm font-semibold text-ink">
                {t.areaLabel}
              </label>
              <select
                id="onboard-area"
                value={area}
                onChange={(e) => handleAreaChange(e.target.value)}
                className="mt-1 min-h-[48px] w-full rounded-xl border border-line bg-white px-3 py-2 text-base focus:outline-none focus:ring-2 focus:ring-brand-teal"
              >
                {PUNE_AREAS.map((a) => (
                  <option key={a.name} value={a.name}>
                    {a.name} ({a.labelHi})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-end">
              <Button
                type="button"
                variant="secondary"
                size="md"
                fullWidth
                onClick={handleGeolocate}
              >
                <LocateFixed className="h-4 w-4" aria-hidden="true" />
                <span>{locCaptured ? t.locationCaptured : t.useMyLocation}</span>
              </Button>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="onboard-avail" className="block text-sm font-semibold text-ink">
                {t.availabilityLabel}
              </label>
              <select
                id="onboard-avail"
                value={availability}
                onChange={(e) => setAvailability(e.target.value as Availability)}
                className="mt-1 min-h-[48px] w-full rounded-xl border border-line bg-white px-3 py-2 text-base focus:outline-none focus:ring-2 focus:ring-brand-teal"
              >
                {AVAILABILITIES.map((av) => (
                  <option key={av} value={av}>
                    {av}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="onboard-pref" className="block text-sm font-semibold text-ink">
                {t.preferredWorkLabel}
              </label>
              <select
                id="onboard-pref"
                value={preferredWork}
                onChange={(e) => setPreferredWork(e.target.value)}
                className="mt-1 min-h-[48px] w-full rounded-xl border border-line bg-white px-3 py-2 text-base focus:outline-none focus:ring-2 focus:ring-brand-teal"
              >
                <option value="both">Daily wage &amp; Contract</option>
                <option value="daily wage">Daily wage</option>
                <option value="contract">Contract</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="onboard-bio-local" className="block text-sm font-semibold text-ink">
              {t.bioLocalLabel}
            </label>
            <textarea
              id="onboard-bio-local"
              rows={2}
              value={bioLocal}
              onChange={(e) => setBioLocal(e.target.value)}
              className="mt-1 w-full rounded-xl border border-line bg-white px-3.5 py-2 text-base focus:outline-none focus:ring-2 focus:ring-brand-teal"
            />
          </div>

          <div>
            <label htmlFor="onboard-bio-en" className="block text-sm font-semibold text-ink">
              {t.bioEnLabel}
            </label>
            <textarea
              id="onboard-bio-en"
              rows={2}
              value={bioEn}
              onChange={(e) => setBioEn(e.target.value)}
              className="mt-1 w-full rounded-xl border border-line bg-white px-3.5 py-2 text-base focus:outline-none focus:ring-2 focus:ring-brand-teal"
            />
          </div>

          <div className="space-y-3 rounded-xl border border-line bg-canvas p-4">
            <div>
              <label htmlFor="onboard-phone" className="block text-sm font-semibold text-ink">
                {t.phoneLabel}
              </label>
              <input
                id="onboard-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="9822012345"
                className="mt-1 min-h-[48px] w-full rounded-xl border border-line bg-white px-3.5 py-2 text-base focus:outline-none focus:ring-2 focus:ring-brand-teal"
              />
            </div>

            <label className="flex min-h-[44px] items-center gap-2.5 text-sm font-medium text-ink">
              <input
                type="checkbox"
                checked={showPhone}
                onChange={(e) => setShowPhone(e.target.checked)}
                className="h-5 w-5 rounded border-line text-brand-teal focus:ring-brand-teal"
              />
              <span>{t.showPhoneLabel}</span>
            </label>

            <div>
              <label htmlFor="onboard-email" className="block text-sm font-semibold text-ink">
                {t.emailOrPhoneLabel} *
              </label>
              <input
                id="onboard-email"
                type="text"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="9822012345 or ramesh@example.com"
                className="mt-1 min-h-[48px] w-full rounded-xl border border-line bg-white px-3.5 py-2 text-base focus:outline-none focus:ring-2 focus:ring-brand-teal"
              />
            </div>

            <div>
              <label htmlFor="onboard-password" className="block text-sm font-semibold text-ink">
                {t.passwordLabel} *
              </label>
              <input
                id="onboard-password"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 min-h-[48px] w-full rounded-xl border border-line bg-white px-3.5 py-2 text-base focus:outline-none focus:ring-2 focus:ring-brand-teal"
              />
            </div>
          </div>

          <Button type="submit" variant="primary" size="xl" fullWidth loading={saving}>
            {saving ? t.saving : t.saveProfile}
          </Button>
        </form>
      ) : null}

      {/* Step 4: Success screen */}
      {step === 'done' && createdWorker ? (
        <section className="rounded-2xl border border-teal-200 bg-surface p-6 text-center shadow-sm space-y-5">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-green-50 text-success">
            <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-ink">{t.onboardSuccessTitle}</h2>
            <p className="mt-1 font-mono text-lg font-bold text-brand-teal">
              {createdWorker.worker_code}
            </p>
          </div>

          <QRCard workerCode={createdWorker.worker_code} />

          <div className="grid gap-3">
            <Link
              href="/dashboard/worker#add-portfolio"
              className="flex min-h-[56px] items-center justify-center gap-2 rounded-2xl bg-brand-saffron px-5 py-3 text-lg font-bold text-ink hover:bg-orange-400"
            >
              <Camera className="h-5 w-5" aria-hidden="true" />
              <span>{t.addFirstPhoto}</span>
            </Link>
            <Link
              href={`/w/${createdWorker.worker_code}`}
              className="flex min-h-[52px] items-center justify-center gap-2 rounded-2xl bg-brand-teal px-5 py-3 text-base font-bold text-white hover:bg-brand-teal-dark"
            >
              <UserCheck className="h-5 w-5" aria-hidden="true" />
              <span>{t.viewPublicProfile}</span>
            </Link>
            <Link
              href={`/card/${createdWorker.worker_code}`}
              className="flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border border-line bg-surface px-5 py-3 text-base font-semibold text-ink hover:bg-canvas"
            >
              <CreditCard className="h-5 w-5" aria-hidden="true" />
              <span>{t.openIdCard}</span>
            </Link>
          </div>
        </section>
      ) : null}
    </div>
  );
}
