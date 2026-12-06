export class AuthServiceError extends Error {
  code: string;
  status: number;

  constructor(code: string, message: string, status = 401) {
    super(message);
    this.name = 'AuthServiceError';
    this.code = code;
    this.status = status;
  }
}

export function classifySupabaseAuthError(err: unknown): AuthServiceError {
  if (err instanceof AuthServiceError) return err;

  const obj = (err && typeof err === 'object' ? err : {}) as {
    code?: unknown;
    message?: unknown;
    status?: unknown;
    name?: unknown;
  };

  const rawMessage =
    typeof obj.message === 'string' && obj.message.trim().length > 0
      ? obj.message.trim()
      : err instanceof Error && err.message.trim().length > 0
        ? err.message.trim()
        : 'Authentication failed';

  const rawCode = typeof obj.code === 'string' && obj.code.trim().length > 0 ? obj.code.trim() : '';
  const rawStatus = typeof obj.status === 'number' ? obj.status : 0;
  const rawName = typeof obj.name === 'string' ? obj.name : '';

  const looksLikeNetwork =
    rawName === 'AuthRetryableFetchError' ||
    rawStatus === 0 && !rawCode && /fetch|network|enotfound|econnrefused|etimedout|timeout|socket/i.test(rawMessage) ||
    /fetch failed|networkerror|enotfound|econnrefused|etimedout/i.test(rawMessage);

  if (looksLikeNetwork) {
    return new AuthServiceError('network', rawMessage, 503);
  }

  if (rawCode === 'email_not_confirmed' || /email not confirmed/i.test(rawMessage)) {
    return new AuthServiceError('email_not_confirmed', rawMessage, 403);
  }

  if (rawCode === 'invalid_credentials' || /invalid login credentials/i.test(rawMessage)) {
    return new AuthServiceError('invalid_credentials', rawMessage, 401);
  }

  const resolvedCode = rawCode || 'auth_error';
  const resolvedStatus = rawStatus >= 400 && rawStatus < 600 ? rawStatus : 401;
  return new AuthServiceError(resolvedCode, rawMessage, resolvedStatus);
}
