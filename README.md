# Work Locator

**Tagline (EN):** Find the skill. See the work. Trust the worker.  
**Tagline (HI):** हर हुनर की पहचान, हर काम का ठिकाना।  
**Pitch:** Speak your skill, show your work, get found.

Built for **KAAM-SETU (PromptWars × HackAegis × DYPTC)** using Spec-Driven Development ([`specs/`](./specs/)).

- **Live Deployment:** *Pending Vercel URL* (set `NEXT_PUBLIC_SITE_URL` in Vercel Project Settings to your production URL, then replace this line)
- **Repository:** https://github.com/atharva-star-dot/WorkLocator

---

## Problem & Solution

India's informal skilled workers (plumbers, electricians, masons, carpenters, painters, welders, furniture craftsmen, and labourers) often lack a credible digital identity. Customers struggle to judge workmanship quality and trust before hiring.

**Work Locator** solves this with:
1. **Voice-First Onboarding (HI / MR / EN):** Workers speak for 30 seconds; Gemini extracts structured profile fields and bilingual bios with zero typing required.
2. **AI Photo → Portfolio:** Workers upload completed work photos (compressed client-side to ≤1280px JPEG); Gemini writes title, category, skill tags, and description in the worker's language, with before/after slider support.
3. **Public Profile + Printable QR ID Card:** Every worker receives a unique `WL-PN-XXXX` code, public profile (`/w/[code]`), and printable A6 QR ID card (`/card/[code]`).
4. **Location-Based Discovery & Map View:** Customers browse `/workers` without signing up, filter by trade/experience/availability/radius, sort by Haversine distance (`Near me`), toggle an OpenStreetMap Leaflet map, and compare up to 3 workers side-by-side.
5. **AI Job Matching:** Guests post jobs at `/jobs/new` (by text or voice) and receive top-5 ranked worker matches with one-line reasons and deterministic fallback scoring.
6. **Login-Free Verified Reputation:** Workers send a single-use WhatsApp link (`/verify/[token]`); customers confirm completion and rate 1–5 stars without creating an account, immediately updating the worker's Trust Score.
7. **Live Impact Dashboard (`/impact`):** Tracks workers onboarded, average onboarding time, portfolio items, verified jobs, ratings, trades, and languages.

---

## Architecture

```mermaid
flowchart LR
  Worker["Worker Mobile Browser"] -->|"Voice / Photo / Profile"| NextApp["Next.js 15 App Router"]
  Customer["Customer Browser (No Login)"] -->|"Search / Job Post / Verify Token"| NextApp
  NextApp -->|"Server-Side Only (Zod + 25s Timeout)"| Gemini["@google/genai (gemini-2.5-flash)"]
  NextApp -->|"Dual-Mode DB Layer (lib/db)"| Supabase["Supabase (Postgres + RLS + Auth + Storage)"]
  NextApp -.->|"Local/Mock Fallback when Env Unset"| LocalStore[".data/work-locator-db.json"]
```

---

## Screenshots (Placeholders)

- Landing & Multilingual Toggle (`/`) — *placeholder*
- Voice Onboarding & QR Success (`/onboard`) — *placeholder*
- Public Worker Profile & Before/After Portfolio (`/w/WL-PN-0101`) — *placeholder*
- Worker Discovery & Map View (`/workers`) — *placeholder*
- Printable A6 QR ID Card (`/card/WL-PN-0101`) — *placeholder*
- Impact Dashboard (`/impact`) — *placeholder*

---

## How Gemini Is Used Safely

All Gemini calls live strictly on the server in `lib/ai/` using `@google/genai` (`GEMINI_MODEL=gemini-2.5-flash` default):
- Structured JSON output (`responseMimeType: 'application/json'`) validated via `zod`.
- 25-second timeout with 1 automatic retry.
- Rate-limited per client IP (`lib/rate-limit.ts`).
- Automatic fallback to realistic EN/HI/MR fixtures (`lib/ai/fixtures.ts`) and deterministic match scoring when `GEMINI_MOCK=true`, `GEMINI_API_KEY` is missing, or the API errors/times out.
- Phone numbers are never sent to Gemini; images are resized/re-encoded client-side (`lib/image.ts`) to strip EXIF metadata.

---

## Setup & Environment Variables

Copy `.env.example` to `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=      # server only
GEMINI_API_KEY=                 # server only
GEMINI_MODEL=gemini-2.5-flash
GEMINI_MOCK=false               # true => use fixtures
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

### Install & Run

```bash
npm install
npm run seed          # seeds Supabase (if configured) or local .data/ demo store
npm run dev
```

When Supabase keys are omitted, the app runs out-of-the-box against the persistent local seeded store (`.data/work-locator-db.json`) so local testing and Playwright E2E run cleanly with zero external setup. For production Supabase, run `supabase/schema.sql` then `supabase/rls.sql`, set all env vars, and run `npm run seed`.

### Demo Worker Login

- **Email:** `demo.worker@worklocator.app`
- **Password:** `Demo@1234`
- **Simulated Phone OTP (Demo):** `123456`

---

## Quality Gates & Testing

```bash
npm run typecheck     # tsc --noEmit
npm run lint          # next lint
npm run test          # Vitest unit tests (tests/unit/)
npm run test:e2e      # Playwright mobile (390x844) + axe-core a11y (tests/e2e/)
npm run build         # Production Next.js build
```

---

## Spec-Driven Development

All specifications, architecture plans, assumptions, task breakdowns, and QA checks live under [`specs/`](./specs/):
- [`specs/constitution.md`](./specs/constitution.md)
- [`specs/spec.md`](./specs/spec.md)
- [`specs/plan.md`](./specs/plan.md)
- [`specs/tasks.md`](./specs/tasks.md)
- [`specs/ASSUMPTIONS.md`](./specs/ASSUMPTIONS.md)
- [`specs/QA_REPORT.md`](./specs/QA_REPORT.md)

---

## Future Work

- WhatsApp conversational bot for voice onboarding & job alerts
- Offline-first PWA background sync for low-connectivity job sites
- Partner-led Aadhaar eKYC and vocational skill certification badges
- Escrow / UPI milestone payments and contractor crew management
- Additional regional Indian languages (Gujarati, Kannada, Tamil, Bengali)
