# Research & Technical Decisions: Work Locator

1. **Dual-Mode Repository (`lib/db/`)**
   - Decision: Abstract database, auth session, and media storage behind `lib/db/` with Supabase as the primary adapter and a persistent local JSON + file adapter (`.data/`) when Supabase env vars are missing.
   - Rationale: Guarantees `npm run test:e2e`, `npm run build`, and offline hackathon demos work seamlessly even before external Supabase credentials are provisioned, while preserving 100% real Supabase Postgres/RLS/Auth/Storage support.

2. **Structured Gemini Calls (`@google/genai`)**
   - Decision: Wrap `GoogleGenAI.models.generateContent` in `generateJSON()` with `responseMimeType: 'application/json'`, `responseSchema`, `AbortController`/timeout (25s), 1 retry, Zod validation, and automatic mock/error fallback to `lib/ai/fixtures.ts`.
   - Rationale: Eliminates brittle regex JSON parsing and prevents any API outage or timeout from breaking the live demo.

3. **Client-Side Leaflet Map**
   - Decision: Import `leaflet` / `react-leaflet` dynamically with `{ ssr: false }` and OpenStreetMap tiles (no API key required).
   - Rationale: Avoids Next.js SSR `window is not defined` errors and requires zero paid map keys.

4. **Client-Side Image Compression**
   - Decision: Canvas re-encoding to max 1280px JPEG (`quality = 0.8`) before upload.
   - Rationale: Strips EXIF GPS/device metadata automatically and keeps uploads fast on low-end mobile data.
