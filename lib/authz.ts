import { NextResponse } from 'next/server';
import { getOwnWorkerByUserId, getSessionUser, type SessionUser, type Worker } from '@/lib/db';

export type OwnedWorkerResult =
  | { ok: true; user: SessionUser; worker: Worker }
  | { ok: false; response: NextResponse };

export async function requireOwnedWorker(
  requestedWorkerId?: unknown
): Promise<OwnedWorkerResult> {
  const user = await getSessionUser();
  if (!user) {
    return {
      ok: false,
      response: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }),
    };
  }

  const worker = await getOwnWorkerByUserId(user.id);
  if (!worker) {
    return {
      ok: false,
      response: NextResponse.json({ error: 'Worker profile not found' }, { status: 404 }),
    };
  }

  if (worker.user_id !== user.id) {
    return {
      ok: false,
      response: NextResponse.json({ error: 'Forbidden' }, { status: 403 }),
    };
  }

  if (
    typeof requestedWorkerId === 'string' &&
    requestedWorkerId.trim().length > 0 &&
    requestedWorkerId.trim() !== worker.id
  ) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: 'Forbidden: you do not own the target worker' },
        { status: 403 }
      ),
    };
  }

  return { ok: true, user, worker };
}
