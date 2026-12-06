'use client';

import { useState } from 'react';
import { CheckCircle2, Copy, Link2, MessageCircle, ShieldCheck } from 'lucide-react';
import type { Verification } from '@/lib/db/types';
import { useT } from './LanguageProvider';
import { Button } from './ui/Button';
import { useToast } from './ui/Toast';

export function VerificationRequester({
  initialVerifications,
}: {
  initialVerifications: Verification[];
}) {
  const { t } = useT();
  const { showToast } = useToast();

  const [verifications, setVerifications] = useState<Verification[]>(initialVerifications);
  const [jobTitle, setJobTitle] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [loading, setLoading] = useState(false);
  const [generated, setGenerated] = useState<{
    url: string;
    whatsappUrl: string;
  } | null>(null);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (jobTitle.trim().length < 2) {
      showToast('Please enter the job title.', 'error');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/worker/request-verification', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          job_title: jobTitle.trim(),
          customer_name: customerName.trim() || null,
        }),
      });
      const json = (await res.json()) as {
        verification?: Verification;
        url?: string;
        whatsappUrl?: string;
        error?: string;
      };
      if (!res.ok || !json.verification || !json.url || !json.whatsappUrl) {
        throw new Error(json.error || 'Could not generate link');
      }
      setVerifications((prev) => [json.verification!, ...prev]);
      setGenerated({ url: json.url, whatsappUrl: json.whatsappUrl });
      setJobTitle('');
      setCustomerName('');
      showToast('Verification link ready!', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!generated) return;
    await navigator.clipboard.writeText(generated.url);
    showToast(t.linkCopied, 'success');
  };

  return (
    <section
      id="request-verification"
      className="rounded-2xl border border-line bg-surface p-5 shadow-sm space-y-4"
    >
      <div className="flex items-center gap-2">
        <ShieldCheck className="h-5 w-5 text-brand-teal" aria-hidden="true" />
        <h2 className="text-lg font-bold text-ink">{t.requestVerifyTitle}</h2>
      </div>

      <form onSubmit={handleGenerate} className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="verify-job-title" className="block text-sm font-semibold text-ink">
              {t.jobTitleInput} *
            </label>
            <input
              id="verify-job-title"
              type="text"
              required
              value={jobTitle}
              onChange={(e) => setJobTitle(e.target.value)}
              placeholder="Kitchen tap & pipe repair"
              className="mt-1 min-h-[48px] w-full rounded-xl border border-line bg-white px-3 py-2 text-base"
            />
          </div>

          <div>
            <label htmlFor="verify-customer" className="block text-sm font-semibold text-ink">
              {t.customerNameInput}
            </label>
            <input
              id="verify-customer"
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Sneha"
              className="mt-1 min-h-[48px] w-full rounded-xl border border-line bg-white px-3 py-2 text-base"
            />
          </div>
        </div>

        <Button type="submit" variant="teal" size="md" loading={loading}>
          <Link2 className="h-4 w-4" aria-hidden="true" />
          <span>{t.generateVerifyLink}</span>
        </Button>
      </form>

      {generated ? (
        <div className="rounded-xl border border-teal-200 bg-teal-50/70 p-4 space-y-3">
          <div className="break-all font-mono text-xs font-semibold text-brand-teal-dark" data-testid="generated-verify-url">
            {generated.url}
          </div>
          <div className="flex flex-wrap gap-2">
            <a
              href={generated.whatsappUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-success px-4 text-sm font-bold text-white"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              <span>{t.shareWhatsAppVerify}</span>
            </a>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-line bg-white px-4 text-sm font-semibold text-ink"
            >
              <Copy className="h-4 w-4" aria-hidden="true" />
              <span>{t.copyVerifyLink}</span>
            </button>
          </div>
        </div>
      ) : null}

      {verifications.length > 0 ? (
        <ul className="space-y-2 border-t border-line pt-3">
          {verifications.slice(0, 6).map((v) => (
            <li
              key={v.token}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-canvas px-3 py-2 text-xs"
            >
              <div>
                <span className="font-semibold text-ink">{v.job_title}</span>
                {v.customer_name ? <span className="text-muted"> • {v.customer_name}</span> : null}
              </div>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-bold ${
                  v.status === 'confirmed'
                    ? 'bg-green-50 text-success'
                    : 'bg-amber-50 text-amber-800'
                }`}
              >
                {v.status === 'confirmed' ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Confirmed ({v.rating} ★)</span>
                  </>
                ) : (
                  <span>Pending</span>
                )}
              </span>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
