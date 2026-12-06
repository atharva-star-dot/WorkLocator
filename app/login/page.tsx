'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertCircle, LogIn, Sparkles } from 'lucide-react';
import { useT } from '@/components/LanguageProvider';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';

interface LoginErrorState {
  code: string;
  message: string;
}

export default function LoginPage() {
  const router = useRouter();
  const { t } = useT();
  const { showToast } = useToast();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [loginError, setLoginError] = useState<LoginErrorState | null>(null);

  const submitLogin = async (loginEmail: string, loginPass: string) => {
    setLoading(true);
    setLoginError(null);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginEmail, password: loginPass }),
      });

      let json: { error?: string; code?: string } = {};
      try {
        json = (await res.json()) as { error?: string; code?: string };
      } catch {
        // Non-JSON error response
      }

      if (!res.ok) {
        const code =
          json.code || (res.status >= 500 ? 'network' : 'invalid_credentials');
        const message = json.error || `Login failed (HTTP ${res.status})`;
        setLoginError({ code, message });
        showToast(`[${code}] ${message}`, 'error');
        return;
      }

      router.push('/dashboard/worker');
      router.refresh();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Network error reaching authentication service';
      setLoginError({ code: 'network', message });
      showToast(`[network] ${message}`, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void submitLogin(email, password);
  };

  const handleDemoFill = () => {
    setEmail('demo.worker@worklocator.app');
    setPassword('Demo@1234');
    void submitLogin('demo.worker@worklocator.app', 'Demo@1234');
  };

  return (
    <div className="mx-auto max-w-md space-y-5">
      <div className="rounded-2xl border border-line bg-surface p-6 shadow-sm space-y-4">
        <div>
          <h1 className="text-2xl font-bold text-ink">{t.loginTitle}</h1>
          <p className="mt-1 text-sm text-muted">{t.loginSubtitle}</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {loginError ? (
            <div
              role="alert"
              data-testid="login-error"
              className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-900"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger" aria-hidden="true" />
              <div className="space-y-0.5">
                <div className="font-mono text-xs font-bold uppercase text-danger">
                  {loginError.code}
                </div>
                <p className="font-medium">{loginError.message}</p>
              </div>
            </div>
          ) : null}

          <div>
            <label htmlFor="login-email" className="block text-sm font-semibold text-ink">
              {t.emailOrPhoneLabel}
            </label>
            <input
              id="login-email"
              type="text"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 min-h-[48px] w-full rounded-xl border border-line bg-white px-3.5 py-2 text-base focus:outline-none focus:ring-2 focus:ring-brand-teal"
            />
          </div>

          <div>
            <label htmlFor="login-password" className="block text-sm font-semibold text-ink">
              {t.passwordLabel}
            </label>
            <input
              id="login-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 min-h-[48px] w-full rounded-xl border border-line bg-white px-3.5 py-2 text-base focus:outline-none focus:ring-2 focus:ring-brand-teal"
            />
          </div>

          <Button type="submit" variant="teal" size="lg" fullWidth loading={loading}>
            <LogIn className="h-5 w-5" aria-hidden="true" />
            <span>{t.loginBtn}</span>
          </Button>
        </form>

        <div className="rounded-xl bg-canvas p-3 text-xs text-muted space-y-2">
          <p className="font-medium text-ink">{t.demoLoginHint}</p>
          <Button type="button" variant="secondary" size="md" fullWidth onClick={handleDemoFill}>
            <Sparkles className="h-4 w-4 text-brand-saffron" aria-hidden="true" />
            <span>One-tap Demo Worker Login</span>
          </Button>
        </div>

        <div className="border-t border-line pt-3 text-center">
          <Link
            href="/onboard"
            className="inline-flex min-h-[44px] items-center font-semibold text-brand-saffron-dark hover:underline"
          >
            {t.noAccountYet} →
          </Link>
        </div>
      </div>
    </div>
  );
}
