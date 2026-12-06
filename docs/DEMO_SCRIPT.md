# Work Locator — 3-Minute Live Demo Script

**Pre-demo setup:** Start app with seeded data (`npm run seed && npm run dev` or production URL). Keep mobile viewport (`390x844`) ready.

1. **0:00 – 0:25 | Landing & Live Impact (`/`)**
   - Open `/` and highlight the bilingual tagline: *"Find the skill. See the work. Trust the worker. / हर हुनर की पहचान, हर काम का ठिकाना।"*
   - Point out live community impact counters (`Workers Onboarded`, `Verified Jobs`, `Avg Rating`, `Avg Onboarding`).
   - Toggle language between `EN | हिं | मरा` to demonstrate instant full-app localization.

2. **0:25 – 1:05 | Voice-First Worker Onboarding (`/onboard`)**
   - Tap **"I am a worker / मैं कारीगर हूँ"**.
   - Choose **हिन्दी** (`हिन्दी — बोलकर प्रोफ़ाइल बनाएं`).
   - Tap **"बोलने के लिए दबाएं"**, speak a ~20s intro (*"मेरा नाम रमेश है, मैं कोथरूड में 9 साल से प्लंबिंग का काम करता हूँ..."*), and stop recording.
   - Show the AI-prefilled editable review form (`name`, `trade`, `skills`, `years_experience`, `area`, Hindi + English bios).
   - Enter mobile/email + password and save → show generated `WL-PN-XXXX` ID and QR code.

3. **1:05 – 1:35 | AI Photo → Portfolio (`/dashboard/worker`)**
   - Tap **"Add your first work photo"**, select a plumbing/work JPEG.
   - Highlight client-side compression and AI auto-filled Hindi title, skill tags, and description.
   - Save to portfolio and open `/w/[code]` to show the public portfolio & before/after slider.

4. **1:35 – 1:50 | Printable QR Worker ID Card (`/card/[code]`)**
   - Tap **"Print ID Card"** to open `/card/[code]`.
   - Open Print Preview (`Ctrl+P`) to show clean A6 front/back card layout with navigation hidden.

5. **1:50 – 2:20 | Customer Discovery & Map View (`/workers`)**
   - Tap **"Find"** in the bottom nav.
   - Tap **"Near me"** + **Plumber** filter chip + **5 km** radius in Filters.
   - Toggle **Map** view to show worker pins across Pune and open seeded plumber `WL-PN-0101` (`Ramesh Shinde`).

6. **2:20 – 2:45 | Guest Job Post & AI Matching (`/jobs/new`)**
   - Open `/jobs/new`, describe a job (*"Need a plumber in Kothrud for kitchen sink pipe leakage"*), and submit.
   - Show top 5 matched workers with match scores, one-line reasons, and Call/WhatsApp buttons.

7. **2:45 – 3:00 | Login-Free Verification & Impact (`/verify/[token]` & `/impact`)**
   - Request a verification link from `/dashboard/worker` (or open a pending `/verify/[token]` link).
   - Confirm completion + 5 stars without logging in → show Trust Score rising on `/w/[code]`.
   - End on `/impact` with the closing line: **"Work Locator — हर हुनर की पहचान, हर काम का ठिकाना।"**
