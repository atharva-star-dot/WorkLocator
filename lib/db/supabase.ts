import crypto from 'node:crypto';
import { createSupabaseAdminClient } from '../supabase/admin';
import { createSupabaseServerClient } from '../supabase/server';
import { formatWorkerCode } from '../trust';
import { computeAvgOnboardingSec, computeAvgRating } from '../impact';
import { validateBase64Image } from '../upload-security';
import { normalizeWorkerAuthEmail } from '../validation';
import { classifySupabaseAuthError } from './auth-error';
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

export async function supabaseGetSessionUser(): Promise<SessionUser | null> {
  const client = await createSupabaseServerClient();
  const { data } = await client.auth.getUser();
  if (!data.user) return null;
  return { id: data.user.id, email: data.user.email ?? '' };
}

export async function supabaseRegisterAndCreateWorker(input: {
  email: string;
  password: string;
  worker: Omit<
    Worker,
    'id' | 'worker_code' | 'user_id' | 'verified_jobs' | 'avg_rating' | 'trust_score' | 'created_at' | 'phone_verified'
  >;
}): Promise<{ user: SessionUser; worker: Worker }> {
  const normalizedEmail = normalizeWorkerAuthEmail(input.email);
  const admin = createSupabaseAdminClient();
  const serverClient = await createSupabaseServerClient();

  const { data: createdUser, error: authErr } = await admin.auth.admin.createUser({
    email: normalizedEmail,
    password: input.password,
    email_confirm: true,
  });
  if (authErr || !createdUser.user) {
    throw classifySupabaseAuthError(authErr ?? new Error('Failed to create account'));
  }

  const { data: signInData, error: signInErr } = await serverClient.auth.signInWithPassword({
    email: normalizedEmail,
    password: input.password,
  });
  if (signInErr || !signInData.session) {
    await admin.auth.admin.deleteUser(createdUser.user.id).catch(() => undefined);
    throw classifySupabaseAuthError(signInErr ?? new Error('Account created, but auto sign-in failed'));
  }

  const { data: latestWorkers } = await admin
    .from('workers')
    .select('worker_code')
    .like('worker_code', 'WL-PN-%')
    .order('worker_code', { ascending: false })
    .limit(1);
  const latestCode = latestWorkers?.[0]?.worker_code;
  const latestSeq = latestCode ? Number.parseInt(latestCode.split('-')[2] ?? '100', 10) : 100;
  const nextSeq = Number.isFinite(latestSeq) && latestSeq >= 100 ? latestSeq + 1 : 101;
  const workerCode = formatWorkerCode(nextSeq, 'PN');

  const { phone, ...workerFields } = input.worker;
  const { data: workerRow, error: insertErr } = await admin
    .from('workers')
    .insert({
      ...workerFields,
      worker_code: workerCode,
      user_id: createdUser.user.id,
    })
    .select('*')
    .single();

  if (insertErr || !workerRow) {
    throw new Error(insertErr?.message || 'Failed to create worker profile');
  }

  if (phone !== undefined) {
    await admin.from('worker_contacts').upsert(
      {
        worker_id: workerRow.id,
        phone: phone ?? null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'worker_id' }
    );
  }

  await admin.rpc('recompute_trust', { p_worker: workerRow.id });
  const { data: refreshed } = await admin
    .from('workers')
    .select('*')
    .eq('id', workerRow.id)
    .single();

  return {
    user: { id: createdUser.user.id, email: normalizedEmail },
    worker: { ...((refreshed ?? workerRow) as Worker), phone: phone ?? null },
  };
}

export async function supabaseLogin(emailOrPhone: string, password: string): Promise<SessionUser> {
  const normalized = normalizeWorkerAuthEmail(emailOrPhone);
  const client = await createSupabaseServerClient();
  try {
    const { data, error } = await client.auth.signInWithPassword({
      email: normalized,
      password,
    });
    if (error || !data.user) {
      throw classifySupabaseAuthError(error ?? new Error('Invalid login credentials'));
    }
    return { id: data.user.id, email: data.user.email ?? normalized };
  } catch (err) {
    throw classifySupabaseAuthError(err);
  }
}

export async function supabaseLogout(): Promise<void> {
  const client = await createSupabaseServerClient();
  await client.auth.signOut();
}

export async function supabaseGetWorkerByUserId(userId: string): Promise<Worker | null> {
  const admin = createSupabaseAdminClient();
  const { data } = await admin.from('workers').select('*').eq('user_id', userId).maybeSingle();
  return (data as Worker | null) ?? null;
}

export async function supabaseGetOwnWorkerByUserId(userId: string): Promise<Worker | null> {
  const admin = createSupabaseAdminClient();
  const { data } = await admin.from('workers').select('*').eq('user_id', userId).maybeSingle();
  if (!data) return null;
  const { data: contact } = await admin
    .from('worker_contacts')
    .select('phone')
    .eq('worker_id', data.id)
    .maybeSingle();
  return { ...(data as Worker), phone: contact?.phone ?? null };
}

export async function supabaseGetWorkerPublicPhone(
  codeOrId: string
): Promise<{ worker: Worker; phone: string | null } | null> {
  const admin = createSupabaseAdminClient();
  const isCode = /^WL-/i.test(codeOrId);
  const { data: worker } = await admin
    .from('workers')
    .select('*')
    [isCode ? 'ilike' : 'eq'](isCode ? 'worker_code' : 'id', codeOrId)
    .maybeSingle();
  if (!worker) return null;
  if (!worker.show_phone) {
    return { worker: worker as Worker, phone: null };
  }
  const { data: contact } = await admin
    .from('worker_contacts')
    .select('phone')
    .eq('worker_id', worker.id)
    .maybeSingle();
  return { worker: worker as Worker, phone: contact?.phone ?? null };
}

export async function supabaseGetWorkerByCode(code: string): Promise<Worker | null> {
  const admin = createSupabaseAdminClient();
  const { data } = await admin
    .from('workers')
    .select('*')
    .ilike('worker_code', code)
    .maybeSingle();
  return (data as Worker | null) ?? null;
}

export async function supabaseGetWorkerById(id: string): Promise<Worker | null> {
  const admin = createSupabaseAdminClient();
  const { data } = await admin.from('workers').select('*').eq('id', id).maybeSingle();
  return (data as Worker | null) ?? null;
}

export async function supabaseUpdateWorker(
  workerId: string,
  patch: Partial<Worker>,
  ownerUserId?: string
): Promise<Worker> {
  const admin = createSupabaseAdminClient();
  const { phone, ...workerPatch } = patch;
  let updatedRow: Worker | null = null;

  if (Object.keys(workerPatch).length > 0) {
    let query = admin.from('workers').update(workerPatch).eq('id', workerId);
    if (ownerUserId) query = query.eq('user_id', ownerUserId);
    const { data, error } = await query.select('*').single();
    if (error || !data) throw new Error(error?.message || 'Failed to update worker');
    updatedRow = data as Worker;
  } else {
    let query = admin.from('workers').select('*').eq('id', workerId);
    if (ownerUserId) query = query.eq('user_id', ownerUserId);
    const { data } = await query.maybeSingle();
    if (!data) throw new Error('Worker not found or forbidden');
    updatedRow = data as Worker;
  }

  if (phone !== undefined) {
    await admin.from('worker_contacts').upsert(
      {
        worker_id: workerId,
        phone: phone ?? null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'worker_id' }
    );
  }

  await admin.rpc('recompute_trust', { p_worker: workerId });
  const { data: refreshed } = await admin.from('workers').select('*').eq('id', workerId).single();
  const { data: contact } = await admin
    .from('worker_contacts')
    .select('phone')
    .eq('worker_id', workerId)
    .maybeSingle();
  return { ...((refreshed ?? updatedRow) as Worker), phone: contact?.phone ?? null };
}

export async function supabaseListWorkers(filter: WorkerFilter = {}): Promise<Worker[]> {
  const admin = createSupabaseAdminClient();
  if (typeof filter.lat === 'number' && typeof filter.lng === 'number') {
    const { data, error } = await admin.rpc('nearby_workers', {
      p_lat: filter.lat,
      p_lng: filter.lng,
      p_radius_km: filter.radiusKm ?? 10,
      p_trade: filter.trade && filter.trade !== 'all' ? filter.trade : null,
      p_q: filter.q?.trim() || null,
      p_min_exp: filter.minExp ?? 0,
      p_available: filter.availableOnly ? true : null,
    });
    if (!error && Array.isArray(data)) {
      let list = data as Worker[];
      const needsHydration = list.some(
        (w) => typeof w.lat !== 'number' || typeof w.lng !== 'number'
      );
      if (needsHydration && list.length > 0) {
        const ids = list.map((w) => w.id);
        const { data: fullRows } = await admin.from('workers').select('*').in('id', ids);
        if (Array.isArray(fullRows)) {
          const fullMap = new Map((fullRows as Worker[]).map((row) => [row.id, row]));
          list = list.map((item) => ({
            ...(fullMap.get(item.id) ?? item),
            distance_km: item.distance_km,
          }));
        }
      }
      if (filter.sort === 'trust') {
        list.sort((a, b) => b.trust_score - a.trust_score);
      } else if (filter.sort === 'rating') {
        list.sort((a, b) => b.avg_rating - a.avg_rating);
      }
      return list;
    }
  }

  let query = admin.from('workers').select('*');
  if (filter.trade && filter.trade !== 'all') query = query.eq('trade', filter.trade);
  if (filter.minExp) query = query.gte('years_experience', filter.minExp);
  if (filter.availableOnly) query = query.eq('availability', 'available');
  if (filter.q?.trim()) {
    const q = filter.q.trim();
    query = query.or(`name.ilike.%${q}%,trade.ilike.%${q}%,area.ilike.%${q}%`);
  }
  const { data } = await query.order('trust_score', { ascending: false });
  return (data as Worker[]) ?? [];
}

export async function supabaseGetPortfolioByWorker(workerId: string): Promise<PortfolioItem[]> {
  const admin = createSupabaseAdminClient();
  const { data } = await admin
    .from('portfolio_items')
    .select('*')
    .eq('worker_id', workerId)
    .order('created_at', { ascending: false });
  return (data as PortfolioItem[]) ?? [];
}

export async function supabaseAddPortfolioItem(
  item: Omit<PortfolioItem, 'id' | 'created_at'>
): Promise<{ item: PortfolioItem; worker: Worker }> {
  const admin = createSupabaseAdminClient();
  const { data, error } = await admin
    .from('portfolio_items')
    .insert(item)
    .select('*')
    .single();
  if (error || !data) throw new Error(error?.message || 'Failed to save portfolio item');
  await admin.rpc('recompute_trust', { p_worker: item.worker_id });
  const { data: worker } = await admin
    .from('workers')
    .select('*')
    .eq('id', item.worker_id)
    .single();
  return { item: data as PortfolioItem, worker: worker as Worker };
}

export async function supabaseSaveMedia(workerId: string, base64DataUrl: string): Promise<string> {
  const checked = validateBase64Image(base64DataUrl);
  if (!checked.ok) {
    throw new Error(checked.error);
  }
  const ext = checked.mimeType === 'image/png' ? 'png' : checked.mimeType === 'image/webp' ? 'webp' : 'jpg';
  const admin = createSupabaseAdminClient();
  const filePath = `workers/${workerId}/${crypto.randomUUID()}.${ext}`;
  const { error } = await admin.storage.from('work-media').upload(filePath, checked.buffer, {
    contentType: checked.mimeType,
    upsert: false,
  });
  if (error) throw new Error(error.message);
  const { data } = admin.storage.from('work-media').getPublicUrl(filePath);
  return data.publicUrl;
}

export async function supabaseListJobs(trade?: string): Promise<Job[]> {
  const admin = createSupabaseAdminClient();
  let query = admin.from('jobs').select('*').eq('status', 'open');
  if (trade && trade !== 'all') query = query.eq('trade', trade);
  const { data } = await query.order('created_at', { ascending: false });
  return (data as Job[]) ?? [];
}

export async function supabaseCreateJob(
  input: Omit<Job, 'id' | 'manage_key' | 'status' | 'created_at'>
): Promise<Job> {
  const admin = createSupabaseAdminClient();
  const { posted_by_phone, ...publicJob } = input;
  const { data, error } = await admin.from('jobs').insert(publicJob).select('*').single();
  if (error || !data) throw new Error(error?.message || 'Failed to create job');

  const manageKey = crypto.randomBytes(8).toString('hex');
  const { data: priv, error: privErr } = await admin
    .from('job_private')
    .insert({
      job_id: data.id,
      posted_by_phone: posted_by_phone ?? null,
      manage_key: manageKey,
    })
    .select('*')
    .single();
  if (privErr) throw new Error(privErr.message);

  return { ...(data as Job), manage_key: priv?.manage_key ?? manageKey };
}

export async function supabaseGetJobById(id: string): Promise<Job | null> {
  const admin = createSupabaseAdminClient();
  const { data } = await admin.from('jobs').select('*').eq('id', id).maybeSingle();
  return (data as Job | null) ?? null;
}

export async function supabaseGetJobPrivate(jobId: string): Promise<JobPrivate | null> {
  const admin = createSupabaseAdminClient();
  const { data } = await admin
    .from('job_private')
    .select('*')
    .eq('job_id', jobId)
    .maybeSingle();
  return (data as JobPrivate | null) ?? null;
}

export async function supabaseApplyToJob(jobId: string, workerId: string): Promise<Application> {
  const admin = createSupabaseAdminClient();
  const { data, error } = await admin
    .from('applications')
    .insert({ job_id: jobId, worker_id: workerId })
    .select('*')
    .single();
  if (error || !data) throw new Error(error?.message || 'Already applied');
  return data as Application;
}

export async function supabaseGetWorkerApplications(workerId: string): Promise<Application[]> {
  const admin = createSupabaseAdminClient();
  const { data } = await admin
    .from('applications')
    .select('*, job:jobs(*)')
    .eq('worker_id', workerId)
    .order('created_at', { ascending: false });
  return (data as Application[]) ?? [];
}

export async function supabaseGetJobApplications(jobId: string): Promise<Application[]> {
  const admin = createSupabaseAdminClient();
  const { data } = await admin
    .from('applications')
    .select('*, worker:workers(*)')
    .eq('job_id', jobId);
  return (data as Application[]) ?? [];
}

export async function supabaseUpdateApplicationStatus(
  applicationId: string,
  jobId: string,
  status: 'shortlisted' | 'hired' | 'rejected'
): Promise<Application> {
  const admin = createSupabaseAdminClient();
  const { data, error } = await admin
    .from('applications')
    .update({ status })
    .eq('id', applicationId)
    .eq('job_id', jobId)
    .select('*')
    .single();
  if (error || !data) throw new Error(error?.message || 'Failed to update application');
  if (status === 'hired') {
    await admin.from('jobs').update({ status: 'filled' }).eq('id', jobId);
  }
  return data as Application;
}

export async function supabaseGetVerificationsByWorker(workerId: string): Promise<Verification[]> {
  const admin = createSupabaseAdminClient();
  const { data } = await admin
    .from('verifications')
    .select('*')
    .eq('worker_id', workerId)
    .order('created_at', { ascending: false });
  return (data as Verification[]) ?? [];
}

export async function supabaseCreateVerification(
  workerId: string,
  jobTitle: string,
  customerName?: string | null
): Promise<Verification> {
  const admin = createSupabaseAdminClient();
  const { data, error } = await admin
    .from('verifications')
    .insert({ worker_id: workerId, job_title: jobTitle, customer_name: customerName ?? null })
    .select('*')
    .single();
  if (error || !data) throw new Error(error?.message || 'Failed to create verification');
  return data as Verification;
}

export async function supabaseGetVerificationByToken(
  token: string
): Promise<{ verification: Verification; worker: Worker } | null> {
  const admin = createSupabaseAdminClient();
  const { data: v } = await admin.from('verifications').select('*').eq('token', token).maybeSingle();
  if (!v) return null;
  const { data: worker } = await admin
    .from('workers')
    .select('*')
    .eq('id', v.worker_id)
    .maybeSingle();
  if (!worker) return null;
  return { verification: v as Verification, worker: worker as Worker };
}

export async function supabaseConfirmVerification(
  token: string,
  rating: number,
  comment?: string | null
): Promise<{ verification: Verification; worker: Worker; alreadyConfirmed: boolean }> {
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    throw new Error('Rating must be an integer between 1 and 5');
  }

  const admin = createSupabaseAdminClient();
  const { data: updated, error } = await admin
    .from('verifications')
    .update({
      status: 'confirmed',
      rating,
      comment: comment ?? null,
      confirmed_at: new Date().toISOString(),
    })
    .eq('token', token)
    .eq('status', 'pending')
    .select('*')
    .maybeSingle();

  if (error) {
    throw new Error(error.message || 'Failed to confirm verification');
  }

  if (!updated) {
    const existing = await supabaseGetVerificationByToken(token);
    if (!existing) {
      throw new Error('Verification token not found');
    }
    return { ...existing, alreadyConfirmed: true };
  }

  await admin.rpc('recompute_trust', { p_worker: updated.worker_id });
  await admin.from('events').insert({
    type: 'verification_confirmed',
    worker_id: updated.worker_id,
    meta: { rating },
  });

  const { data: refreshed } = await admin
    .from('workers')
    .select('*')
    .eq('id', updated.worker_id)
    .single();

  if (!refreshed) {
    throw new Error('Worker not found');
  }

  return {
    verification: updated as Verification,
    worker: refreshed as Worker,
    alreadyConfirmed: false,
  };
}

export async function supabaseLogEvent(event: {
  type: string;
  worker_id?: string | null;
  duration_ms?: number | null;
  meta?: Record<string, unknown> | null;
}): Promise<void> {
  const admin = createSupabaseAdminClient();
  await admin.from('events').insert({
    type: event.type,
    worker_id: event.worker_id ?? null,
    duration_ms: event.duration_ms ?? null,
    meta: event.meta ?? null,
  });
}

export async function supabaseGetImpactStats(): Promise<ImpactStats> {
  const admin = createSupabaseAdminClient();
  const [workersRes, portfolioRes, verificationsRes, jobsRes, eventsRes] = await Promise.all([
    admin.from('workers').select('trade, language'),
    admin.from('portfolio_items').select('*', { count: 'exact', head: true }),
    admin.from('verifications').select('rating').eq('status', 'confirmed'),
    admin.from('jobs').select('*', { count: 'exact', head: true }),
    admin.from('events').select('type, duration_ms'),
  ]);

  const workers = (workersRes.data ?? []) as Array<{ trade: string; language: string }>;
  const verifications = (verificationsRes.data ?? []) as Array<{ rating: number | null }>;
  const events = (eventsRes.data ?? []) as Array<{ type: string; duration_ms: number | null }>;

  const avgOnboardingSec = computeAvgOnboardingSec(events);
  const avgRating = computeAvgRating(verifications);

  const tradeMap = new Map<string, number>();
  const langMap = new Map<string, number>();
  for (const w of workers) {
    tradeMap.set(w.trade, (tradeMap.get(w.trade) ?? 0) + 1);
    langMap.set(w.language, (langMap.get(w.language) ?? 0) + 1);
  }

  return {
    workersOnboarded: workers.length,
    avgOnboardingSec,
    portfolioItems: portfolioRes.count ?? 0,
    verifiedJobs: verifications.length,
    avgRating,
    jobsPosted: jobsRes.count ?? 0,
    matchesRun: events.filter((e) => e.type === 'match_run').length,
    byTrade: Array.from(tradeMap.entries())
      .map(([trade, count]) => ({ trade, count }))
      .sort((a, b) => b.count - a.count),
    byLanguage: Array.from(langMap.entries())
      .map(([language, count]) => ({ language, count }))
      .sort((a, b) => b.count - a.count),
  };
}
