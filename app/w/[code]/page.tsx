import { notFound } from 'next/navigation';
import QRCode from 'qrcode';
import { PublicProfileClient } from '@/components/PublicProfileClient';
import {
  getPortfolioByWorker,
  getVerificationsByWorker,
  getWorkerByCode,
} from '@/lib/db';

export const dynamic = 'force-dynamic';

export default async function WorkerProfilePage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const worker = await getWorkerByCode(code);
  if (!worker) {
    notFound();
  }

  const [portfolio, verifications] = await Promise.all([
    getPortfolioByWorker(worker.id),
    getVerificationsByWorker(worker.id),
  ]);

  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
  const profileUrl = `${baseUrl.replace(/\/$/, '')}/w/${worker.worker_code}`;
  const qrDataUrl = await QRCode.toDataURL(profileUrl, { width: 220, margin: 1 });

  return (
    <PublicProfileClient
      worker={worker}
      portfolio={portfolio}
      verifications={verifications}
      qrDataUrl={qrDataUrl}
      profileUrl={profileUrl}
    />
  );
}
