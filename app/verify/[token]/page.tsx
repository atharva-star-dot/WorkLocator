import { notFound } from 'next/navigation';
import { VerifyClient } from '@/components/VerifyClient';
import { getVerificationByToken } from '@/lib/db';

export const dynamic = 'force-dynamic';

export default async function VerifyTokenPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const found = await getVerificationByToken(token);
  if (!found) notFound();

  return (
    <VerifyClient
      data={{
        token: found.verification.token,
        job_title: found.verification.job_title,
        customer_name: found.verification.customer_name,
        status: found.verification.status,
        rating: found.verification.rating,
        comment: found.verification.comment,
        worker: {
          name: found.worker.name,
          trade: found.worker.trade,
          worker_code: found.worker.worker_code,
          photo_url: found.worker.photo_url,
          area: found.worker.area,
        },
      }}
    />
  );
}
