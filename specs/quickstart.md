# Quickstart Validation Guide

1. Copy `.env.example` to `.env.local` (leave Supabase/Gemini blank for local demo-store + `GEMINI_MOCK=true`, or fill real keys).
2. Install dependencies: `npm install`
3. Run quality gates:
   - `npm run typecheck`
   - `npm run lint`
   - `npm run test`
   - `npm run test:e2e`
   - `npm run build`
4. Start locally: `npm run dev` (or `npm run build && npm run start`).
5. Verify demo login: `demo.worker@worklocator.app` / `Demo@1234` at `/login`.
