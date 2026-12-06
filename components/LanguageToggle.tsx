'use client';

import { useT } from './LanguageProvider';
import type { Lang } from '@/lib/validation';

const OPTIONS: Array<{ code: Lang; label: string; aria: string }> = [
  { code: 'en', label: 'EN', aria: 'EN — Switch language to English' },
  { code: 'hi', label: 'हिं', aria: 'हिं — भाषा हिंदी में बदलें' },
  { code: 'mr', label: 'मरा', aria: 'मरा — भाषा मराठीत बदला' },
];

export function LanguageToggle() {
  const { lang, setLang } = useT();

  return (
    <div
      role="group"
      aria-label="Language selector"
      className="inline-flex items-center rounded-full border border-line bg-canvas p-1"
    >
      {OPTIONS.map((opt) => {
        const active = lang === opt.code;
        return (
          <button
            key={opt.code}
            type="button"
            aria-label={opt.aria}
            aria-pressed={active}
            onClick={() => setLang(opt.code)}
            className={`min-h-[38px] min-w-[44px] rounded-full px-3 text-sm font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-brand-teal ${
              active
                ? 'bg-brand-teal text-white shadow-sm'
                : 'text-ink hover:bg-white'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
