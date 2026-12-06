import { describe, expect, it } from 'vitest';
import { AuthServiceError, classifySupabaseAuthError } from '@/lib/db/auth-error';

describe('Supabase auth error classification', () => {
  it('preserves invalid_credentials code and message', () => {
    const err = classifySupabaseAuthError({
      code: 'invalid_credentials',
      message: 'Invalid login credentials',
      status: 400,
    });
    expect(err).toBeInstanceOf(AuthServiceError);
    expect(err.code).toBe('invalid_credentials');
    expect(err.message).toBe('Invalid login credentials');
    expect(err.status).toBe(401);
  });

  it('classifies email_not_confirmed with 403', () => {
    const err = classifySupabaseAuthError({
      code: 'email_not_confirmed',
      message: 'Email not confirmed',
      status: 400,
    });
    expect(err.code).toBe('email_not_confirmed');
    expect(err.message).toBe('Email not confirmed');
    expect(err.status).toBe(403);
  });

  it('classifies network / AuthRetryableFetchError with 503', () => {
    const err = classifySupabaseAuthError({
      name: 'AuthRetryableFetchError',
      message: 'fetch failed',
      status: 0,
    });
    expect(err.code).toBe('network');
    expect(err.message).toBe('fetch failed');
    expect(err.status).toBe(503);
  });
});
