# Data Model: Work Locator

Canonical SQL lives in `supabase/schema.sql` and `supabase/rls.sql`.

## Entities & Constraints

### `workers`
- `workers.id`: `uuid` PK
- `workers.worker_code`: `text` unique, matches `^WL-[A-Z]{2}-\d{4,}$` (default `WL-PN-0100+`)
- `workers.user_id`: nullable `uuid` referencing `auth.users`
- `workers.name`: required `text` (1–120 chars)
- `workers.trade`: required enum string (`plumber | electrician | mason | carpenter | painter | welder | furniture | labourer | other`)
- `workers.skills`: `text[]` (default `{}`)
- `workers.years_experience`: `int` >= 0 (default 0)
- `workers.area`: nullable `text`
- `workers.city`: `text` (default `'Pune'`)
- `workers.lat`, `workers.lng`: nullable `float8`
- `workers.availability`: `'available' | 'busy' | 'weekends'` (default `'available'`)
- `workers.preferred_work`: nullable `'daily wage' | 'contract' | 'both' | text`
- `workers.language`: `'hi' | 'mr' | 'en'` (default `'hi'`)
- `workers.bio_local`, `workers.bio_en`: nullable `text`
- `workers.phone`: nullable `text` (optional; displayed only with `show_phone` consent; never sent to Gemini)
- `workers.show_phone`: `boolean` (default `true` when phone entered, configurable in dashboard)
- `workers.photo_url`: nullable `text`
- `workers.phone_verified`: `boolean` (default `false`; demo OTP `123456`)
- `workers.verified_jobs`: `int` (recomputed)
- `workers.avg_rating`: `numeric(3,2)` (recomputed)
- `workers.trust_score`: `int` 0..100 (recomputed via `recompute_trust`)

### `portfolio_items`
- `portfolio_items.id`: `uuid` PK
- `portfolio_items.worker_id`: FK `workers.id` cascade
- `portfolio_items.title`: `text`
- `portfolio_items.category`: `text`
- `portfolio_items.skill_tags`: `text[]`
- `portfolio_items.description`: `text`
- `portfolio_items.quality_note`: nullable `text`
- `portfolio_items.before_url`: nullable `text`
- `portfolio_items.after_url`: required `text`

### `jobs`
- `jobs.id`: `uuid` PK
- `jobs.title`: nullable `text`
- `jobs.description`: required `text` (min 5 chars)
- `jobs.trade`: nullable `text`
- `jobs.location_text`: nullable `text`
- `jobs.lat`, `jobs.lng`: nullable `float8`
- `jobs.budget`: nullable `int`
- `jobs.duration`: nullable `text`
- `jobs.posted_by_name`: nullable `text`
- `jobs.posted_by_phone`: nullable `text`
- `jobs.status`: `'open' | 'filled' | 'closed'` (default `'open'`)
- `jobs.manage_key`: `text` hex secret for P1 customer management link (`/jobs/[id]?key=...`)

### `applications`
- `applications.id`: `uuid` PK
- `applications.job_id`: FK `jobs.id` cascade
- `applications.worker_id`: FK `workers.id` cascade
- `applications.status`: `'applied' | 'shortlisted' | 'hired' | 'rejected'`
- Unique constraint: `(job_id, worker_id)`

### `verifications`
- `verifications.token`: `text` PK (24-char random hex)
- `verifications.worker_id`: FK `workers.id` cascade
- `verifications.job_title`: required `text`
- `verifications.customer_name`: nullable `text`
- `verifications.status`: `'pending' | 'confirmed'`
- `verifications.rating`: `int` 1..5
- `verifications.comment`: nullable `text`
- `verifications.confirmed_at`: nullable `timestamptz`

### `events`
- `events.id`: `uuid` PK
- `events.type`: `'onboarding_completed' | 'job_posted' | 'match_run' | 'verification_confirmed' | 'report'`
- `events.worker_id`: nullable `uuid`
- `events.duration_ms`: nullable `int`
- `events.meta`: nullable `jsonb`
