import React from 'react';
import Link from 'next/link';
import { SearchX } from 'lucide-react';

export function EmptyState({
  title,
  actionLabel,
  actionHref,
  onAction,
}: {
  title: string;
  actionLabel?: string;
  actionHref?: string;
  onAction?: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-line bg-surface p-8 text-center shadow-sm">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-teal-50 text-brand-teal">
        <SearchX className="h-6 w-6" aria-hidden="true" />
      </div>
      <p className="mb-4 max-w-sm text-base font-medium text-ink">{title}</p>
      {actionLabel && actionHref ? (
        <Link
          href={actionHref}
          className="inline-flex min-h-[48px] items-center justify-center rounded-2xl bg-brand-teal px-5 py-2.5 text-base font-semibold text-white hover:bg-brand-teal-dark"
        >
          {actionLabel}
        </Link>
      ) : null}
      {actionLabel && onAction ? (
        <button
          type="button"
          onClick={onAction}
          className="inline-flex min-h-[48px] items-center justify-center rounded-2xl bg-brand-teal px-5 py-2.5 text-base font-semibold text-white hover:bg-brand-teal-dark"
        >
          {actionLabel}
        </button>
      ) : null}
    </div>
  );
}
