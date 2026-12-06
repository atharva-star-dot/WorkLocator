import { notFound } from 'next/navigation';
import QRCode from 'qrcode';
import { PrintCardClient } from '@/components/PrintCardClient';
import { getWorkerByCode } from '@/lib/db';

export const dynamic = 'force-dynamic';

export default async function WorkerCardPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const worker = await getWorkerByCode(code);
  if (!worker) {
    notFound();
  }

  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
  const profileUrl = `${baseUrl.replace(/\/$/, '')}/w/${worker.worker_code}`;
  const qrDataUrl = await QRCode.toDataURL(profileUrl, { width: 220, margin: 1 });

  return <PrintCardClient worker={worker} qrDataUrl={qrDataUrl} />;
}
