'use client';

import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft, Download, Printer, ShieldCheck } from 'lucide-react';
import type { Worker } from '@/lib/db/types';
import { translateTrade } from '@/lib/i18n';
import { useT } from './LanguageProvider';
import { Button } from './ui/Button';

export function PrintCardClient({
  worker,
  qrDataUrl,
}: {
  worker: Worker;
  qrDataUrl: string;
}) {
  const { t } = useT();
  const initials = worker.name
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();

  return (
    <div className="print-card-page mx-auto max-w-md space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
        <Link
          href={`/w/${worker.worker_code}`}
          className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-brand-teal hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{t.viewPublicProfile}</span>
        </Link>

        <div className="flex items-center gap-2">
          <a
            href={qrDataUrl}
            download={`${worker.worker_code}-qr.png`}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-line bg-surface px-3.5 text-sm font-semibold text-ink hover:bg-canvas"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>{t.downloadQrBtn}</span>
          </a>
          <Button type="button" variant="teal" size="md" onClick={() => window.print()}>
            <Printer className="h-4 w-4" aria-hidden="true" />
            <span>{t.printCardBtn}</span>
          </Button>
        </div>
      </div>

      {/* Front of A6 Card */}
      <div className="mx-auto w-full max-w-[380px] overflow-hidden rounded-2xl border-2 border-brand-teal bg-white shadow-md print:shadow-none">
        <div className="flex items-center justify-between bg-brand-teal px-4 py-3 text-white">
          <div className="flex items-center gap-2 font-bold">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            <span>{t.appName}</span>
          </div>
          <span className="font-mono text-xs font-bold">{worker.worker_code}</span>
        </div>

        <div className="flex flex-col items-center gap-3 p-5 text-center">
          {worker.photo_url ? (
            <Image
              src={worker.photo_url}
              alt={worker.name}
              width={84}
              height={84}
              className="h-20 w-20 rounded-2xl object-cover"
            />
          ) : (
            <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-brand-teal text-2xl font-bold text-white">
              {initials || 'WL'}
            </div>
          )}

          <div>
            <h1 className="text-xl font-bold text-ink">{worker.name}</h1>
            <p className="text-sm font-semibold text-brand-teal">
              {translateTrade(t, worker.trade)} • {worker.area || worker.city}
            </p>
          </div>

          <Image
            src={qrDataUrl}
            alt={`QR code for ${worker.worker_code}`}
            width={168}
            height={168}
            unoptimized
            className="h-40 w-40 rounded-xl border border-line p-1"
          />

          <p className="text-xs font-semibold text-muted">{t.scanToSeeWork}</p>
        </div>
      </div>

      {/* Back of A6 Card */}
      <div className="mx-auto w-full max-w-[380px] rounded-2xl border-2 border-dashed border-line bg-white p-5 text-center shadow-sm print:shadow-none">
        <div className="text-sm font-bold text-brand-teal">{t.appName} — Verified Worker ID</div>
        <p className="mt-1 text-xs text-muted">{t.taglineLocal}</p>

        <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-canvas p-3">
          <div>
            <div className="text-xs text-muted">{t.trustScore}</div>
            <div className="text-xl font-bold text-brand-teal">{worker.trust_score}/100</div>
          </div>
          <div>
            <div className="text-xs text-muted">{t.verifiedJobs}</div>
            <div className="text-xl font-bold text-ink">{worker.verified_jobs}</div>
          </div>
        </div>

        <p className="mt-3 font-mono text-xs text-muted">{worker.worker_code}</p>
      </div>
    </div>
  );
}
