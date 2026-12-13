import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { cookies } from 'next/headers';
import { haversineKm } from '../geo';
import { computeAvgOnboardingSec, computeAvgRating } from '../impact';
import { computeTrustScore, formatWorkerCode } from '../trust';
import { validateBase64Image } from '../upload-security';
import { normalizeWorkerAuthEmail } from '../validation';
import { AuthServiceError } from './auth-error';
import { buildSeedBundle } from './seed-data';
import type {
  AppEvent,
  Application,
  ImpactStats,
  Job,
  JobPrivate,
  PortfolioItem,
  SessionUser,
  Verification,
  Worker,
  WorkerContact,
  WorkerFilter,
} from './types';

interface LocalAuthUser {
  id: string;
  email: string;
  passwordHash: string;
}

interface LocalDbSchema {
  nextSeq: number;
  users: LocalAuthUser[];
  workers: Worker[];
  workerContacts: WorkerContact[];
  portfolio: PortfolioItem[];
  jobs: Job[];
  jobPrivate: JobPrivate[];
  applications: Application[];
  verifications: Verification[];
  events: AppEvent[];
}

const DATA_DIR = path.join(process.cwd(), '.data');
const DB_FILE = path.join(DATA_DIR, 'work-locator-db.json');
const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
const SESSION_COOKIE = 'wl_demo_session';
const SESSION_SECRET = process.env.SESSION_SECRET || 'work-locator-hackathon-local-secret';

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 32).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, stored: string): boolean {
  const [salt, expected] = stored.split(':');
  if (!salt || !expected) return false;
  const actual = crypto.scryptSync(password, salt, 32).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(actual, 'hex'), Buffer.from(expected, 'hex'));
}

function signSession(user: SessionUser): string {
  const payload = Buffer.from(JSON.stringify(user), 'utf-8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function parseSessionToken(token?: string | null): SessionUser | null {
  if (!token) return null;
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return null;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  if (sig.length !== expectedSig.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expectedSig))) return null;
  try {
    return JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8')) as SessionUser;
  } catch {
    return null;
  }
}

function createInitialDb(): LocalDbSchema {
  const seed = buildSeedBundle();
  const demoUser: LocalAuthUser = {
    id: 'aaaa1111-1111-4111-8111-111111110101',
    email: 'demo.worker@worklocator.app',
    passwordHash: hashPassword('Demo@1234'),
  };
  return {
    nextSeq: 113,
    users: [demoUser],
    workers: seed.workers,
    workerContacts: seed.workerContacts,
    portfolio: seed.portfolio,
    jobs: seed.jobs,
    jobPrivate: seed.jobPrivate,
    applications: [],
    verifications: seed.verifications,
    events: seed.events,
  };
}

function stripPublicWorker(w: Worker): Worker {
  const copy = { ...w };
  delete copy.phone;
  return copy;
}

function stripPublicJob(j: Job): Job {
  const copy = { ...j };
  delete copy.posted_by_phone;
  delete copy.manage_key;
  return copy;
}

let writeLock = Promise.resolve();

async function withDb<T>(fn: (db: LocalDbSchema) => Promise<T> | T, save = false): Promise<T> {
  const run = async () => {
    await fs.mkdir(DATA_DIR, { recursive: true });
    let db: LocalDbSchema;
    try {
      const raw = await fs.readFile(DB_FILE, 'utf-8');
      db = JSON.parse(raw) as LocalDbSchema;
      if (!Array.isArray(db.workerContacts)) {
        db.workerContacts = db.workers.map((w) => ({
          worker_id: w.id,
          phone: w.phone ?? null,
          updated_at: w.created_at,
        }));
      }
      if (!Array.isArray(db.jobPrivate)) {
        db.jobPrivate = db.jobs.map((j) => ({
          job_id: j.id,
          posted_by_phone: j.posted_by_phone ?? null,
          manage_key: j.manage_key ?? crypto.randomBytes(8).toString('hex'),
          created_at: j.created_at,
        }));
      }
    } catch {
      db = createInitialDb();
      await fs.writeFile(DB_FILE, JSON.stringify(db, null, 2), 'utf-8');
    }
    const result = await fn(db);
    if (save) {
      await fs.writeFile(DB_FILE, JSON.stringify(db, null, 2), 'utf-8');
    }
    return result;
  };

  if (save) {
    const next = writeLock.then(run, run);
    writeLock = next.then(
      () => undefined,
      () => undefined
    );
    return next;
  }
  return run();
}

export async function localResetAndSeed(): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const db = createInitialDb();
  await fs.writeFile(DB_FILE, JSON.stringify(db, null, 2), 'utf-8');
}

export async function localGetSessionUser(): Promise<SessionUser | null> {
  try {
    const store = await cookies();
    const token = store.get(SESSION_COOKIE)?.value;
    return parseSessionToken(token);
  } catch {
    return null;
  }
}

export async function localSetSessionCookie(user: SessionUser): Promise<void> {
  const store = await cookies();
  store.set(SESSION_COOKIE, signSession(user), {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function localClearSessionCookie(): Promise<void> {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}

export async function localRegisterAndCreateWorker(input: {
  email: string;
  password: string;
  worker: Omit<
    Worker,
    'id' | 'worker_code' | 'user_id' | 'verified_jobs' | 'avg_rating' | 'trust_score' | 'created_at' | 'phone_verified'
  >;
}): Promise<{ user: SessionUser; worker: Worker }> {
  const normalizedEmail = normalizeWorkerAuthEmail(input.email);

  return withDb(async (db) => {
    const existing = db.users.find((u) => u.email === normalizedEmail);
    if (existing) {
      throw new Error('An account with this email or mobile already exists');
    }

    const userId = crypto.randomUUID();
    const user: LocalAuthUser = {
      id: userId,
      email: normalizedEmail,
      passwordHash: hashPassword(input.password),
    };
    db.users.push(user);

    const seq = db.nextSeq;
    db.nextSeq += 1;
    const workerCode = formatWorkerCode(seq, 'PN');
    const trust = computeTrustScore({
      verifiedJobsCount: 0,
      avgRating: 0,
      portfolioCount: 0,
      name: input.worker.name,
      trade: input.worker.trade,
      skills: input.worker.skills,
      area: input.worker.area,
      bioEn: input.worker.bio_en,
    });

    const { phone, ...publicFields } = input.worker;
    const worker: Worker = {
      ...publicFields,
      id: crypto.randomUUID(),
      worker_code: workerCode,
      user_id: userId,
      phone_verified: false,
      verified_jobs: 0,
      avg_rating: 0,
      trust_score: trust.trustScore,
      created_at: new Date().toISOString(),
    };
    db.workers.push(worker);
    db.workerContacts.push({
      worker_id: worker.id,
      phone: phone ?? null,
      updated_at: worker.created_at,
    });

    return { user: { id: user.id, email: user.email }, worker: { ...worker, phone: phone ?? null } };
  }, true);
}

export async function localLogin(emailOrPhone: string, password: string): Promise<SessionUser> {
  const normalized = normalizeWorkerAuthEmail(emailOrPhone);
  return withDb((db) => {
    const user = db.users.find((u) => u.email === normalized);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      throw new AuthServiceError('invalid_credentials', 'Invalid email/mobile or password', 401);
    }
    return { id: user.id, email: user.email };
  });
}

export async function localGetWorkerByUserId(userId: string): Promise<Worker | null> {
  return withDb((db) => {
    const w = db.workers.find((item) => item.user_id === userId);
    return w ? stripPublicWorker(w) : null;
  });
}

export async function localGetOwnWorkerByUserId(userId: string): Promise<Worker | null> {
  return withDb((db) => {
    const w = db.workers.find((item) => item.user_id === userId);
    if (!w) return null;
    const contact = db.workerContacts.find((c) => c.worker_id === w.id);
    return { ...stripPublicWorker(w), phone: contact?.phone ?? null };
  });
}

export async function localGetWorkerPublicPhone(
  codeOrId: string
): Promise<{ worker: Worker; phone: string | null } | null> {
  return withDb((db) => {
    const w = db.workers.find(
      (item) =>
        item.worker_code.toLowerCase() === codeOrId.toLowerCase() || item.id === codeOrId
    );
    if (!w) return null;
    if (!w.show_phone) return { worker: stripPublicWorker(w), phone: null };
    const contact = db.workerContacts.find((c) => c.worker_id === w.id);
    return { worker: stripPublicWorker(w), phone: contact?.phone ?? null };
  });
}

export async function localGetWorkerByCode(code: string): Promise<Worker | null> {
  return withDb((db) => {
    const w = db.workers.find((item) => item.worker_code.toLowerCase() === code.toLowerCase());
    return w ? stripPublicWorker(w) : null;
  });
}

export async function localGetWorkerById(id: string): Promise<Worker | null> {
  return withDb((db) => {
    const w = db.workers.find((item) => item.id === id);
    return w ? stripPublicWorker(w) : null;
  });
}

export async function localUpdateWorker(
  workerId: string,
  patch: Partial<Worker>,
  ownerUserId?: string
): Promise<Worker> {
  return withDb((db) => {
    const idx = db.workers.findIndex((w) => w.id === workerId);
    if (idx === -1) throw new Error('Worker not found');
    if (ownerUserId && db.workers[idx].user_id !== ownerUserId) {
      throw new Error('Forbidden');
    }
    const { phone, ...workerPatch } = patch;
    const updated = stripPublicWorker({ ...db.workers[idx], ...workerPatch });
    const portCount = db.portfolio.filter((p) => p.worker_id === workerId).length;
    const confirmed = db.verifications.filter(
      (v) => v.worker_id === workerId && v.status === 'confirmed'
    );
    const avg =
      confirmed.length > 0
        ? confirmed.reduce((s, v) => s + (v.rating ?? 0), 0) / confirmed.length
        : 0;
    const trust = computeTrustScore({
      verifiedJobsCount: confirmed.length,
      avgRating: avg,
      portfolioCount: portCount,
      name: updated.name,
      trade: updated.trade,
      skills: updated.skills,
      area: updated.area,
      bioEn: updated.bio_en,
    });
    updated.trust_score = trust.trustScore;
    updated.verified_jobs = trust.verifiedJobs;
    updated.avg_rating = trust.avgRating;
    db.workers[idx] = updated;

    if (phone !== undefined) {
      const cIdx = db.workerContacts.findIndex((c) => c.worker_id === workerId);
      const entry: WorkerContact = {
        worker_id: workerId,
        phone: phone ?? null,
        updated_at: new Date().toISOString(),
      };
      if (cIdx === -1) db.workerContacts.push(entry);
      else db.workerContacts[cIdx] = entry;
    }
    const contact = db.workerContacts.find((c) => c.worker_id === workerId);
    return { ...updated, phone: contact?.phone ?? null };
  }, true);
}

export async function localListWorkers(filter: WorkerFilter = {}): Promise<Worker[]> {
  return withDb((db) => {
    let list = db.workers.map((raw) => {
      const w = stripPublicWorker(raw);
      if (
        typeof filter.lat === 'number' &&
        typeof filter.lng === 'number' &&
        typeof w.lat === 'number' &&
        typeof w.lng === 'number'
      ) {
        return { ...w, distance_km: haversineKm(filter.lat, filter.lng, w.lat, w.lng) };
      }
      return { ...w };
    });

    if (typeof filter.lat === 'number' && typeof filter.lng === 'number' && filter.radiusKm) {
      list = list.filter(
        (w) => typeof w.distance_km === 'number' && w.distance_km <= (filter.radiusKm ?? 10)
      );
    }

    if (filter.trade && filter.trade !== 'all') {
      list = list.filter((w) => w.trade === filter.trade);
    }

    if (filter.q && filter.q.trim()) {
      const q = filter.q.trim().toLowerCase();
      list = list.filter(
        (w) =>
          w.name.toLowerCase().includes(q) ||
          w.trade.toLowerCase().includes(q) ||
          (w.area && w.area.toLowerCase().includes(q)) ||
          w.skills.some((s) => s.toLowerCase().includes(q))
      );
    }

    if (typeof filter.minExp === 'number' && filter.minExp > 0) {
      list = list.filter((w) => w.years_experience >= (filter.minExp ?? 0));
    }

    if (filter.availableOnly) {
      list = list.filter((w) => w.availability === 'available');
    }

    const sortMode =
      filter.sort ??
      (typeof filter.lat === 'number' && typeof filter.lng === 'number' ? 'distance' : 'trust');

    list.sort((a, b) => {
      if (sortMode === 'distance') {
        const da = a.distance_km ?? 9999;
        const dbDist = b.distance_km ?? 9999;
        if (da !== dbDist) return da - dbDist;
        return b.trust_score - a.trust_score;
      }
      if (sortMode === 'rating') {
        if (b.avg_rating !== a.avg_rating) return b.avg_rating - a.avg_rating;
        return b.trust_score - a.trust_score;
      }
      if (b.trust_score !== a.trust_score) return b.trust_score - a.trust_score;
      return b.verified_jobs - a.verified_jobs;
    });

    return list;
  });
}

export async function localGetPortfolioByWorker(workerId: string): Promise<PortfolioItem[]> {
  return withDb((db) =>
    db.portfolio
      .filter((p) => p.worker_id === workerId)
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
  );
}

export async function localAddPortfolioItem(
  item: Omit<PortfolioItem, 'id' | 'created_at'>
): Promise<{ item: PortfolioItem; worker: Worker }> {
  return withDb((db) => {
    const newItem: PortfolioItem = {
      ...item,
      id: crypto.randomUUID(),
      created_at: new Date().toISOString(),
    };
    db.portfolio.push(newItem);
    const wIdx = db.workers.findIndex((w) => w.id === item.worker_id);
    if (wIdx === -1) throw new Error('Worker not found');
    const w = db.workers[wIdx];
    const portCount = db.portfolio.filter((p) => p.worker_id === w.id).length;
    const confirmed = db.verifications.filter(
      (v) => v.worker_id === w.id && v.status === 'confirmed'
    );
    const avg =
      confirmed.length > 0
        ? confirmed.reduce((s, v) => s + (v.rating ?? 0), 0) / confirmed.length
        : 0;
    const trust = computeTrustScore({
      verifiedJobsCount: confirmed.length,
      avgRating: avg,
      portfolioCount: portCount,
      name: w.name,
      trade: w.trade,
      skills: w.skills,
      area: w.area,
      bioEn: w.bio_en,
    });
    w.trust_score = trust.trustScore;
    db.workers[wIdx] = w;
    return { item: newItem, worker: w };
  }, true);
}

export async function localSaveMedia(
  workerId: string,
  base64DataUrl: string
): Promise<string> {
  const checked = validateBase64Image(base64DataUrl);
  if (!checked.ok) {
    throw new Error(checked.error);
  }
  const ext = checked.mimeType === 'image/png' ? 'png' : checked.mimeType === 'image/webp' ? 'webp' : 'jpg';
  const fileName = `${crypto.randomUUID()}.${ext}`;
  const dir = path.join(UPLOADS_DIR, workerId);
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(path.join(dir, fileName), checked.buffer);
  return `/api/media/${workerId}/${fileName}`;
}

export async function localListJobs(trade?: string): Promise<Job[]> {
  return withDb((db) => {
    let list = db.jobs.filter((j) => j.status === 'open').map(stripPublicJob);
    if (trade && trade !== 'all') {
      list = list.filter((j) => j.trade === trade);
    }
    return list.sort((a, b) => b.created_at.localeCompare(a.created_at));
  });
}

export async function localCreateJob(
  input: Omit<Job, 'id' | 'manage_key' | 'status' | 'created_at'>
): Promise<Job> {
  return withDb((db) => {
    const { posted_by_phone, ...publicJob } = input;
    const createdAt = new Date().toISOString();
    const job: Job = {
      ...publicJob,
      id: crypto.randomUUID(),
      status: 'open',
      created_at: createdAt,
    };
    const manageKey = crypto.randomBytes(8).toString('hex');
    db.jobs.push(job);
    db.jobPrivate.push({
      job_id: job.id,
      posted_by_phone: posted_by_phone ?? null,
      manage_key: manageKey,
      created_at: createdAt,
    });
    return { ...job, manage_key: manageKey };
  }, true);
}

export async function localGetJobById(id: string): Promise<Job | null> {
  return withDb((db) => {
    const j = db.jobs.find((item) => item.id === id);
    return j ? stripPublicJob(j) : null;
  });
}

export async function localGetJobPrivate(jobId: string): Promise<JobPrivate | null> {
  return withDb((db) => db.jobPrivate.find((jp) => jp.job_id === jobId) ?? null);
}

export async function localApplyToJob(jobId: string, workerId: string): Promise<Application> {
  return withDb((db) => {
    const existing = db.applications.find(
      (a) => a.job_id === jobId && a.worker_id === workerId
    );
    if (existing) {
      throw new Error('Already applied to this job');
    }
    const app: Application = {
      id: crypto.randomUUID(),
      job_id: jobId,
      worker_id: workerId,
      status: 'applied',
      created_at: new Date().toISOString(),
    };
    db.applications.push(app);
    return app;
  }, true);
}

export async function localGetWorkerApplications(workerId: string): Promise<Application[]> {
  return withDb((db) =>
    db.applications
      .filter((a) => a.worker_id === workerId)
      .map((a) => ({
        ...a,
        job: db.jobs.find((j) => j.id === a.job_id),
      }))
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
  );
}

export async function localGetJobApplications(jobId: string): Promise<Application[]> {
  return withDb((db) =>
    db.applications
      .filter((a) => a.job_id === jobId)
      .map((a) => {
        const w = db.workers.find((item) => item.id === a.worker_id);
        return {
          ...a,
          worker: w ? stripPublicWorker(w) : undefined,
        };
      })
  );
}

export async function localUpdateApplicationStatus(
  applicationId: string,
  jobId: string,
  status: 'shortlisted' | 'hired' | 'rejected'
): Promise<Application> {
  return withDb((db) => {
    const idx = db.applications.findIndex((a) => a.id === applicationId && a.job_id === jobId);
    if (idx === -1) throw new Error('Application not found');
    db.applications[idx].status = status;
    if (status === 'hired') {
      const jIdx = db.jobs.findIndex((j) => j.id === jobId);
      if (jIdx !== -1) db.jobs[jIdx].status = 'filled';
    }
    return db.applications[idx];
  }, true);
}

export async function localGetVerificationsByWorker(workerId: string): Promise<Verification[]> {
  return withDb((db) =>
    db.verifications
      .filter((v) => v.worker_id === workerId)
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
  );
}

export async function localCreateVerification(
  workerId: string,
  jobTitle: string,
  customerName?: string | null
): Promise<Verification> {
  return withDb((db) => {
    const v: Verification = {
      token: crypto.randomBytes(12).toString('hex'),
      worker_id: workerId,
      job_title: jobTitle,
      customer_name: customerName ?? null,
      status: 'pending',
      rating: null,
      comment: null,
      created_at: new Date().toISOString(),
      confirmed_at: null,
    };
    db.verifications.push(v);
    return v;
  }, true);
}

export async function localGetVerificationByToken(
  token: string
): Promise<{ verification: Verification; worker: Worker } | null> {
  return withDb((db) => {
    const v = db.verifications.find((item) => item.token === token);
    if (!v) return null;
    const worker = db.workers.find((w) => w.id === v.worker_id);
    if (!worker) return null;
    return { verification: v, worker: stripPublicWorker(worker) };
  });
}

export async function localConfirmVerification(
  token: string,
  rating: number,
  comment?: string | null
): Promise<{ verification: Verification; worker: Worker; alreadyConfirmed: boolean }> {
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    throw new Error('Rating must be an integer between 1 and 5');
  }

  return withDb((db) => {
    const vIdx = db.verifications.findIndex((item) => item.token === token);
    if (vIdx === -1) throw new Error('Verification token not found');
    const existing = db.verifications[vIdx];
    const wIdx = db.workers.findIndex((w) => w.id === existing.worker_id);
    if (wIdx === -1) throw new Error('Worker not found');

    if (existing.status !== 'pending') {
      return {
        verification: existing,
        worker: stripPublicWorker(db.workers[wIdx]),
        alreadyConfirmed: true,
      };
    }

    const updated: Verification = {
      ...existing,
      status: 'confirmed',
      rating,
      comment: comment ?? null,
      confirmed_at: new Date().toISOString(),
    };
    db.verifications[vIdx] = updated;

    const w = db.workers[wIdx];
    const confirmed = db.verifications.filter(
      (v) => v.worker_id === w.id && v.status === 'confirmed'
    );
    const avg =
      confirmed.reduce((s, v) => s + (v.rating ?? 0), 0) / Math.max(1, confirmed.length);
    const portCount = db.portfolio.filter((p) => p.worker_id === w.id).length;
    const trust = computeTrustScore({
      verifiedJobsCount: confirmed.length,
      avgRating: avg,
      portfolioCount: portCount,
      name: w.name,
      trade: w.trade,
      skills: w.skills,
      area: w.area,
      bioEn: w.bio_en,
    });
    w.trust_score = trust.trustScore;
    w.verified_jobs = trust.verifiedJobs;
    w.avg_rating = trust.avgRating;
    db.workers[wIdx] = w;

    db.events.push({
      id: crypto.randomUUID(),
      type: 'verification_confirmed',
      worker_id: w.id,
      duration_ms: null,
      meta: { rating },
      created_at: new Date().toISOString(),
    });

    return { verification: updated, worker: stripPublicWorker(w), alreadyConfirmed: false };
  }, true);
}

export async function localLogEvent(event: {
  type: string;
  worker_id?: string | null;
  duration_ms?: number | null;
  meta?: Record<string, unknown> | null;
}): Promise<void> {
  await withDb((db) => {
    db.events.push({
      id: crypto.randomUUID(),
      type: event.type,
      worker_id: event.worker_id ?? null,
      duration_ms: event.duration_ms ?? null,
      meta: event.meta ?? null,
      created_at: new Date().toISOString(),
    });
  }, true);
}

export async function localGetImpactStats(): Promise<ImpactStats> {
  return withDb((db) => {
    const avgOnboardingSec = computeAvgOnboardingSec(db.events);

    const confirmedVerifications = db.verifications.filter((v) => v.status === 'confirmed');
    const avgRating = computeAvgRating(confirmedVerifications);

    const tradeMap = new Map<string, number>();
    const langMap = new Map<string, number>();
    for (const w of db.workers) {
      tradeMap.set(w.trade, (tradeMap.get(w.trade) ?? 0) + 1);
      langMap.set(w.language, (langMap.get(w.language) ?? 0) + 1);
    }

    return {
      workersOnboarded: db.workers.length,
      avgOnboardingSec,
      portfolioItems: db.portfolio.length,
      verifiedJobs: confirmedVerifications.length,
      avgRating,
      jobsPosted: db.jobs.length,
      matchesRun: db.events.filter((e) => e.type === 'match_run').length,
      byTrade: Array.from(tradeMap.entries())
        .map(([trade, count]) => ({ trade, count }))
        .sort((a, b) => b.count - a.count),
      byLanguage: Array.from(langMap.entries())
        .map(([language, count]) => ({ language, count }))
        .sort((a, b) => b.count - a.count),
    };
  });
}
