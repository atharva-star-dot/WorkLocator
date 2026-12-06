# Work Locator — Assumptions & Environment Decisions

**Created**: 2026-12-06

1. **Dual-Mode Database & Storage Adapter (`lib/db/`)**:
   - The target production backend is Supabase (Postgres, Auth, Storage) configured via `supabase/schema.sql` and `supabase/rls.sql`.
   - Because local development, CI, and Playwright E2E runs (`GEMINI_MOCK=true`) may execute without live Supabase or Gemini credentials in `.env.local`, `lib/db/` automatically uses a persistent local JSON store (`.data/work-locator-db.json`, pre-seeded with the 12 Pune workers, portfolio items, verifications, jobs, demo login `demo.worker@worklocator.app / Demo@1234`, and 40+ events) whenever `NEXT_PUBLIC_SUPABASE_URL` or `SUPABASE_SERVICE_ROLE_KEY` are unset.
   - Local image uploads in demo-store mode are stored as compressed JPEG files under `.data/uploads/` and served via `/api/media/[...path]` (with path-traversal protection) so `next/image` and browser rendering behave identically to Supabase Storage.
   - Whenever real Supabase env vars are provided, all reads, writes, auth sessions, RPCs (`nearby_workers`, `recompute_trust`), and Storage uploads route through Supabase.

2. **Authentication & Phone-as-Email Demo**:
   - Supabase Auth uses email + password with email confirmation disabled for the hackathon.
   - During onboarding, workers can either enter an email + password OR enter their 10-digit mobile number + password (mapped internally to `<digits>@worker.worklocator.app` as the auth email) so low-literacy workers without an email address can still create an account effortlessly.
   - Simulated phone OTP verification uses fixed demo OTP `123456` and is always labeled `"Phone verified (demo)"` / `"फ़ोन सत्यापित (डेमो)"` / `"फोन पडताळणी (डेमो)"`.

3. **Pune Area Coordinates**:
   - Preset coordinates are provided for all 12 specified Pune areas (`Kothrud`, `Hadapsar`, `Wakad`, `Baner`, `Hinjewadi`, `Pimpri`, `Chinchwad`, `Katraj`, `Viman Nagar`, `Shivajinagar`, `Kharadi`, `Aundh`) for geolocation fallback during onboarding, worker discovery, and job posting.

4. **Windows PowerShell Execution Policy**:
   - On this Windows host, `npm.ps1` / `npx.ps1` are blocked by PowerShell execution policy, so `npm.cmd` and `npx.cmd` are used for CLI verification while `package.json` scripts (`dev`, `build`, `start`, `lint`, `typecheck`, `test`, `test:e2e`, `seed`) remain standard cross-platform commands.

5. **Deployment Without Interactive Cloud Credentials**:
   - Vercel CLI and Supabase CLI are not pre-installed or authenticated in this environment. The codebase, `vercel.json` / `next.config`, `.env.example`, `supabase/schema.sql`, `supabase/rls.sql`, and `scripts/seed.ts` are prepared for one-command Vercel + Supabase deployment, and production build + local production server (`npm run build && npm run start`) are verified locally.

6. **Seeded Portfolio Imagery**:
   - Seed data uses `https://picsum.photos/seed/{slug}/1200/800` placeholder URLs (allowed via `next.config` `images.remotePatterns`), while uploaded portfolio images in local demo mode or Supabase Storage use actual uploaded JPEGs.
