import { isSupabaseConfigured } from '../supabase/admin';
import * as local from './local';
import * as supa from './supabase';
import type {
  Application,
  ImpactStats,
  Job,
  JobPrivate,
  PortfolioItem,
  SessionUser,
  Verification,
  Worker,
  WorkerFilter,
} from './types';

export * from './types';

declare global {
  var __workLocatorBackendLogged: boolean | undefined;
}

export function logActiveDatabaseBackend(): 'supabase' | 'local' | 'misconfigured' {
  const configured = isSupabaseConfigured();
  const isProd = process.env.NODE_ENV === 'production' || process.env.VERCEL === '1';
  const mode: 'supabase' | 'local' | 'misconfigured' = configured
    ? 'supabase'
    : isProd
      ? 'misconfigured'
      : 'local';

  if (!globalThis.__workLocatorBackendLogged) {
    globalThis.__workLocatorBackendLogged = true;
    if (mode === 'supabase') {
      console.info(
        `[work-locator] Database backend: Supabase (${process.env.NEXT_PUBLIC_SUPABASE_URL})`
      );
    } else if (mode === 'misconfigured') {
      console.error(
        '[work-locator] Database backend: MISCONFIGURED in production (Supabase env vars missing; local .data fallback disabled)'
      );
    } else {
      console.info(
        '[work-locator] Database backend: Local persistent store (.data/work-locator-db.json)'
      );
    }
  }

  return mode;
}

export function getDatabaseBackend(): 'supabase' | 'local' {
  const mode = logActiveDatabaseBackend();
  if (mode === 'misconfigured') {
    throw new Error(
      'Supabase environment variables (NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY) are required in production (NODE_ENV=production); local .data fallback is disabled.'
    );
  }
  return mode;
}

function isSupa(): boolean {
  return getDatabaseBackend() === 'supabase';
}

export async function getSessionUser(): Promise<SessionUser | null> {
  return isSupa() ? supa.supabaseGetSessionUser() : local.localGetSessionUser();
}

export async function registerWorkerAccount(input: {
  email: string;
  password: string;
  worker: Omit<
    Worker,
    'id' | 'worker_code' | 'user_id' | 'verified_jobs' | 'avg_rating' | 'trust_score' | 'created_at' | 'phone_verified'
  >;
}): Promise<{ user: SessionUser; worker: Worker }> {
  if (isSupa()) {
    return supa.supabaseRegisterAndCreateWorker(input);
  }
  const res = await local.localRegisterAndCreateWorker(input);
  await local.localSetSessionCookie(res.user);
  return res;
}

export async function loginWorkerAccount(emailOrPhone: string, password: string): Promise<SessionUser> {
  if (isSupa()) {
    return supa.supabaseLogin(emailOrPhone, password);
  }
  const user = await local.localLogin(emailOrPhone, password);
  await local.localSetSessionCookie(user);
  return user;
}

export async function logoutWorkerAccount(): Promise<void> {
  if (isSupa()) {
    await supa.supabaseLogout();
  } else {
    await local.localClearSessionCookie();
  }
}

export async function getWorkerByUserId(userId: string): Promise<Worker | null> {
  return isSupa() ? supa.supabaseGetWorkerByUserId(userId) : local.localGetWorkerByUserId(userId);
}

export async function getOwnWorkerByUserId(userId: string): Promise<Worker | null> {
  return isSupa()
    ? supa.supabaseGetOwnWorkerByUserId(userId)
    : local.localGetOwnWorkerByUserId(userId);
}

export async function getWorkerPublicPhone(
  codeOrId: string
): Promise<{ worker: Worker; phone: string | null } | null> {
  return isSupa()
    ? supa.supabaseGetWorkerPublicPhone(codeOrId)
    : local.localGetWorkerPublicPhone(codeOrId);
}

export async function getWorkerByCode(code: string): Promise<Worker | null> {
  return isSupa() ? supa.supabaseGetWorkerByCode(code) : local.localGetWorkerByCode(code);
}

export async function getWorkerById(id: string): Promise<Worker | null> {
  return isSupa() ? supa.supabaseGetWorkerById(id) : local.localGetWorkerById(id);
}

export async function updateWorker(
  workerId: string,
  patch: Partial<Worker>,
  ownerUserId?: string
): Promise<Worker> {
  return isSupa()
    ? supa.supabaseUpdateWorker(workerId, patch, ownerUserId)
    : local.localUpdateWorker(workerId, patch, ownerUserId);
}

export async function listWorkers(filter: WorkerFilter = {}): Promise<Worker[]> {
  return isSupa() ? supa.supabaseListWorkers(filter) : local.localListWorkers(filter);
}

export async function getPortfolioByWorker(workerId: string): Promise<PortfolioItem[]> {
  return isSupa()
    ? supa.supabaseGetPortfolioByWorker(workerId)
    : local.localGetPortfolioByWorker(workerId);
}

export async function addPortfolioItem(
  item: Omit<PortfolioItem, 'id' | 'created_at'>
): Promise<{ item: PortfolioItem; worker: Worker }> {
  return isSupa() ? supa.supabaseAddPortfolioItem(item) : local.localAddPortfolioItem(item);
}

export async function saveMediaUpload(workerId: string, base64DataUrl: string): Promise<string> {
  return isSupa()
    ? supa.supabaseSaveMedia(workerId, base64DataUrl)
    : local.localSaveMedia(workerId, base64DataUrl);
}

export async function listJobs(trade?: string): Promise<Job[]> {
  return isSupa() ? supa.supabaseListJobs(trade) : local.localListJobs(trade);
}

export async function createJob(
  input: Omit<Job, 'id' | 'manage_key' | 'status' | 'created_at'>
): Promise<Job> {
  return isSupa() ? supa.supabaseCreateJob(input) : local.localCreateJob(input);
}

export async function getJobById(id: string): Promise<Job | null> {
  return isSupa() ? supa.supabaseGetJobById(id) : local.localGetJobById(id);
}

export async function getJobPrivate(jobId: string): Promise<JobPrivate | null> {
  return isSupa() ? supa.supabaseGetJobPrivate(jobId) : local.localGetJobPrivate(jobId);
}

export async function applyToJob(jobId: string, workerId: string): Promise<Application> {
  return isSupa() ? supa.supabaseApplyToJob(jobId, workerId) : local.localApplyToJob(jobId, workerId);
}

export async function getWorkerApplications(workerId: string): Promise<Application[]> {
  return isSupa()
    ? supa.supabaseGetWorkerApplications(workerId)
    : local.localGetWorkerApplications(workerId);
}

export async function getJobApplications(jobId: string): Promise<Application[]> {
  return isSupa()
    ? supa.supabaseGetJobApplications(jobId)
    : local.localGetJobApplications(jobId);
}

export async function updateApplicationStatus(
  applicationId: string,
  jobId: string,
  status: 'shortlisted' | 'hired' | 'rejected'
): Promise<Application> {
  return isSupa()
    ? supa.supabaseUpdateApplicationStatus(applicationId, jobId, status)
    : local.localUpdateApplicationStatus(applicationId, jobId, status);
}

export async function getVerificationsByWorker(workerId: string): Promise<Verification[]> {
  return isSupa()
    ? supa.supabaseGetVerificationsByWorker(workerId)
    : local.localGetVerificationsByWorker(workerId);
}

export async function createVerification(
  workerId: string,
  jobTitle: string,
  customerName?: string | null
): Promise<Verification> {
  return isSupa()
    ? supa.supabaseCreateVerification(workerId, jobTitle, customerName)
    : local.localCreateVerification(workerId, jobTitle, customerName);
}

export async function getVerificationByToken(
  token: string
): Promise<{ verification: Verification; worker: Worker } | null> {
  return isSupa()
    ? supa.supabaseGetVerificationByToken(token)
    : local.localGetVerificationByToken(token);
}

export async function confirmVerification(
  token: string,
  rating: number,
  comment?: string | null
): Promise<{ verification: Verification; worker: Worker; alreadyConfirmed: boolean }> {
  return isSupa()
    ? supa.supabaseConfirmVerification(token, rating, comment)
    : local.localConfirmVerification(token, rating, comment);
}

export async function logEvent(event: {
  type: string;
  worker_id?: string | null;
  duration_ms?: number | null;
  meta?: Record<string, unknown> | null;
}): Promise<void> {
  return isSupa() ? supa.supabaseLogEvent(event) : local.localLogEvent(event);
}

export async function getImpactStats(): Promise<ImpactStats> {
  return isSupa() ? supa.supabaseGetImpactStats() : local.localGetImpactStats();
}
