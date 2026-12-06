import { localResetAndSeed } from '../lib/db/local';
import { buildSeedBundle } from '../lib/db/seed-data';
import { createSupabaseAdminClient, isSupabaseConfigured } from '../lib/supabase/admin';

async function findUserByEmail(
  admin: ReturnType<typeof createSupabaseAdminClient>,
  email: string
) {
  let page = 1;
  while (page <= 20) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw error;
    const match = data.users.find((u) => u.email?.toLowerCase() === email.toLowerCase());
    if (match) return match;
    if (data.users.length < 200) break;
    page += 1;
  }
  return null;
}

async function main() {
  if (!isSupabaseConfigured()) {
    await localResetAndSeed();
    console.log(
      'Seeded local demo store (.data/work-locator-db.json) with 12 Pune workers, portfolio items, verifications, 5 jobs, and 40+ events.'
    );
    console.log('Demo login: demo.worker@worklocator.app / Demo@1234');
    return;
  }

  const admin = createSupabaseAdminClient();
  const bundle = buildSeedBundle();

  // Ensure known demo worker auth user exists with confirmed email and Demo@1234 password
  const demoEmail = 'demo.worker@worklocator.app';
  let existingUser = await findUserByEmail(admin, demoEmail);
  let demoUserId = existingUser?.id;

  if (!demoUserId) {
    const { data: created, error } = await admin.auth.admin.createUser({
      email: demoEmail,
      password: 'Demo@1234',
      email_confirm: true,
    });
    if (error) {
      existingUser = await findUserByEmail(admin, demoEmail);
      demoUserId = existingUser?.id;
      if (!demoUserId) throw error;
    } else {
      demoUserId = created.user.id;
    }
  }

  if (existingUser) {
    const { error: updateErr } = await admin.auth.admin.updateUserById(demoUserId, {
      password: 'Demo@1234',
      email_confirm: true,
    });
    if (updateErr) throw updateErr;
  }

  const seededWorkers = bundle.workers.map((w, idx) => ({
    ...w,
    user_id: idx === 0 ? demoUserId! : null,
  }));

  const { error: wErr } = await admin
    .from('workers')
    .upsert(seededWorkers, { onConflict: 'worker_code' });
  if (wErr) throw wErr;

  // Explicitly ensure demo worker WL-PN-0101 is linked to demoUserId
  const { error: linkErr } = await admin
    .from('workers')
    .update({ user_id: demoUserId! })
    .eq('worker_code', 'WL-PN-0101');
  if (linkErr) throw linkErr;

  const { error: cErr } = await admin
    .from('worker_contacts')
    .upsert(bundle.workerContacts, { onConflict: 'worker_id' });
  if (cErr) throw cErr;

  const { error: pErr } = await admin
    .from('portfolio_items')
    .upsert(bundle.portfolio, { onConflict: 'id' });
  if (pErr) throw pErr;

  const { error: vErr } = await admin
    .from('verifications')
    .upsert(bundle.verifications, { onConflict: 'token' });
  if (vErr) throw vErr;

  const { error: jErr } = await admin.from('jobs').upsert(bundle.jobs, { onConflict: 'id' });
  if (jErr) throw jErr;

  const { error: jpErr } = await admin
    .from('job_private')
    .upsert(bundle.jobPrivate, { onConflict: 'job_id' });
  if (jpErr) throw jpErr;

  const { error: eErr } = await admin.from('events').upsert(bundle.events, { onConflict: 'id' });
  if (eErr) throw eErr;

  for (const w of seededWorkers) {
    await admin.rpc('recompute_trust', { p_worker: w.id });
  }

  console.log(
    `Seeded Supabase database idempotently. Linked ${demoEmail} (${demoUserId}) -> WL-PN-0101.`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
