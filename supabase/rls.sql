-- Enable Row Level Security on all tables
alter table workers enable row level security;
alter table worker_contacts enable row level security;
alter table portfolio_items enable row level security;
alter table jobs enable row level security;
alter table job_private enable row level security;
alter table applications enable row level security;
alter table verifications enable row level security;
alter table events enable row level security;

-- Public read access for discovery & portfolios
create policy "Public read workers" on workers
  for select using (true);

create policy "Workers insert own profile" on workers
  for insert with check (auth.uid() = user_id);

create policy "Workers update own profile" on workers
  for update using (auth.uid() = user_id);

-- Private worker phone numbers (owner-only RLS; public access via /api/workers/[code]/phone when show_phone=true)
create policy "Workers read own contact" on worker_contacts
  for select using (
    exists (select 1 from workers w where w.id = worker_id and w.user_id = auth.uid())
  );

create policy "Workers insert own contact" on worker_contacts
  for insert with check (
    exists (select 1 from workers w where w.id = worker_id and w.user_id = auth.uid())
  );

create policy "Workers update own contact" on worker_contacts
  for update using (
    exists (select 1 from workers w where w.id = worker_id and w.user_id = auth.uid())
  );

create policy "Public read portfolio" on portfolio_items
  for select using (true);

create policy "Workers manage own portfolio insert" on portfolio_items
  for insert with check (
    exists (select 1 from workers w where w.id = worker_id and w.user_id = auth.uid())
  );

create policy "Workers manage own portfolio update" on portfolio_items
  for update using (
    exists (select 1 from workers w where w.id = worker_id and w.user_id = auth.uid())
  );

create policy "Workers manage own portfolio delete" on portfolio_items
  for delete using (
    exists (select 1 from workers w where w.id = worker_id and w.user_id = auth.uid())
  );

-- Jobs: public read, anon guest insert with length validation
create policy "Public read jobs" on jobs
  for select using (true);

create policy "Anon insert jobs" on jobs
  for insert with check (char_length(description) between 5 and 2000);

-- Private job secrets (owner-only RLS; guest manage_key checked via server service_role route)
create policy "Owners read own job_private" on job_private
  for select using (owner_user_id is not null and auth.uid() = owner_user_id);

create policy "Owners update own job_private" on job_private
  for update using (owner_user_id is not null and auth.uid() = owner_user_id);

-- Applications: authenticated worker can read/insert own
create policy "Workers read own applications" on applications
  for select using (
    exists (select 1 from workers w where w.id = worker_id and w.user_id = auth.uid())
  );

create policy "Workers insert own applications" on applications
  for insert with check (
    exists (select 1 from workers w where w.id = worker_id and w.user_id = auth.uid())
  );

-- Note: verifications and events intentionally have NO public RLS policies.
-- They are accessed strictly through server routes using SUPABASE_SERVICE_ROLE_KEY.

-- Storage bucket for work-media
insert into storage.buckets (id, name, public)
values ('work-media', 'work-media', true)
on conflict (id) do nothing;

create policy "Public read work-media" on storage.objects
  for select using (bucket_id = 'work-media');

create policy "Authenticated upload work-media" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'work-media');
