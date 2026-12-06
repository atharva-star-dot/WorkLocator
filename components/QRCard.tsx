'use client';

import Image from 'next/image';
import QRCode from 'qrcode';
import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { useT } from './LanguageProvider';

export function QRCard({
  workerCode,
  initialDataUrl,
  profileUrl,
}: {
  workerCode: string;
  initialDataUrl?: string;
  profileUrl?: string;
}) {
  const { t } = useT();
  const [dataUrl, setDataUrl] = useState<string>(initialDataUrl || '');

  useEffect(() => {
    if (initialDataUrl) {
      setDataUrl(initialDataUrl);
      return;
    }
    const siteBase = process.env.NEXT_PUBLIC_SITE_URL?.trim();
    const target =
      profileUrl ||
      (siteBase
        ? `${siteBase.replace(/\/$/, '')}/w/${workerCode}`
        : typeof window !== 'undefined'
          ? `${window.location.origin}/w/${workerCode}`
          : `http://localhost:3000/w/${workerCode}`);

    QRCode.toDataURL(target, { width: 220, margin: 1 })
      .then(setDataUrl)
      .catch(() => undefined);
  }, [initialDataUrl, profileUrl, workerCode]);

  if (!dataUrl) {
    return <div className="h-44 w-44 animate-pulse rounded-2xl bg-gray-200" />;
  }

  return (
    <div className="inline-flex flex-col items-center gap-2 rounded-2xl border border-line bg-white p-3 shadow-sm">
      <Image
        src={dataUrl}
        alt={`QR code for ${workerCode}`}
        width={176}
        height={176}
        unoptimized
        className="h-44 w-44 rounded-xl"
      />
      <a
        href={dataUrl}
        download={`${workerCode}-qr.png`}
        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-canvas px-3 py-1.5 text-xs font-semibold text-brand-teal hover:bg-teal-50 print:hidden"
      >
        <Download className="h-4 w-4" aria-hidden="true" />
        <span>{t.downloadQrBtn}</span>
      </a>
    </div>
  );
}
