# Work Locator Constitution

## Core Principles

### I. Spec-Driven Vertical Slices
Every feature MUST derive directly from the Work Locator Master Build Prompt and trace back to `specs/spec.md`, `specs/plan.md`, and `specs/tasks.md`. Work proceeds strictly in the 6 defined phases, completing all P0 capabilities before P1 or P2.

### II. Mobile-First & Multilingual Accessibility (NON-NEGOTIABLE)
All interfaces MUST work cleanly at 360px–390px mobile widths with minimum 48px tap targets (56–64px for primary actions), high contrast, icon + label pairing, and full EN / Hindi (`hi`) / Marathi (`mr`) dictionary parity rendered with Noto Sans and Noto Sans Devanagari. Zero serious or critical `@axe-core/playwright` violations are permitted.

### III. Resilient AI & Zero-Dead-End Fallbacks
Gemini (`@google/genai`) MUST run strictly server-side behind Zod-validated structured JSON schemas with a 25s timeout and single retry. Whenever `GEMINI_MOCK=true`, `GEMINI_API_KEY` is absent, or an AI/mic/location call fails, the UI and API MUST seamlessly fall back to realistic fixtures, manual input, or deterministic scoring so the demo and user journeys never break.

### IV. Dual-Mode Deployability & Security
The application MUST stay deployable at every phase. Secrets (`SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`) MUST remain server-only and `.env.local` MUST never be committed. Public tables enforce Supabase RLS; `verifications` and `events` are mutated exclusively via server routes. When Supabase environment variables are absent in local/CI/E2E mode, the data layer falls back cleanly to a persistent local seeded store while keeping the production Supabase implementation intact.

### V. Continuous Quality Gates
Every phase MUST pass `npm run typecheck`, `npm run lint`, and `npm run test` before committing (`phase-N: <summary>`). Unit tests (Vitest) and mobile E2E + accessibility tests (Playwright) are written alongside features rather than deferred.

## Technology & Design Constraints

- **Stack**: Next.js 15 App Router, TypeScript (`strict: true`), Tailwind CSS, Supabase (Postgres, Auth, Storage), `@google/genai` (`gemini-2.5-flash` default), `zod`, `qrcode`, `lucide-react`, `react-leaflet` + `leaflet` (OSM tiles, client-only dynamic import).
- **Design Tokens**: `brand-teal` (`#0F766E`), `brand-saffron` (`#F97316`), `ink` (`#111827`), `canvas` (`#F8FAFC`), `rounded-2xl` cards, `rounded-full` chips.
- **Image/Audio Hygiene**: Client-side image resize/compression to max 1280px JPEG (`q0.8`) strips EXIF before upload; images <= 5 MB, audio <= 2 MB; no phone numbers sent to Gemini.

## Governance

This constitution governs all architecture, implementation, and QA decisions for Work Locator. Any assumption or deviation required by environment constraints MUST be documented in `specs/ASSUMPTIONS.md`.

**Version**: 1.0.0 | **Ratified**: 2026-12-06 | **Last Amended**: 2026-12-06
