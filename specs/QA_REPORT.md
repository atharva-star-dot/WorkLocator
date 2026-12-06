# Work Locator — QA Report

**Date**: 2026-12-06  
**Environment**: Windows local Next.js 15.5.29 (`node` / `npm.cmd`), audited against `specs/*` (`WORK_LOCATOR_MASTER_PROMPT.md` was not present in the repository).

## Automated Quality Gates (Observed Results)

| Gate | Command | Result | Scope & Notes |
|---|---|---|---|
| TypeScript | `npm run typecheck` (`tsc --noEmit`) | PASS | Exit code `0`, `strict: true` |
| ESLint | `npm run lint` (`next lint`) | PASS | Exit code `0`, 0 warnings, 0 errors |
| Unit Tests | `npm run test` (`vitest run`) | PASS | Exit code `0`, **12 files, 21 tests** (`smoke`, `trust`, `geo`, `i18n`, `image`, `matching`, `verification`, `ai`, `gemini-live-path`, `env-routing`, `auth-errors`, `impact`) |
| Production Build | `npm run build` (`next build`) | PASS | Exit code `0`, 20 routes compiled cleanly (ran with network access for `next/font/google`) |
| Mobile E2E & A11y | `npm run test:e2e` (`playwright test`) | PASS | Exit code `0`, **14/14 tests** at `390×844` mobile Chromium against `next start` (`GEMINI_MOCK=true`, `.data` store, `NEXT_PUBLIC_SITE_URL=http://127.0.0.1:3000`) |

## Production Environment & Security Audit

1. **Vercel / Supabase Dual-Mode Guard (Never Falls Back to `.data/` on Vercel)**
   - Verified `lib/db/index.ts` routes every DB, Auth, and Storage operation to `lib/db/supabase.ts` whenever `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` are set (`isSupabaseConfigured() === true`).
   - Added a fail-fast guard in `lib/db/index.ts` when `process.env.VERCEL === '1'` and Supabase env vars are missing so Vercel can never silently fall back to `.data/work-locator-db.json` (verified by `tests/unit/env-routing.test.ts`).
   - Updated `supabase/schema.sql` (`nearby_workers` RPC) and `lib/db/supabase.ts` (`supabaseListWorkers` hydration + `worker_code` sequence lookup) so Map View pins (`lat`/`lng`), phone visibility, and worker codes work cleanly in Supabase mode.

2. **`NEXT_PUBLIC_SITE_URL` Used for Every QR & Verification Link**
   - `app/w/[code]/page.tsx` and `app/card/[code]/page.tsx` generate server-side QR data URLs using `process.env.NEXT_PUBLIC_SITE_URL`.
   - Fixed `components/QRCard.tsx` to prefer `process.env.NEXT_PUBLIC_SITE_URL` over `window.location.origin` when `profileUrl` is omitted (e.g. `/onboard` completion screen).
   - Fixed `app/api/worker/request-verification/route.ts` to prefer `process.env.NEXT_PUBLIC_SITE_URL` over the request `Origin` header for both verification URLs and WhatsApp share links (verified by `tests/unit/env-routing.test.ts`).

3. **`GEMINI_MOCK=false` Uses Real `@google/genai` API**
   - Verified `lib/ai/client.ts` initializes `GoogleGenAI` with `GEMINI_API_KEY` and calls `client.models.generateContent` when `GEMINI_MOCK=false`, with 25s timeout, 1 retry, Zod validation, and markdown JSON-fence stripping (verified via mocked client test in `tests/unit/gemini-live-path.test.ts`).

4. **Repository & Build Fixes Applied**
   - Added `.env.example` matching `README.md`.
   - Set `outputFileTracingRoot` in `next.config.ts` to eliminate the multi-lockfile root warning.
   - Switched `vitest.config.ts` `environment` from `jsdom` to `node` so `vitest run` exits `0` without hitting parent-directory `package.json` `EPERM` errors in sandboxed runs.

## Checklist Results (Verified by E2E & Unit Suites)

- **360px width & mobile viewport (390×844)**: Verified via `E2E-12` across `/`, `/workers`, `/w/WL-PN-0101`, `/impact`, `/about` — zero horizontal overflow (`scrollWidth <= clientWidth`).
- **Accessibility (`@axe-core/playwright`)**: Verified via `E2E-10` on `/`, `/onboard`, `/workers`, `/w/WL-PN-0101`, `/verify/seedver0101aabbccdd` — zero serious or critical WCAG AA violations and zero `console.error` events.
- **Multilingual UI (EN/HI/MR)**: Verified dictionary key parity in `tests/unit/i18n.test.ts` and Hindi switch in `E2E-1`.
- **Print ID Card (`/card/[code]`)**: Verified via `E2E-8` (`emulateMedia({ media: 'print' })`) — QR renders as base64 PNG data URL and bottom navigation is hidden in print media.
- **AI / Mic Failure Fallbacks**: Verified via `E2E-3`, `E2E-11`, and `tests/unit/ai.test.ts` — aborted AI routes cleanly fall back to manual editable forms.
- **Empty States**: Verified via `E2E-12` on `/workers` with "Clear Filters" recovery action.

## Skipped / Not Executed in This Environment

- **Audit against `WORK_LOCATOR_MASTER_PROMPT.md`**: File is not present in the repository; audited against the derived `specs/` documents instead.
- **Live Vercel deployment & live URL**: Vercel CLI is not installed and no `.vercel` project or live deployment URL is configured in this workspace.
- **Live Supabase integration & `npm run seed` on Supabase**: No live Supabase credentials are provisioned in `.env.local`; Supabase routing was verified by code inspection and mocked unit tests (`tests/unit/env-routing.test.ts`), while E2E ran against the local `.data` seeded store.
- **Live Gemini API network call**: No `GEMINI_API_KEY` is provisioned in `.env.local`; `GEMINI_MOCK=false` behavior was verified via mocked `@google/genai` unit tests (`tests/unit/gemini-live-path.test.ts`) rather than a live Google API request.
- **Physical mobile camera QR scan & hosted Lighthouse CI**: Require a deployed public URL and external device/CI runner.
