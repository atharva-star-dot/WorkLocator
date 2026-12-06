import fs from 'node:fs/promises';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import {
  localConfirmVerification,
  localCreateVerification,
  localGetWorkerByCode,
  localResetAndSeed,
} from '@/lib/db/local';

describe('verification token one-time logic', () => {
  afterAll(async () => {
    await fs.rm(path.join(process.cwd(), '.data'), { recursive: true, force: true });
  });

  it('confirms once, increments trust score, and rejects reuse', async () => {
    await localResetAndSeed();
    const worker = await localGetWorkerByCode('WL-PN-0107'); // starts with 0 verified jobs
    expect(worker).not.toBeNull();
    const initialScore = worker!.trust_score;

    const v = await localCreateVerification(worker!.id, 'Compound wall repair', 'Amit');
    expect(v.status).toBe('pending');

    const first = await localConfirmVerification(v.token, 5, 'Solid masonry');
    expect(first.alreadyConfirmed).toBe(false);
    expect(first.worker.verified_jobs).toBe(1);
    expect(first.worker.trust_score).toBeGreaterThan(initialScore);

    const second = await localConfirmVerification(v.token, 1, 'Retry attempt');
    expect(second.alreadyConfirmed).toBe(true);
    expect(second.worker.verified_jobs).toBe(1);
  });
});
