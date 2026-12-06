'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, CheckCircle2, IndianRupee, MapPin } from 'lucide-react';
import type { Application, Job } from '@/lib/db/types';
import { useT } from './LanguageProvider';
import { Button } from './ui/Button';
import { useToast } from './ui/Toast';

export function JobManageClient({
  job,
  initialApplications,
  manageKey,
}: {
  job: Job;
  initialApplications: Application[];
  manageKey?: string;
}) {
  const { t } = useT();
  const { showToast } = useToast();
  const [apps, setApps] = useState(initialApplications);

  const updateStatus = async (appId: string, status: 'shortlisted' | 'hired' | 'rejected') => {
    if (!manageKey) return;
    try {
      const res = await fetch(`/api/jobs/${job.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key: manageKey, application_id: appId, status }),
      });
      if (!res.ok) throw new Error('Failed');
      setApps((prev) =>
        prev.map((a) => (a.id === appId ? { ...a, status } : a))
      );
      showToast(`Applicant marked ${status}`, 'success');
    } catch {
      showToast('Could not update applicant status', 'error');
    }
  };

  return (
    <div className="space-y-5">
      <Link
        href="/jobs"
        className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-brand-teal hover:underline"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>{t.jobsTitle}</span>
      </Link>

      <section className="rounded-2xl border border-line bg-surface p-5 shadow-sm space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <h1 className="text-2xl font-bold text-ink">{job.title || job.description.slice(0, 60)}</h1>
          <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-bold uppercase text-brand-teal">
            {job.status}
          </span>
        </div>
        <p className="text-base text-ink">{job.description}</p>
        <div className="flex flex-wrap gap-3 text-xs font-medium text-muted">
          {job.location_text ? (
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              {job.location_text}
            </span>
          ) : null}
          {job.budget ? (
            <span className="inline-flex items-center gap-1">
              <IndianRupee className="h-3.5 w-3.5" aria-hidden="true" />
              {job.budget}
            </span>
          ) : null}
        </div>
      </section>

      {manageKey ? (
        <section className="rounded-2xl border border-line bg-surface p-5 shadow-sm space-y-3">
          <h2 className="text-lg font-bold text-ink">Applicants ({apps.length})</h2>
          {apps.length === 0 ? (
            <p className="text-sm text-muted">No workers have applied yet.</p>
          ) : (
            <ul className="space-y-3">
              {apps.map((a) => (
                <li
                  key={a.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-canvas p-3"
                >
                  <div>
                    <Link
                      href={`/w/${a.worker?.worker_code || ''}`}
                      className="font-bold text-brand-teal hover:underline"
                    >
                      {a.worker?.name || 'Worker'}
                    </Link>
                    <div className="text-xs text-muted capitalize">Status: {a.status}</div>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      size="md"
                      variant="secondary"
                      onClick={() => updateStatus(a.id, 'shortlisted')}
                    >
                      Shortlist
                    </Button>
                    <Button
                      type="button"
                      size="md"
                      variant="teal"
                      onClick={() => updateStatus(a.id, 'hired')}
                    >
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      <span>Hire</span>
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}
    </div>
  );
}
