import { JobsListClient } from '@/components/JobsListClient';
import {
  getSessionUser,
  getWorkerApplications,
  getWorkerByUserId,
  listJobs,
} from '@/lib/db';

export const dynamic = 'force-dynamic';

export default async function JobsPage() {
  const [jobs, session] = await Promise.all([listJobs(), getSessionUser()]);
  const safeJobs = jobs.map((j) => ({ ...j, manage_key: undefined }));

  let appliedJobIds: string[] = [];
  let isWorkerLoggedIn = false;

  if (session) {
    const worker = await getWorkerByUserId(session.id);
    if (worker) {
      isWorkerLoggedIn = true;
      const apps = await getWorkerApplications(worker.id);
      appliedJobIds = apps.map((a) => a.job_id);
    }
  }

  return (
    <JobsListClient
      initialJobs={safeJobs}
      appliedJobIds={appliedJobIds}
      isWorkerLoggedIn={isWorkerLoggedIn}
    />
  );
}
