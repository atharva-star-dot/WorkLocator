# Tasks: Work Locator

**Input**: Design documents from `specs/` (`spec.md`, `plan.md`, `data-model.md`, `contracts/api.md`)

## Phase 1: Setup & Foundation
- [x] T001 Create Next.js 15 App Router + TypeScript strict scaffold (`package.json`, `tsconfig.json`, `next.config.ts`, `tailwind.config.ts`, `.env.example`, `.gitignore`)
- [x] T002 [P] Configure Noto Sans + Noto Sans Devanagari fonts, Tailwind design tokens (`brand-teal`, `brand-saffron`, `ink`, `canvas`), and global layout with `BottomNav` + `LanguageToggle` in `app/layout.tsx`
- [x] T003 [P] Create SQL schema (`supabase/schema.sql`) and RLS policies (`supabase/rls.sql`) for `workers`, `portfolio_items`, `jobs`, `applications`, `verifications`, `events`, `recompute_trust`, and `nearby_workers`
- [x] T004 [P] Implement `lib/i18n.ts` (`en`, `hi`, `mr` dictionaries + `useT` + server helper), `lib/trust.ts`, `lib/geo.ts`, `lib/rate-limit.ts`, and `lib/validation.ts`
- [x] T005 Implement dual-mode repository `lib/db/` (`lib/supabase/*` + persistent local seeded store `lib/db/local.ts` + `lib/db/seed-data.ts`) and `/api/media/[...path]/route.ts`
- [x] T006 [P] Implement `lib/ai/` (`client.ts`, `prompts.ts`, `schemas.ts`, `fixtures.ts`) with Zod validation, 25s timeout, 1 retry, and `GEMINI_MOCK` fallback
- [x] T007 [P] Configure Vitest (`vitest.config.ts`) and Playwright (`playwright.config.ts`) with smoke unit test in `tests/unit/`
- [x] T008 Build landing page `app/page.tsx` with tagline, dual CTAs, 3-step how-it-works, live impact counters, and core UI primitives in `components/`

## Phase 2: Worker Identity (US1 - P0)
- [x] T009 [P] [US1] Write unit tests for `trustScore`, `haversine`, `workerCode`, `zod` AI schemas, and `i18n` parity in `tests/unit/`
- [x] T010 [US1] Implement `POST /api/ai/profile-from-voice` and auth/worker API routes (`app/api/auth/*`, `app/api/workers/route.ts`, `app/api/worker/me/route.ts`) respecting `data-model.md` (`workers.name`, `workers.trade`, `workers.worker_code`, `workers.availability`, `workers.language`)
- [x] T011 [US1] Build `VoiceRecorder`, `QRCard`, `TrustBadge`, `WorkerCard`, `SkillChips` in `components/`
- [x] T012 [US1] Implement `/onboard` (`app/onboard/page.tsx`) with language step, 45s auto-stop voice/manual fallback, editable review form, Pune area/geolocation picker, credentials, and `onboarding_completed` duration logging
- [x] T013 [US1] Implement `/login`, `/w/[code]`, `/card/[code]` (A6 print CSS + Download QR), and `/dashboard/worker` profile/availability controls
- [x] T014 [US1] Add Playwright E2E tests 1, 2, 3, 8 in `tests/e2e/`

## Phase 3: Portfolio & AI Photo (US2 - P0)
- [x] T015 [P] [US2] Implement client-side image compression (`lib/image.ts`, max 1280px JPEG q0.8) + unit test
- [x] T016 [US2] Implement `POST /api/ai/analyze-work-photo` and `POST /api/worker/portfolio` validating `portfolio_items.after_url`, `portfolio_items.before_url`, `portfolio_items.title`, `portfolio_items.skill_tags`
- [x] T017 [US2] Build `PhotoUploader`, `PortfolioGrid`, and `BeforeAfterSlider` in `components/` and wire into `/dashboard/worker` and `/w/[code]`
- [x] T018 [US2] Add Playwright E2E test 4 (portfolio upload + mocked AI analyze)

## Phase 4: Discovery & Jobs (US3 & US4 - P0)
- [x] T019 [P] [US3] Build `FilterSheet`, `DistanceTag`, and client-only `MapView` (`react-leaflet` + OSM tiles) in `components/`
- [x] T020 [US3] Implement `/workers` (`app/workers/page.tsx`) with keyword search, trade chips, radius/exp/availability filters, "Near me" Haversine sorting, and map toggle
- [x] T021 [US4] Implement `POST /api/ai/match-workers` with SQL/distance pre-filter, Gemini ranking, and deterministic fallback ordering (`0.4*skillOverlap + 0.25*trust + 0.2*proximity + 0.15*experience`) + unit test
- [x] T022 [US4] Implement `/jobs/new`, `/jobs`, and `app/api/jobs/*` supporting guest job posting (`jobs.description`, `jobs.status`, `jobs.manage_key`), top-5 matches, and single-application-per-job (`applications.job_id`, `applications.worker_id`)
- [x] T023 [US3] Add Playwright E2E tests 5 & 6 (worker search/near-me/map & guest job post/match)

## Phase 5: Trust & Impact (US5 & US6 - P0)
- [x] T024 [US5] Implement `POST /api/worker/request-verification` and `GET/POST /api/verify/[token]` enforcing single-use `verifications.status` (`pending` -> `confirmed`), `verifications.rating` (1..5), and `recompute_trust` + unit test
- [x] T025 [US5] Build `StarRating` and `/verify/[token]` (`app/verify/[token]/page.tsx`) + WhatsApp share link on `/dashboard/worker`
- [x] T026 [US6] Implement `GET /api/impact`, `POST /api/events`, `/impact` (`app/impact/page.tsx`) with live metrics, CSS trade bar chart, and language split
- [x] T027 [US6] Implement idempotent `scripts/seed.ts` (12 Pune workers, portfolio items, verifications, 5 jobs, 40+ events, `demo.worker@worklocator.app / Demo@1234`)
- [x] T028 [US5] Add Playwright E2E tests 7 & 9 (verification flow + `/impact` seeded counters)

## Phase 6: Polish, P1 Features, A11y & Documentation
- [x] T029 [P] Implement P1 features: worker comparison drawer on `/workers`, `/jobs/[id]?key=` manage flow, `/about`, simulated OTP `123456` (DEMO) + report profile (`events` type `report`), `public/manifest.webmanifest` + icons
- [x] T030 [P] Implement P2 `POST /api/ai/job-from-voice` and voice mic option on `/jobs/new`
- [x] T031 Add Playwright E2E tests 10 (`@axe-core/playwright` on `/`, `/onboard`, `/workers`, `/w/[code]`, `/verify/[token]`) & 11 (AI abort resilience) + 12 (360px overflow & empty states)
- [x] T032 Write `README.md`, `docs/DEMO_SCRIPT.md`, and `specs/QA_REPORT.md`; run full `typecheck`, `lint`, `test`, `test:e2e`, `build` and verify local production server end-to-end
