import { redirect } from 'next/navigation';
import { WorkerDashboardClient } from '@/components/WorkerDashboardClient';
import {
  getPortfolioByWorker,
  getSessionUser,
  getVerificationsByWorker,
  getWorkerApplications,
  getWorkerByUserId,
} from '@/lib/db';

export const dynamic = 'force-dynamic';

export default async function WorkerDashboardPage() {
  const user = await getSessionUser();
  if (!user) {
    redirect('/login');
  }
  const worker = await getWorkerByUserId(user.id);
  if (!worker) {
    redirect('/onboard');
  }

  const [portfolio, verifications, applications] = await Promise.all([
    getPortfolioByWorker(worker.id),
    getVerificationsByWorker(worker.id),
    getWorkerApplications(worker.id),
  ]);

  return (
    <WorkerDashboardClient
      initialWorker={worker}
      initialPortfolio={portfolio}
      initialVerifications={verifications}
      initialApplications={applications}
    />
  );
}
