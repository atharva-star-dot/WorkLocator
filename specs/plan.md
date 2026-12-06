# Implementation Plan: Work Locator

**Branch**: `main` | **Date**: 2026-12-06 | **Spec**: [specs/spec.md](./spec.md)

## Summary
Build **Work Locator**, a mobile-first, multilingual (EN/HI/MR) web platform in Next.js 15 App Router + TypeScript + Tailwind CSS + Supabase + Gemini (`@google/genai`) empowering India's informal skilled workers with voice-first onboarding, AI-tagged portfolios, QR ID cards, location-based discovery, AI job matching, login-free customer verifications, and an impact dashboard.

## Technical Context
- **Language/Version**: TypeScript 5.x (`strict: true`), Next.js 15 (App Router), React 19
- **Primary Dependencies**: `@supabase/supabase-js`, `@supabase/ssr`, `@google/genai`, `zod`, `qrcode`, `lucide-react`, `react-leaflet`, `leaflet`, `tsx`
- **Storage**: Supabase Postgres + Supabase Storage (`work-media`) with automatic local persistent JSON/file fallback (`.data/`) when Supabase credentials are absent
- **Testing**: Vitest (`tests/unit/`), Playwright + `@axe-core/playwright` (`tests/e2e/`)
- **Target Platform**: Mobile-first web (360px–390px viewport), responsive desktop, Vercel deployment
- **Performance Goals**: Client-side image compression <= 1280px JPEG q0.8, lazy-loaded Leaflet map, skeleton loaders, <10s AI calls with 25s timeout + single retry + mock fallback
- **Constraints**: Server-only secrets (`SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`), single-use verification tokens, rate-limited AI endpoints, no personal ID numbers stored

## Constitution Check
- Spec-driven vertical slices aligned with Section 14 phases: PASS
- Mobile-first (min 48px tap targets, 360px safe) & EN/HI/MR parity with Noto Sans + Noto Sans Devanagari: PASS
- Resilient AI (`GEMINI_MOCK=true` + Zod + timeout + fixture fallback): PASS
- Dual-mode data layer preserving full Supabase SQL/RLS while enabling self-contained local/E2E execution: PASS
- Continuous gates (`typecheck`, `lint`, `test`, `test:e2e`, `build`): PASS

## Project Structure

```text
work-locator/
├── app/
│   ├── layout.tsx
│   ├── page.tsx
│   ├── onboard/page.tsx
│   ├── login/page.tsx
│   ├── w/[code]/page.tsx
│   ├── card/[code]/page.tsx
│   ├── dashboard/worker/page.tsx
│   ├── workers/page.tsx
│   ├── jobs/page.tsx
│   ├── jobs/new/page.tsx
│   ├── jobs/[id]/page.tsx
│   ├── verify/[token]/page.tsx
│   ├── impact/page.tsx
│   ├── about/page.tsx
│   └── api/
│       ├── ai/{profile-from-voice,analyze-work-photo,match-workers,job-from-voice}/route.ts
│       ├── auth/{login,logout,register,me}/route.ts
│       ├── workers/route.ts
│       ├── worker/{me,portfolio,request-verification,verify-phone}/route.ts
│       ├── jobs/{route.ts,[id]/route.ts,apply/route.ts}
│       ├── verify/[token]/route.ts
│       ├── events/route.ts
│       ├── impact/route.ts
│       └── media/[...path]/route.ts
├── components/
├── lib/
│   ├── ai/{client.ts,prompts.ts,schemas.ts,fixtures.ts}
│   ├── db/{index.ts,supabase.ts,local.ts,types.ts}
│   ├── supabase/{client.ts,server.ts,admin.ts}
│   ├── i18n.ts
│   ├── trust.ts
│   ├── geo.ts
│   ├── image.ts
│   ├── rate-limit.ts
│   └── validation.ts
├── scripts/seed.ts
├── supabase/{schema.sql,rls.sql}
├── specs/
├── docs/DEMO_SCRIPT.md
└── tests/{unit,e2e}/
```

## Phases (Section 14)
1. **Phase 1 — Foundation**: Spec Kit docs, Next.js 15 + Tailwind tokens + fonts, i18n, layout (`BottomNav`, `LanguageToggle`), Supabase SQL + dual-mode `lib/db`, `.env.example`, `lib/ai` skeleton, Vitest + Playwright config.
2. **Phase 2 — Worker Identity**: `/onboard` (voice + manual + location), `/login`, `/w/[code]`, `/card/[code]`, `/dashboard/worker` basics, unit tests (trust, haversine, workerCode, zod, i18n, image), E2E 1, 2, 3, 8.
3. **Phase 3 — Portfolio & AI Photo**: Client image compression, upload storage, `/api/ai/analyze-work-photo`, `PortfolioGrid`, `BeforeAfterSlider`, E2E 4.
4. **Phase 4 — Discovery & Jobs**: `/workers` search/filters/Near me/`MapView`, `/jobs`, `/jobs/new` + `/api/ai/match-workers`, applications, E2E 5 & 6.
5. **Phase 5 — Trust & Impact**: `/api/worker/request-verification`, `/verify/[token]`, `recompute_trust`, `/impact`, `scripts/seed.ts`, E2E 7 & 9.
6. **Phase 6 — Polish & Hardening**: Full i18n audit, a11y fixes (E2E 10), resilience (E2E 11), P1 items (`compare`, `/jobs/[id]?key=`, `/about`, `manifest.webmanifest`, simulated OTP `123456`, report profile), `README.md`, `DEMO_SCRIPT.md`, `QA_REPORT.md`, final gates.
