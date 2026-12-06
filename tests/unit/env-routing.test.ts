import { afterEach, describe, expect, it, vi } from 'vitest';

const {
  supabaseListWorkersMock,
  localListWorkersMock,
  supabaseGetSessionUserMock,
  supabaseGetWorkerByUserIdMock,
  supabaseGetOwnWorkerByUserIdMock,
  supabaseCreateVerificationMock,
} = vi.hoisted(() => ({
  supabaseListWorkersMock: vi.fn(async () => []),
  localListWorkersMock: vi.fn(async () => []),
  supabaseGetSessionUserMock: vi.fn(async () => ({ id: 'u1', email: 'w@test.app' })),
  supabaseGetWorkerByUserIdMock: vi.fn(async () => ({
    id: 'w1',
    user_id: 'u1',
    worker_code: 'WL-PN-0101',
    language: 'en',
  })),
  supabaseGetOwnWorkerByUserIdMock: vi.fn(async () => ({
    id: 'w1',
    user_id: 'u1',
    worker_code: 'WL-PN-0101',
    language: 'en',
  })),
  supabaseCreateVerificationMock: vi.fn(async () => ({
    token: 'tok1234567890abcdef1234',
    worker_id: 'w1',
    job_title: 'Tap fix',
    customer_name: 'Amit',
    status: 'pending',
    rating: null,
    comment: null,
    created_at: new Date().toISOString(),
    confirmed_at: null,
  })),
}));

vi.mock('@/lib/db/supabase', () => ({
  supabaseListWorkers: supabaseListWorkersMock,
  supabaseGetSessionUser: supabaseGetSessionUserMock,
  supabaseGetWorkerByUserId: supabaseGetWorkerByUserIdMock,
  supabaseGetOwnWorkerByUserId: supabaseGetOwnWorkerByUserIdMock,
  supabaseCreateVerification: supabaseCreateVerificationMock,
}));

vi.mock('@/lib/db/local', () => ({
  localListWorkers: localListWorkersMock,
}));

import { GET as healthGet } from '@/app/api/health/route';
import { POST as requestVerificationPost } from '@/app/api/worker/request-verification/route';
import { listWorkers } from '@/lib/db';
import { isSupabaseConfigured } from '@/lib/supabase/admin';

describe('Vercel & production Supabase routing, /api/health, no .data fallback, and NEXT_PUBLIC_SITE_URL priority', () => {
  const origUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const origAnon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const origService = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const origVercel = process.env.VERCEL;
  const origNodeEnv = process.env.NODE_ENV;
  const origSiteUrl = process.env.NEXT_PUBLIC_SITE_URL;

  afterEach(() => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = origUrl;
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = origAnon;
    process.env.SUPABASE_SERVICE_ROLE_KEY = origService;
    process.env.VERCEL = origVercel;
    (process.env as Record<string, string | undefined>).NODE_ENV = origNodeEnv;
    process.env.NEXT_PUBLIC_SITE_URL = origSiteUrl;
    supabaseListWorkersMock.mockClear();
    localListWorkersMock.mockClear();
  });

  it('routes to Supabase and never calls local store when Supabase env vars are set', async () => {
    process.env.VERCEL = '1';
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://example.supabase.co';
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'anon-key';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'service-role-key';

    expect(isSupabaseConfigured()).toBe(true);
    await listWorkers({ sort: 'trust' });

    expect(supabaseListWorkersMock).toHaveBeenCalledTimes(1);
    expect(localListWorkersMock).not.toHaveBeenCalled();
  });

  it('throws in NODE_ENV=production instead of falling back to .data when Supabase env vars are missing', async () => {
    delete process.env.VERCEL;
    (process.env as Record<string, string | undefined>).NODE_ENV = 'production';
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;

    expect(isSupabaseConfigured()).toBe(false);
    await expect(listWorkers()).rejects.toThrow(/local \.data fallback is disabled/i);
    expect(localListWorkersMock).not.toHaveBeenCalled();

    const healthRes = await healthGet();
    expect(healthRes.status).toBe(500);
    const healthJson = (await healthRes.json()) as { ok: boolean; error: string };
    expect(healthJson.ok).toBe(false);
    expect(healthJson.error).toMatch(/NODE_ENV=production/);
  });

  it('/api/health returns backend supabase or local accurately', async () => {
    delete process.env.VERCEL;
    (process.env as Record<string, string | undefined>).NODE_ENV = 'test';
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;

    const localRes = await healthGet();
    expect(localRes.status).toBe(200);
    expect(await localRes.json()).toEqual({ ok: true, backend: 'local' });

    process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://example.supabase.co';
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'anon-key';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'service-role-key';

    const supaRes = await healthGet();
    expect(supaRes.status).toBe(200);
    expect(await supaRes.json()).toEqual({ ok: true, backend: 'supabase' });
  });

  it('uses NEXT_PUBLIC_SITE_URL for verification and WhatsApp links even if Origin header differs', async () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://example.supabase.co';
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'anon-key';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'service-role-key';
    process.env.NEXT_PUBLIC_SITE_URL = 'https://work-locator.vercel.app/';

    const req = new Request('https://preview-branch.vercel.app/api/worker/request-verification', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        origin: 'https://preview-branch.vercel.app',
      },
      body: JSON.stringify({ job_title: 'Tap fix', customer_name: 'Amit' }),
    });

    const res = await requestVerificationPost(req);
    expect(res.status).toBe(200);
    const json = (await res.json()) as { url: string; whatsappUrl: string };
    expect(json.url).toBe('https://work-locator.vercel.app/verify/tok1234567890abcdef1234');
    expect(decodeURIComponent(json.whatsappUrl)).toContain(
      'https://work-locator.vercel.app/verify/tok1234567890abcdef1234'
    );
  });
});
