export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const { logActiveDatabaseBackend } = await import('@/lib/db');
    logActiveDatabaseBackend();
  }
}
