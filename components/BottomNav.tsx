'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Briefcase, Home, Search, UserCheck } from 'lucide-react';
import { useT } from './LanguageProvider';

export function BottomNav() {
  const pathname = usePathname();
  const { t } = useT();

  const items = [
    { href: '/', label: t.navHome, icon: Home, match: (p: string) => p === '/' },
    {
      href: '/workers',
      label: t.navFind,
      icon: Search,
      match: (p: string) => p.startsWith('/workers') || p.startsWith('/w/'),
    },
    {
      href: '/jobs',
      label: t.navJobs,
      icon: Briefcase,
      match: (p: string) => p.startsWith('/jobs'),
    },
    {
      href: '/dashboard/worker',
      label: t.navMe,
      icon: UserCheck,
      match: (p: string) =>
        p.startsWith('/dashboard') || p.startsWith('/onboard') || p.startsWith('/login'),
    },
  ];

  return (
    <nav
      aria-label="Primary bottom navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 backdrop-blur print:hidden"
    >
      <div className="mx-auto grid max-w-3xl grid-cols-4">
        {items.map((item) => {
          const active = item.match(pathname);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex min-h-[58px] flex-col items-center justify-center gap-0.5 px-2 py-1.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-inset focus:ring-brand-teal ${
                active ? 'text-brand-teal' : 'text-muted hover:text-ink'
              }`}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
