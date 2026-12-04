# StayFinder AI — Production Smoke Test Report

**Audit Date:** 2026-12-04  
**Frontend URL:** `https://stay-finder-ai.vercel.app/`  
**Backend URL:** `https://stayfinder-ai.onrender.com/`  
**Expected API Base:** `https://stayfinder-ai.onrender.com/api/v1`  
**Mode:** Strictly Read-Only Production Smoke Test (Zero DB Writes, Zero Accounts Created, Zero Code Edits)

---

## 1. Executive Verdict

**OVERALL STATUS: `FAIL` (Frontend-to-Backend Integration Broken by 3 Hosting Env Misconfigurations)**

While both hosting deployments are online, responsive UI rendering passes across Desktop (`1440×900`), Tablet (`768×1024`), and Mobile (`390×844`), and the Render API works directly on `/api/v1/*`, **the live Vercel frontend cannot talk to the live Render backend** because of three exact configuration issues:

1. **Vercel `VITE_API_BASE_URL` is missing `/api/v1`:** The live bundle (`index-D6PCowOB.js`) embeds `https://stayfinder-ai.onrender.com` instead of `https://stayfinder-ai.onrender.com/api/v1`, causing browser fetches to hit `/properties`, `/destinations`, and `/assistant/suggestions` (which lack the `/api/v1` prefix).
2. **Render `CLIENT_ORIGIN` is unset / still defaulted to `http://localhost:5173`:** `Origin: https://stay-finder-ai.vercel.app` is rejected with `403 CORS_FORBIDDEN` on both `GET` and `OPTIONS` preflight, whereas `Origin: http://localhost:5173` returns `200` with `Access-Control-Allow-Origin: http://localhost:5173`.
3. **Render `SUPABASE_ANON_KEY` is missing (`database.configured: false`):** `/api/v1/health` reports `configured: false`, `adminConfigured: true`, `mode: "demo-seeded"`, so catalogue endpoints serve `dataSource: "demo-fallback"` instead of PostgreSQL and Supabase user auth (`createSupabaseAuthClient`) is unconfigured on Render.

Because of (1) and (2), live browser routes cleanly degrade into StayFinder AI's built-in offline `demoData` fallback (`(Offline fallback active.)`), hiding the backend disconnection unless network requests are inspected.

---

## 2. Classification Summary Matrix

| Area | Check | Status | Notes |
| --- | --- | --- | --- |
| **Test 1 — Backend** | `GET /` | **PASS** | `200 OK`, JSON service metadata |
| **Test 1 — Backend** | `GET /api/health` | **PASS** *(env warning)* | `200 OK`, `environment: "production"`, `ai.configured: true`, **but `database.configured: false`** |
| **Test 1 — Backend** | `GET /api/v1/health` | **PASS** *(env warning)* | `200 OK`, same payload (`adminConfigured: true`, `configured: false`) |
| **Test 1 — Backend** | CORS for `https://stay-finder-ai.vercel.app` | **FAIL** | `403 CORS_FORBIDDEN` on `GET` and `OPTIONS`; `http://localhost:5173` still allowed (`200`) |
| **Test 2 — Frontend** | Homepage & property listings (`/`) | **PASS** *(offline fallback UI)* | Renders hero, booking bar, featured sanctuary, curated grid; `0` console errors |
| **Test 2 — Frontend** | Search & filters (`/search`) | **PASS** *(offline fallback UI)* | Renders 12 stays, filter rail/chips, demo disclosures; `0` console errors |
| **Test 2 — Frontend** | Property detail (`/stays/assagao-laterite-house`) | **PASS** *(offline fallback UI)* | Renders 5-panel gallery, INR tariff estimator (`₹11,200 / night`), `DEMO LISTING` |
| **Test 2 — Frontend** | Login & registration page rendering (`/login`, `/register`) | **PASS** | Clean SPA routing + forms rendered (`0` console errors) |
| **Test 2 — Frontend** | Wishlist interface (`/wishlist`) | **PASS** | Renders `"Your saved stays (0)"` (`0` console errors) |
| **Test 2 — Frontend** | AI Stay Assistant UI (`/assistant`) | **PASS** *(UI)* / **FAIL** *(live fetch)* | Page renders cleanly, but initial `GET /assistant/suggestions` fails (`net::ERR_FAILED`) |
| **Test 2 — Frontend** | Comparison interface | **NOT TESTED** | Interactive compare drawer triggers on matched recommendations (blocked in live browser by broken AI API fetch) |
| **Test 3 — API Integration** | Frontend requests target deployed Render `/api/v1` | **FAIL** | Browser hits `https://stayfinder-ai.onrender.com/*` without `/api/v1` and fails (`net::ERR_FAILED`) |
| **Test 3 — API Integration** | Zero browser runtime `localhost` requests | **PASS** | Zero requests to `localhost`/`127.0.0.1` across all 13 browser page checks *(dead fallback literal remains in minified JS)* |
| **Test 3 — API Integration** | Direct Render `GET /api/v1/properties` & search filters | **PASS** *(demo fallback)* | `200 OK` (`12` stays; Jaipur `maxPrice=9000` -> `2` stays), serving `dataSource: "demo-fallback"` |
| **Test 3 — API Integration** | Auth integration (read-only verification) | **FAIL / BLOCKED** | Unauthenticated `/api/v1/auth/me`, `/wishlist`, `/bookings` return `401 UNAUTHORIZED`, but live Supabase Auth is blocked on Render (`SUPABASE_ANON_KEY` missing -> `database.configured: false`) + browser CORS `403` |
| **Test 3 — API Integration** | AI Stay Assistant live query (`POST /api/v1/assistant/query`) | **PASS** *(direct)* / **FAIL** *(browser)* | Direct Render `POST` returns `200 OK` (`matchType: "exact"`, Gemini `enabled`), fails cross-origin from Vercel |
| **Test 4 — Booking Safety** | Booking auth guards & disclosures | **PASS** | `/booking/review` & `/booking/confirmation/demo` redirect unauthenticated users cleanly to `/login`; zero DB writes |
| **Test 4 — Booking Safety** | Authenticated Booking Review & Confirmation UI | **NOT TESTED** | Guarded by `<ProtectedRoute />`; not accessed in order to avoid creating test accounts or reservations |
| **Test 5 — Responsive** | Desktop (`1440 × 900`) | **PASS** | `0px` horizontal overflow (`1425/1425`), `0` console errors across 9 routes |
| **Test 5 — Responsive** | Tablet (`768 × 1024`) | **PASS** | `0px` horizontal overflow (`753/753`), `0` console errors, `0` broken images |
| **Test 5 — Responsive** | Mobile (`390 × 844`) | **PASS** | `0px` horizontal overflow (`390/390`), `0` console errors, `0` broken images |

---

## 3. Detailed Test Evidence

### Test 1 — Backend (`https://stayfinder-ai.onrender.com/`)

1. **`GET https://stayfinder-ai.onrender.com/`** — **`PASS` (`200 OK`)**
   ```json
   {
     "success": true,
     "data": {
       "name": "StayFinder AI API",
       "tagline": "Discover better stays. Plan smarter trips.",
       "health": "/api/health",
       "v1Health": "/api/v1/health"
     }
   }
   ```
2. **`GET /api/health` & `GET /api/v1/health`** — **`PASS` (`200 OK`, with Supabase public key defect)**
   - Both endpoints returned `200 OK` (`environment: "production"`, `uptimeSeconds: 631–632`, `ai: { provider: "google-gemini", configured: true, status: "enabled" }`).
   - **Defect observed:**
     ```json
     "database": {
       "provider": "supabase-postgresql",
       "configured": false,
       "adminConfigured": true,
       "mode": "demo-seeded"
     }
     ```
     Per [database.ts](file:///c:/Users/VISHAL/OneDrive/Desktop/StayFinder-AI/server/src/config/database.ts#L23-L29), `adminConfigured: true` + `configured: false` occurs only when `SUPABASE_URL` and `SUPABASE_SECRET_KEY` are present on Render while **`SUPABASE_ANON_KEY` is missing or empty**.
3. **CORS Verification (`Origin: https://stay-finder-ai.vercel.app`)** — **`FAIL`**
   - `GET /api/v1/health` with `Origin: https://stay-finder-ai.vercel.app` → **`403`** (`error.code: "CORS_FORBIDDEN"`, no `Access-Control-Allow-Origin`).
   - `OPTIONS /api/v1/assistant/query` preflight with `Origin: https://stay-finder-ai.vercel.app` → **`403`**, no CORS allow headers.
   - `GET /api/v1/health` with `Origin: https://stay-finder-ai.vercel.app/` (trailing slash) → **`403`**.
   - `GET /api/v1/health` with `Origin: http://localhost:5173` → **`200`** with `Access-Control-Allow-Origin: http://localhost:5173`, confirming Render is still using the default `CLIENT_ORIGIN` (`http://localhost:5173`).

---

### Test 2 — Frontend (`https://stay-finder-ai.vercel.app/`)

All 10 tested SPA URLs (`/`, `/search`, `/stays/goa-assagao-laterite-villa`, `/stays/assagao-laterite-house`, `/login`, `/register`, `/wishlist`, `/assistant`, `/booking/review`, `/booking/confirmation/demo`, `/my-bookings`) returned HTTP `200` with `<div id="root">` and title `"StayFinder AI — Stay somewhere remembered."`.

Headless Chromium (`1440×900`, `768×1024`, `390×844`) recorded **`0` console errors** and **`0` uncaught exceptions** across all 13 checks:
- **Homepage (`/`):** Hero courtyard image (`/images/stays/assagao-laterite-house.jpg`, `200`, `1,131,593` bytes), serif `"Stay somewhere remembered."`, 4-column Booking Bar, AI concierge underline bar, and Featured Sanctuary split rendered cleanly.
  - *Visual/asset notes observed:* On initial uncached `1440×900` load prior to scrolling, 3 below-the-fold lazy images (`gokulam-sandstone-courtyard.jpg`, `indiranagar-canopy-loft.jpg`, `bandra-pali-seabreeze-studio.jpg`) reported `naturalWidth === 0`; direct CDN fetch returned `200 OK` (`image/jpeg`) for all 3 and subsequent tablet/mobile renders reported `0` broken images (`14/14` loaded). Minor visual polish items observed in screenshots: native `<input type="date">` icon sits below the custom Lucide calendar icon in the Booking Bar, and hero top-right/sub-bar contrast over greenery is slightly light on mobile.
- **Search (`/search`) & Detail (`/stays/assagao-laterite-house`):** Rendered all 12 curated demo stays, category/price/amenity filters, 5-panel gallery (`Casa Laterite Assagao`, `₹11,200 / night`), and transparent `Demonstration catalogue ... (Offline fallback active.)` notices.
- **Auth & Account Views (`/login`, `/register`, `/wishlist`):** Rendered cleanly without crashes.
- **AI Stay Assistant (`/assistant`) & Comparison Interface:** Initial view rendered `"Personalized Stay Discovery"`, starter prompt chips, and comparison wording cleanly, but initial `/assistant/suggestions` network call failed (`net::ERR_FAILED`); live comparison cards were `NOT TESTED` interactively due to the broken browser-to-API connection.

---

### Test 3 — API Integration

1. **Deployed Vercel JS Bundle Inspection (`/assets/index-D6PCowOB.js`, `480,918` bytes):**
   - Exact compiled code in production:
     ```js
     const Fu="https://stayfinder-ai.onrender.com",H1=((Fu==null?void 0:Fu.trim())||"http://localhost:5000/api/v1").replace(/\/+$/,"");
     ```
   - **Finding (`FAIL`):** `VITE_API_BASE_URL` on Vercel was set to `https://stayfinder-ai.onrender.com` **without `/api/v1`**. Consequently, every browser API call targeted root paths (`/properties?sort=featured`, `/destinations`, `/properties/assagao-laterite-house`, `/assistant/suggestions`) instead of `/api/v1/...`, and all failed with `net::ERR_FAILED`.
   - **Localhost check (`PASS` at runtime):** Zero browser requests targeted `localhost` or `127.0.0.1`. Zero secret patterns (`sb_secret_`, `SUPABASE_SECRET_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, `AIzaSy`) appeared in the bundle.
2. **Direct Render `/api/v1` Read-Only Endpoints (bypassing browser Origin):**
   - `GET /api/v1/properties` → **`200 OK`**, `12` stays returned (`dataSource: "demo-fallback"`, `isDemoData: true`).
   - `GET /api/v1/properties?destination=Jaipur&maxPrice=9000` → **`200 OK`**, `2` stays (`civil-lines-sandstone-haveli`, `c-scheme-terracotta-terrace`).
   - `GET /api/v1/properties/assagao-laterite-house` → **`200 OK`**, `"Casa Laterite Assagao"`, `₹11,200`.
   - `GET /api/v1/destinations` → **`200 OK`**, `6` Indian destinations.
   - Unauthenticated `GET /api/v1/auth/me`, `GET /api/v1/wishlist`, `GET /api/v1/bookings` → **`401 UNAUTHORIZED`** (`Authentication required. Provide a valid Bearer access token.`).
   - Live AI Assistant query (`POST /api/v1/assistant/query` with `"A heritage courtyard haveli in Jaipur under ₹10,000"`) → **`200 OK`**, `matchType: "exact"`, `extractedPreferences: { destination: "Jaipur", maxPriceInr: 10000, category: "Heritage Haveli" }`, `1` matched stay (`civil-lines-sandstone-haveli`), `dataSource: "demo-fallback"`.

---

### Test 4 — Booking Safety

- Navigating unauthenticated to `/booking/review?propertySlug=assagao-laterite-house` and `/booking/confirmation/demo` redirected cleanly to `/login` (`"Sign in to StayFinder AI"`).
- Authenticated `/booking/review`, `/booking/confirmation/:id`, and `/my-bookings/:id` views were **NOT TESTED** because creating accounts, logging in, creating simulated reservations, or modifying DB records is prohibited in this read-only smoke pass (and Render currently lacks `SUPABASE_ANON_KEY` + Vercel CORS).
- Verified zero database writes, zero bookings created, and zero cancellations triggered.

---

### Test 5 — Responsive Checks

| Viewport | Routes Checked | `scrollWidth / clientWidth` | Overflow | Console Errors | Broken Images | Status |
| --- | --- | --- | --- | --- | --- | --- |
| **Desktop (`1440 × 900`)** | `/`, `/search`, `/stays/assagao-laterite-house`, `/login`, `/register`, `/wishlist`, `/assistant`, `/booking/*` | `1425 / 1425` | None | `0` | `3` uncached lazy imgs on initial `/` load (verified `200` on CDN; `0` on `/search` & `/stays/...`) | **PASS** |
| **Tablet (`768 × 1024`)** | `/`, `/search` | `753 / 753` | None | `0` | `0` | **PASS** |
| **Mobile (`390 × 844`)** | `/`, `/search` | `390 / 390` | None | `0` | `0` | **PASS** |

---

## 4. Exact Fixes Required Before Re-Running Live Smoke Tests

1. **On Render (`stayfinder-ai` service):**
   - Set **`CLIENT_ORIGIN`** = `https://stay-finder-ai.vercel.app` *(exact origin, no trailing slash — never `CLIENT_URL`)*.
   - Set **`SUPABASE_ANON_KEY`** = your Supabase `sb_publishable_...` key *(required so `/api/v1/health` reports `database.configured: true`, `mode: "configured-ready"`, and live Supabase Auth/RLS queries work)*.
   - Confirm **`NODE_ENV=production`**, `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, and `GEMINI_API_KEY` remain intact, then redeploy Render.
2. **On Vercel (`stay-finder-ai` project):**
   - Update **`VITE_API_BASE_URL`** = `https://stayfinder-ai.onrender.com/api/v1` *(must include `/api/v1`)* and trigger a fresh Vercel production build & redeploy.
3. **In Supabase Dashboard (Authentication → URL Configuration):**
   - Ensure **Site URL** = `https://stay-finder-ai.vercel.app` and `https://stay-finder-ai.vercel.app/**` is in **Redirect URLs**.
4. **Re-Verify After Updating Hosting Env Vars:**
   - `GET https://stayfinder-ai.onrender.com/api/v1/health` returns `database.configured: true`, `mode: "configured-ready"`, and `Access-Control-Allow-Origin: https://stay-finder-ai.vercel.app` when sent with `Origin: https://stay-finder-ai.vercel.app`.
   - Browser network calls on `https://stay-finder-ai.vercel.app/` reach `https://stayfinder-ai.onrender.com/api/v1/...` with `200 OK` (no `Offline fallback active.` banner).
