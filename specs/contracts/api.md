# API Contracts: Work Locator

## AI Endpoints (Server-Side Only, Rate-Limited)
- `POST /api/ai/profile-from-voice`
  - Input: `multipart/form-data` (`audio` file <= 2 MB, optional `lang`)
  - Output: `{ data: { name?, trade, skills[], years_experience?, area?, availability?, language, bio_local, bio_en }, meta: { fallback: boolean } }`
- `POST /api/ai/analyze-work-photo`
  - Input: JSON `{ imageBase64, mimeType, trade, lang }` (image <= 5 MB)
  - Output: `{ data: { title, category, skill_tags[], description, quality_note? }, meta: { fallback: boolean } }`
- `POST /api/ai/match-workers`
  - Input: JSON `{ job_id?, description, trade?, lat?, lng?, lang? }`
  - Output: `{ matches: Array<{ worker_id, worker_code, name, trade, area, trust_score, verified_jobs, avg_rating, years_experience, skills, phone, show_phone, photo_url, distance_km?, score, reason }>, meta: { fallback: boolean } }`
- `POST /api/ai/job-from-voice` (P2)
  - Input: `multipart/form-data` (`audio` file <= 2 MB, optional `lang`)
  - Output: `{ data: { description, trade?, budget?, duration?, location_text? }, meta: { fallback: boolean } }`

## Verification & Impact Endpoints
- `POST /api/worker/request-verification` (authenticated worker)
  - Input: `{ job_title, customer_name? }`
  - Output: `{ token, url, whatsappUrl }`
- `GET /api/verify/[token]` (public, service role)
  - Output: `{ token, job_title, customer_name, status, rating, comment, worker: { name, trade, worker_code, photo_url, area } }`
- `POST /api/verify/[token]` (public, service role, one-time)
  - Input: `{ rating: 1..5, comment? }`
  - Output: `{ confirmed: true, trust_score, verified_jobs, avg_rating }` (returns 409 if already confirmed)
- `POST /api/events`
  - Input: `{ type, worker_id?, duration_ms?, meta? }`
  - Output: `{ ok: true }`
- `GET /api/impact`
  - Output: `{ workersOnboarded, avgOnboardingSec, portfolioItems, verifiedJobs, avgRating, jobsPosted, matchesRun, byTrade, byLanguage }`
