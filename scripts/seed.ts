import { localResetAndSeed } from '../lib/db/local';
import { buildSeedBundle } from '../lib/db/seed-data';
import { createSupabaseAdminClient, isSupabaseConfigured } from '../lib/supabase/admin';

async function main() {
  if (!isSupabaseConfigured()) {
    await localResetAndSeed();
    console.log('Seeded local demo store (.data/work-locator-db.json) with 12 Pune workers, portfolio items, verifications, 5 jobs, and 40+ events.');
    console.log('Demo login: demo.worker@worklocator.app / Demo@1234');
    return;
  }

  const admin = createSupabaseAdminClient();
  const bundle = buildSeedBundle();

  // Ensure known demo worker auth user exists
  const demoEmail = 'demo.worker@worklocator.app';
  const { data: usersList } = await admin.auth.admin.listUsers();
  let demoUserId = usersList?.users.find((u) => u.email === demoEmail)?.id;

  if (!demoUserId) {
    const { data: created, error } = await admin.auth.admin.createUser({
      email: demoEmail,
      password: 'Demo@1234',
      email_confirm: true,
    });
    if (error) throw error;
    demoUserId = created.user.id;
  }

  const seededWorkers = bundle.workers.map((w, idx) => ({
    ...w,
    user_id: idx === 0 ? demoUserId! : null,
  }));

  const { error: wErr } = await admin.from('workers').upsert(seededWorkers, { onConflict: 'worker_code' });
  if (wErr) throw wErr;

  const { error: pErr } = await admin.from('portfolio_items').upsert(bundle.portfolio, { onConflict: 'id' });
  if (pErr) throw pErr;

  const { error: vErr } = await admin.from('verifications').upsert(bundle.verifications, { onConflict: 'token' });
  if (vErr) throw vErr;

  const { error: jErr } = await admin.from('jobs').upsert(bundle.jobs, { onConflict: 'id' });
  if (jErr) throw jErr;

  const { error: eErr } = await admin.from('events').upsert(bundle.events, { onConflict: 'id' });
  if (eErr) throw eErr;

  for (const w of seededWorkers) {
    await admin.rpc('recompute_trust', { p_worker: w.id });
  }

  console.log('Seeded Supabase database idempotently.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
