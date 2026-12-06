import type { Metadata, Viewport } from 'next';
import { cookies } from 'next/headers';
import { Noto_Sans, Noto_Sans_Devanagari } from 'next/font/google';
import { AppHeader } from '@/components/AppHeader';
import { BottomNav } from '@/components/BottomNav';
import { LanguageProvider } from '@/components/LanguageProvider';
import { ToastProvider } from '@/components/ui/Toast';
import { normalizeLang } from '@/lib/i18n';
import './globals.css';

const notoSans = Noto_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-noto-sans',
  display: 'swap',
});

const notoDevanagari = Noto_Sans_Devanagari({
  subsets: ['devanagari'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-noto-devanagari',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Work Locator — Find the skill. See the work. Trust the worker.',
  description:
    'Voice-first digital identity, real work portfolios, QR ID cards, and verified reputation for India’s skilled workers.',
  manifest: '/manifest.webmanifest',
};

export const viewport: Viewport = {
  themeColor: '#0F766E',
  width: 'device-width',
  initialScale: 1,
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cookieStore = await cookies();
  const initialLang = normalizeLang(cookieStore.get('lang')?.value);

  return (
    <html
      lang={initialLang}
      className={`${notoSans.variable} ${notoDevanagari.variable}`}
    >
      <body className="min-h-screen bg-canvas font-sans text-ink antialiased">
        <LanguageProvider initialLang={initialLang}>
          <ToastProvider>
            <div className="flex min-h-screen flex-col overflow-x-hidden pb-20 print:pb-0">
              <AppHeader />
              <main className="mx-auto w-full min-w-0 max-w-3xl flex-1 px-4 py-5 print:max-w-none print:p-0">
                {children}
              </main>
              <BottomNav />
            </div>
          </ToastProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
