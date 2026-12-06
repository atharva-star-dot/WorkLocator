create extension if not exists pgcrypto;
create sequence if not exists worker_seq start 100;

create table if not exists workers (
  id uuid primary key default gen_random_uuid(),
  worker_code text unique not null default ('WL-PN-' || lpad(nextval('worker_seq')::text, 4, '0')),
  user_id uuid references auth.users on delete set null,
  name text not null,
  trade text not null,                    -- plumber|electrician|mason|carpenter|painter|welder|furniture|labourer|other
  skills text[] not null default '{}',
  years_experience int default 0,
  area text, city text default 'Pune',
  lat float8, lng float8,
  availability text default 'available',  -- available|busy|weekends
  preferred_work text,                    -- e.g. 'daily wage' | 'contract' | 'both'
  language text default 'hi',
  bio_local text, bio_en text,
  show_phone boolean default true,
  photo_url text,
  phone_verified boolean default false,   -- DEMO: simulated OTP
  verified_jobs int default 0,
  avg_rating numeric(3,2) default 0,
  trust_score int default 0,
  created_at timestamptz default now()
);

create table if not exists worker_contacts (
  worker_id uuid primary key references workers(id) on delete cascade,
  phone text,
  updated_at timestamptz default now()
);

create table if not exists portfolio_items (
  id uuid primary key default gen_random_uuid(),
  worker_id uuid references workers on delete cascade,
  title text, category text, skill_tags text[] default '{}',
  description text, quality_note text,
  before_url text, after_url text,        -- after_url is the main image
  created_at timestamptz default now()
);

create table if not exists jobs (
  id uuid primary key default gen_random_uuid(),
  title text, description text not null, trade text,
  location_text text, lat float8, lng float8,
  budget int, duration text,
  posted_by_name text,
  status text default 'open',             -- open|filled|closed
  created_at timestamptz default now()
);

create table if not exists job_private (
  job_id uuid primary key references jobs(id) on delete cascade,
  posted_by_phone text,
  manage_key text not null default encode(gen_random_bytes(8), 'hex'),
  owner_user_id uuid references auth.users on delete set null,
  created_at timestamptz default now()
);

create table if not exists applications (
  id uuid primary key default gen_random_uuid(),
  job_id uuid references jobs on delete cascade,
  worker_id uuid references workers on delete cascade,
  status text default 'applied',          -- applied|shortlisted|hired|rejected
  created_at timestamptz default now(),
  unique (job_id, worker_id)
);

create table if not exists verifications (
  token text primary key default encode(gen_random_bytes(12), 'hex'),
  worker_id uuid references workers on delete cascade,
  job_title text not null,
  customer_name text,
  status text default 'pending',          -- pending|confirmed
  rating int check (rating between 1 and 5),
  comment text,
  created_at timestamptz default now(),
  confirmed_at timestamptz
);

create table if not exists events (
  id uuid primary key default gen_random_uuid(),
  type text not null,                     -- onboarding_completed|job_posted|match_run|verification_confirmed|report
  worker_id uuid, duration_ms int, meta jsonb,
  created_at timestamptz default now()
);

create index if not exists idx_workers_trade on workers (trade);
create index if not exists idx_workers_skills on workers using gin (skills);
create index if not exists idx_portfolio_worker on portfolio_items (worker_id);

create or replace function recompute_trust(p_worker uuid) returns void language plpgsql as $$
declare v_jobs int; v_avg numeric; v_port int; v_comp int; v_score int;
begin
  select count(*), coalesce(avg(rating),0) into v_jobs, v_avg
    from verifications where worker_id = p_worker and status = 'confirmed';
  select count(*) into v_port from portfolio_items where worker_id = p_worker;
  select (case when name is not null then 20 else 0 end
        + case when trade is not null then 20 else 0 end
        + case when coalesce(array_length(skills,1),0) > 0 then 20 else 0 end
        + case when area is not null then 20 else 0 end
        + case when bio_en is not null then 20 else 0 end) into v_comp
    from workers where id = p_worker;
  v_score := least(100, v_jobs*12 + round(v_avg*8) + v_port*3 + round(v_comp*0.2));
  update workers set trust_score = v_score, verified_jobs = v_jobs, avg_rating = round(v_avg,2)
    where id = p_worker;
end $$;

create or replace function nearby_workers(
  p_lat float8, p_lng float8, p_radius_km float8 default 10,
  p_trade text default null, p_q text default null,
  p_min_exp int default 0, p_available boolean default null
) returns table (
  id uuid, worker_code text, user_id uuid, name text, trade text, skills text[],
  years_experience int, area text, city text, lat float8, lng float8,
  availability text, preferred_work text, language text, bio_local text, bio_en text,
  show_phone boolean, photo_url text, phone_verified boolean,
  trust_score int, verified_jobs int, avg_rating numeric, created_at timestamptz,
  distance_km float8
) language sql stable as $$
  with d as (
    select w.*, 6371 * 2 * asin(sqrt(
      power(sin(radians(w.lat - p_lat)/2),2) +
      cos(radians(p_lat)) * cos(radians(w.lat)) * power(sin(radians(w.lng - p_lng)/2),2)
    )) as distance_km
    from workers w where w.lat is not null and w.lng is not null
  )
  select id, worker_code, user_id, name, trade, skills, years_experience, area, city,
         lat, lng, availability, preferred_work, language, bio_local, bio_en,
         show_phone, photo_url, phone_verified,
         trust_score, verified_jobs, avg_rating, created_at, distance_km
  from d
  where distance_km <= p_radius_km
    and (p_trade is null or trade = p_trade)
    and (p_q is null or name ilike '%'||p_q||'%' or p_q = any(skills) or trade ilike '%'||p_q||'%')
    and years_experience >= p_min_exp
    and (p_available is null or (availability = 'available') = p_available)
  order by distance_km asc, trust_score desc;
$$;
