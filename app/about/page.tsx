'use client';

import Link from 'next/link';
import { ArrowRight, Cpu, HeartHandshake, ShieldCheck, Sparkles } from 'lucide-react';
import { useT } from '@/components/LanguageProvider';

export default function AboutPage() {
  const { t } = useT();

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-line bg-surface p-6 shadow-sm space-y-3">
        <h1 className="text-2xl font-bold text-ink">{t.aboutTitle}</h1>
        <p className="text-base text-muted">{t.tagline}</p>
        <p className="text-sm text-ink">
          Work Locator (KAAM-SETU) gives India&apos;s informal skilled workers — masons,
          plumbers, electricians, carpenters, painters, welders, and furniture craftsmen — a
          voice-first digital identity, a visual portfolio of real completed work, a printable QR ID
          card, and verified customer reputation.
        </p>
      </section>

      <section className="rounded-2xl border border-line bg-surface p-5 shadow-sm space-y-3">
        <div className="flex items-center gap-2 text-brand-teal">
          <Cpu className="h-5 w-5" aria-hidden="true" />
          <h2 className="text-lg font-bold text-ink">How AI Is Used Responsibly</h2>
        </div>
        <ul className="list-disc space-y-1.5 pl-5 text-sm text-ink">
          <li>
            <strong>Voice-to-Profile:</strong> Workers speak for 30 seconds in Hindi, Marathi, or
            English; Gemini extracts structured skills, experience, and localized bios. Audio is
            never stored.
          </li>
          <li>
            <strong>Photo-to-Portfolio:</strong> Uploading a completed work photo generates a clear
            title, skill tags, and description in the worker&apos;s language, editable before saving.
          </li>
          <li>
            <strong>Smart Job Matching:</strong> Customer job posts are pre-filtered by trade and
            distance, then ranked with transparent one-line reasons and deterministic fallback
            scoring.
          </li>
        </ul>
      </section>

      <section className="rounded-2xl border border-line bg-surface p-5 shadow-sm space-y-3">
        <div className="flex items-center gap-2 text-brand-saffron">
          <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          <h2 className="text-lg font-bold text-ink">Privacy &amp; Safety First</h2>
        </div>
        <ul className="list-disc space-y-1.5 pl-5 text-sm text-ink">
          <li>No government ID numbers are collected or stored.</li>
          <li>Phone verification is explicitly labeled as a simulated demo flow.</li>
          <li>Workers control whether their phone number is displayed publicly.</li>
          <li>Customer work verifications use single-use, login-free tokens.</li>
        </ul>
      </section>

      <section className="rounded-2xl border border-line bg-surface p-5 shadow-sm space-y-3">
        <div className="flex items-center gap-2 text-brand-teal">
          <HeartHandshake className="h-5 w-5" aria-hidden="true" />
          <h2 className="text-lg font-bold text-ink">Future Work</h2>
        </div>
        <ul className="list-disc space-y-1.5 pl-5 text-sm text-muted">
          <li>WhatsApp conversational onboarding &amp; job alerts bot</li>
          <li>Offline-first PWA caching for low-connectivity job sites</li>
          <li>Partner-led eKYC &amp; vocational skill assessment badges</li>
          <li>Escrow/UPI milestone payments &amp; contractor team management</li>
        </ul>
      </section>

      <div className="flex flex-wrap gap-3">
        <Link
          href="/onboard"
          className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl bg-brand-saffron px-5 text-sm font-bold text-ink"
        >
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          <span>{t.ctaWorker}</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
        <Link
          href="/workers"
          className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl bg-brand-teal px-5 text-sm font-bold text-white"
        >
          <span>{t.ctaCustomer}</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}
