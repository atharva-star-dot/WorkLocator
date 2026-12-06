import { notFound } from 'next/navigation';
import { JobManageClient } from '@/components/JobManageClient';
import { getJobApplications, getJobById, getJobPrivate } from '@/lib/db';

export const dynamic = 'force-dynamic';

export default async function JobDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ key?: string }>;
}) {
  const { id } = await params;
  const { key } = await searchParams;

  const job = await getJobById(id);
  if (!job) notFound();

  const priv = key ? await getJobPrivate(job.id) : null;
  const canManage = Boolean(key && priv?.manage_key && key === priv.manage_key);
  const applications = canManage ? await getJobApplications(job.id) : [];

  const safeJob = { ...job, manage_key: undefined, posted_by_phone: undefined };
  return (
    <JobManageClient
      job={safeJob}
      initialApplications={applications}
      manageKey={canManage ? key : undefined}
    />
  );
}
