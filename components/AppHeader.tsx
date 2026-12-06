'use client';

import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';
import { useT } from './LanguageProvider';
import { LanguageToggle } from './LanguageToggle';

export function AppHeader() {
  const { t } = useT();

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-surface/95 backdrop-blur print:hidden">
      <div className="mx-auto flex max-w-3xl items-center justify-between gap-2 px-4 py-2.5">
        <Link
          href="/"
          className="flex min-h-[44px] items-center gap-2 rounded-xl px-1 font-bold text-brand-teal focus:outline-none focus:ring-2 focus:ring-brand-teal"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-teal text-white">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="text-lg tracking-tight">{t.appName}</span>
        </Link>
        <LanguageToggle />
      </div>
    </header>
  );
}
