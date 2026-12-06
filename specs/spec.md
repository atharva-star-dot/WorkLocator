# Feature Specification: Work Locator

**Feature Branch**: `main` | **Created**: 2026-12-06 | **Status**: Approved

## User Scenarios & Testing

### User Story 1 - Voice-First Worker Onboarding & Digital ID (Priority: P0)
A skilled worker (e.g., Ramesh, 38, plumber in Pune) picks their language (Hindi, Marathi, or English), speaks a 30-second intro (or uses the manual form if mic/AI is unavailable), reviews/edits the AI-extracted profile, sets login credentials and area/location, and receives a public profile (`/w/[code]`) and printable A6 QR ID card (`/card/[code]`).

**Independent Test**: Complete `/onboard` via both manual entry and mocked voice upload; verify profile renders at `/w/[code]` and `/card/[code]` displays a scannable QR data URL and print-ready layout.

**Acceptance Scenarios**:
1. **Given** `/onboard` loads, **When** the worker taps हिन्दी, मराठी, or English, **Then** all UI strings switch to that language and persist in cookie + localStorage.
2. **Given** the worker records audio (up to 45s auto-stop) and uploads it, **When** `/api/ai/profile-from-voice` succeeds (or returns mock fixture), **Then** the review form pre-fills editable fields (`name`, `trade`, `skills`, `years_experience`, `area`, `availability`, `bio_local`, `bio_en`).
3. **Given** microphone access is denied or AI fails/aborts, **When** onboarding proceeds, **Then** the user sees a friendly fallback message and the manual form remains fully functional.
4. **Given** the worker saves their profile, **When** persistence completes, **Then** an `onboarding_completed` event with `duration_ms` is logged and the worker sees their `WL-PN-XXXX` code, QR code, and link to add their first work photo.

### User Story 2 - AI-Tagged Work Portfolio (Priority: P0)
From `/dashboard/worker`, a logged-in worker uploads a completed work photo (plus optional "before" photo), client-side compressed to max 1280px JPEG (`q0.8`), receives AI-generated title, category, skill tags, description, and quality note in their language, edits if needed, and saves to their public portfolio with before/after slider support.

**Independent Test**: Upload a fixture JPEG in `/dashboard/worker` with mocked `/api/ai/analyze-work-photo`; verify item renders on `/w/[code]` and trust score updates.

**Acceptance Scenarios**:
1. **Given** a worker uploads an image, **When** `/api/ai/analyze-work-photo` returns JSON (live or mock), **Then** fields populate in the worker's language and remain editable before saving.
2. **Given** AI fails or aborts, **When** the failure is handled, **Then** manual portfolio fields appear cleanly without blocking save.
3. **Given** a portfolio item has both `before_url` and `after_url`, **When** opened on `/w/[code]`, **Then** an interactive `BeforeAfterSlider` compares both images.

### User Story 3 - Location-Based Discovery & Map View (Priority: P0)
A customer visits `/workers` without creating an account, searches by keyword or trade, filters by experience, availability, and radius (1–25 km), taps "Near me" to sort by distance, or toggles the Leaflet OpenStreetMap view to inspect worker pins.

**Independent Test**: Visit `/workers` with geolocation mocked, filter by trade and radius, verify ascending `distance_km` tags and map pin rendering.

**Acceptance Scenarios**:
1. **Given** geolocation is granted, **When** the user activates "Near me", **Then** workers within radius return sorted by ascending distance (`distance_km`).
2. **Given** geolocation is unavailable or denied, **When** browsing `/workers`, **Then** non-distance filtering still returns matching workers cleanly.
3. **Given** filters yield zero results, **When** rendered, **Then** the empty state suggests widening the radius or clearing filters.

### User Story 4 - Guest Job Posting & AI Worker Matching (Priority: P0)
A customer posts a job at `/jobs/new` with description, optional trade, location/area, budget, duration, and name; the system saves the job and returns top 5 matched workers ranked with score and a one-line reason, plus Call/WhatsApp/View profile actions. Workers browse `/jobs` and apply once per job.

**Independent Test**: Submit `/jobs/new` as an anonymous customer and verify 5 ranked worker cards with reasons; log in as a worker and apply on `/jobs`.

### User Story 5 - Login-Free Work Verification & Trust Score (Priority: P0)
A worker requests verification from `/dashboard/worker`, generating a single-use token link and localized WhatsApp share URL. A customer opens `/verify/[token]` without logging in, confirms completion, rates 1–5 stars with an optional comment, and immediately increments `verified_jobs`, `avg_rating`, and `trust_score` on `/w/[code]`.

**Independent Test**: Generate verification link as worker, confirm in an unauthenticated browser context, verify trust score rises on `/w/[code]` and reusing `/verify/[token]` shows "already confirmed".

### User Story 6 - Impact Dashboard & Multilingual Experience (Priority: P0)
Public `/impact` displays live metrics (workers onboarded, avg onboarding time, portfolio items, verified jobs, avg rating, jobs posted, matches run, workers by trade bar chart, language split). All user-facing UI strings across EN/HI/MR stay in exact key parity.

### User Story 7 - Polish, Comparison, Job Manage Link, About & PWA (Priority: P1)
Customer job management via secret link (`/jobs/[id]?key=<manage_key>` to shortlist/hire applicants), side-by-side comparison of up to 3 workers on `/workers`, `/about` page, simulated OTP (`123456` labeled DEMO), profile reporting, and `manifest.webmanifest`.

### User Story 8 - Voice Job Posting (Priority: P2)
`/api/ai/job-from-voice` extracts structured job fields from audio when time permits.

### Edge Cases
- Microphone denied, unsupported browser, or >45s recording auto-stop.
- Gemini API unavailable, timeout (>25s), malformed JSON, or `GEMINI_MOCK=true`.
- Empty search/filter results at 360px viewport width.
- Reused or invalid `/verify/[token]`.
- Duplicate job application by the same worker.
- Oversized images (>5 MB) or audio (>2 MB), EXIF metadata removal.

## Requirements

### Functional Requirements
- **FR-001**: System MUST support multilingual UI switching (`en`, `hi`, `mr`) persisted in cookie and localStorage.
- **FR-002**: System MUST provide voice-first and manual worker onboarding producing `workers` records with unique `WL-PN-XXXX` codes.
- **FR-003**: System MUST provide server-side AI extraction (`profile-from-voice`, `analyze-work-photo`, `match-workers`) using Zod validation and deterministic/fixture fallbacks.
- **FR-004**: System MUST compress/resize uploaded images client-side (max 1280px JPEG q0.8) to strip EXIF and enforce size limits.
- **FR-005**: System MUST generate server-side QR codes encoding `${NEXT_PUBLIC_SITE_URL}/w/{worker_code}` and printable A6 ID cards at `/card/[code]`.
- **FR-006**: System MUST support location-based worker discovery using Haversine distance (`nearby_workers`) and client-only Leaflet map toggle.
- **FR-007**: System MUST support anonymous job posting, top-5 worker matching, and authenticated single-application-per-job worker applying.
- **FR-008**: System MUST support single-use login-free verification at `/verify/[token]` updating `trust_score`, `verified_jobs`, and `avg_rating` via `recompute_trust`.
- **FR-009**: System MUST expose live aggregated impact metrics at `/impact` and `GET /api/impact`.
- **FR-010**: System MUST enforce security/privacy rules: server-only secrets, Zod input validation, optional phone visibility, no personal ID numbers, and demo labels on simulated OTP.

### Key Entities
- **Worker**: Digital profile (`worker_code`, `name`, `trade`, `skills`, `years_experience`, `area`, `lat`, `lng`, `availability`, `language`, `bio_local`, `bio_en`, `phone`, `photo_url`, `phone_verified`, `verified_jobs`, `avg_rating`, `trust_score`).
- **PortfolioItem**: Completed work entry (`worker_id`, `title`, `category`, `skill_tags`, `description`, `quality_note`, `before_url`, `after_url`).
- **Job**: Customer work request (`title`, `description`, `trade`, `location_text`, `lat`, `lng`, `budget`, `duration`, `posted_by_name`, `posted_by_phone`, `status`, `manage_key`).
- **Application**: Worker application to a job (`job_id`, `worker_id`, `status`).
- **Verification**: Single-use customer confirmation (`token`, `worker_id`, `job_title`, `customer_name`, `status`, `rating`, `comment`, `confirmed_at`).
- **Event**: Telemetry event (`type`, `worker_id`, `duration_ms`, `meta`).

## Success Criteria

- **SC-001**: Worker onboarding completes in under 2 minutes on the happy path and succeeds with zero AI/mic access.
- **SC-002**: AI photo tagging and job matching complete in under 10 seconds (instant in `GEMINI_MOCK=true`).
- **SC-003**: Zero serious or critical `@axe-core/playwright` accessibility violations on `/`, `/onboard`, `/workers`, `/w/[code]`, `/verify/[token]`.
- **SC-004**: All quality gates (`typecheck`, `lint`, `test`, `test:e2e`, `build`) pass with zero console errors on primary flows at 390px mobile viewport.
