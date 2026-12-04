# Phase 7 — Deployment Readiness Verification Report (Read-Only Audit)

**Project:** StayFinder AI  
**Targets:** Vercel (`client/`) · Render (`server/`) · Supabase PostgreSQL (`001`–`005`)  
**Audit Date:** 2026-12-04  

---

## 1. Overall Status

**`READY WITH WARNINGS`**

The codebase, production builds, database hardening (`001`–`005`), Git hygiene, secret isolation, and real-browser responsive QA are all verified and clean. Deployment can proceed once required environment variables (`VITE_API_BASE_URL` on Vercel; `CLIENT_ORIGIN`, `NODE_ENV=production`, Supabase, and Gemini keys on Render) are configured in each hosting dashboard—because Vercel/Render dashboards are external and inaccessible from this local read-only audit, those hosting-side entries cannot be verified automatically.

---

## 2. Frontend — Vercel Checklist (`client/`)

| Check | Status | Evidence |
| --- | --- | --- |
| Vite production build config | **PASS** | [client/package.json](file:///c:/Users/VISHAL/OneDrive/Desktop/StayFinder-AI/client/package.json) defines `"build": "tsc -b && vite build"`, `"typecheck": "tsc -b --noEmit"`, Node `>=20.0.0`. [client/vite.config.ts](file:///c:/Users/VISHAL/OneDrive/Desktop/StayFinder-AI/client/vite.config.ts) uses `@vitejs/plugin-react` cleanly. |
| SPA rewrite routing | **PASS** | [client/vercel.json](file:///c:/Users/VISHAL/OneDrive/Desktop/StayFinder-AI/client/vercel.json) rewrites `/((?!api(?:/|$)|assets(?:/|$)).*)` to `/index.html`, supporting direct loads/refreshes on `/search`, `/stays/:slug`, `/assistant`, `/wishlist`, `/login`, `/register`, `/profile`, `/booking/review`, `/booking/confirmation/:id`, `/my-bookings`, and `/my-bookings/:id` without intercepting `/api` or `/assets`. |
| API base URL configuration | **WARNING** | [apiClient.ts](file:///c:/Users/VISHAL/OneDrive/Desktop/StayFinder-AI/client/src/services/apiClient.ts) reads `import.meta.env.VITE_API_BASE_URL` with fallback `'http://localhost:5000/api/v1'`. Because local `client/.env` is absent, local `dist/assets/index-DB1hrMNc.js` contains `localhost:5000`. Vercel **must** define `VITE_API_BASE_URL` at build time pointing to the Render HTTPS `/api/v1` URL. |
| `VITE_` secret exposure risk | **PASS** | `VITE_API_BASE_URL` is the only `VITE_` / `import.meta.env` reference in `client/src/`. No `VITE_SUPABASE_*` or `VITE_GEMINI_*` variables exist. |
| Browser bundle secret audit | **PASS** | Scanning `client/dist/assets/*.js` matched zero occurrences of `sb_secret_`, `SUPABASE_SECRET_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, or `AIzaSy`. |
| Direct Supabase access check | **PASS** | Frontend never connects directly to Supabase or PostgreSQL; all auth, profile, wishlist, catalogue, AI assistant, and booking calls go through Express REST endpoints. |

---

## 3. Backend — Render Checklist (`server/`)

| Check | Status | Evidence |
| --- | --- | --- |
| Production build & start scripts | **PASS** | [server/package.json](file:///c:/Users/VISHAL/OneDrive/Desktop/StayFinder-AI/server/package.json) defines `"build": "tsc"`, `"start": "node dist/index.js"`, `"typecheck": "tsc --noEmit"`, Node `>=20.0.0`. |
| Hosting `PORT` binding | **PASS** | [env.ts](file:///c:/Users/VISHAL/OneDrive/Desktop/StayFinder-AI/server/src/config/env.ts) parses `PORT` via Zod (`default(5000)`) and [index.ts](file:///c:/Users/VISHAL/OneDrive/Desktop/StayFinder-AI/server/src/index.ts) binds `app.listen(env.port)`. |
| Explicit CORS allowlist (no wildcard) | **PASS / WARNING** | [app.ts](file:///c:/Users/VISHAL/OneDrive/Desktop/StayFinder-AI/server/src/app.ts) checks `env.clientOrigins.includes(origin)` with `credentials: true` (wildcard `*` is never used). Note: backend expects **`CLIENT_ORIGIN`** (comma-separated, exact scheme + host, no trailing slash), **not** `CLIENT_URL`. |
| Health endpoints & error handler | **PASS** | `/api/health` and `/api/v1/health` ([healthController.ts](file:///c:/Users/VISHAL/OneDrive/Desktop/StayFinder-AI/server/src/controllers/healthController.ts)) report status without secret values. [errorHandler.ts](file:///c:/Users/VISHAL/OneDrive/Desktop/StayFinder-AI/server/src/middleware/errorHandler.ts) suppresses stack objects in `production` (`err.message` only). |
| Dev-only fallback gating | **PASS** | [authController.ts](file:///c:/Users/VISHAL/OneDrive/Desktop/StayFinder-AI/server/src/controllers/authController.ts#L127) restricts the SMTP rate-limit `adminClient.createUser` dev fallback strictly to `!env.isProduction`; setting `NODE_ENV=production` on Render disables it automatically. |
| Request size limits | **PASS** | `express.json({ limit: '1mb' })` configured in [app.ts](file:///c:/Users/VISHAL/OneDrive/Desktop/StayFinder-AI/server/src/app.ts). |
| Render blueprint (`render.yaml`) | **NOTE** | No `render.yaml` in repo root; configure Root Directory (`server`), Build (`npm install && npm run build`), and Start (`npm run start`) in Render Dashboard. |

---

## 4. Environment Variable Matrix

*(Values are never printed. Local presence does not imply hosting configuration.)*

| Variable Name | Scope | Local Presence & Format | Hosting Dashboard Status | Notes |
| --- | --- | --- | --- | --- |
| `VITE_API_BASE_URL` | Vercel (`client`) | Present in `client/.env.example` (`http://localhost:5000/api/v1`); `client/.env` absent | **NOT ACCESSIBLE** | Set to `https://<render-service>.onrender.com/api/v1` (no trailing slash) on Vercel. |
| `GEMINI_API_KEY` | Render (`server`) | Present in `server/.env` | **NOT ACCESSIBLE** | Server-side only; verified working against Gemini API. |
| `SUPABASE_URL` | Render (`server`) | Present in `server/.env` (`https://*.supabase.co` valid) | **NOT ACCESSIBLE** | Required on Render. |
| `SUPABASE_ANON_KEY` | Render (`server`) | Present in `server/.env` (`sb_publishable` format) | **NOT ACCESSIBLE** | Used for public catalog queries and user-scoped auth/RLS clients. |
| `SUPABASE_SECRET_KEY` | Render (`server`) | Present in `server/.env` (`sb_secret` format) | **NOT ACCESSIBLE** | Server-side admin client; never expose in frontend. |
| `CLIENT_ORIGIN` *(note: code uses `CLIENT_ORIGIN`, not `CLIENT_URL`)* | Render (`server`) | Present in `server/.env` (`http://localhost:5173`) | **NOT ACCESSIBLE** | **Critical:** Name must be `CLIENT_ORIGIN` on Render, set to exact Vercel URL (`https://<app>.vercel.app`, no trailing slash). |
| `PORT` | Render (`server`) | Present in `server/.env` (`5000`) | **NOT ACCESSIBLE** | Automatically injected by Render runtime; `env.ts` coerces to `1..65535`. |
| `NODE_ENV` | Render (`server`) | `development` locally | **NOT ACCESSIBLE** | Set `NODE_ENV=production` on Render to disable dev auth shortcut & verbose error objects. |

---

## 5. Secret Exposure & Git Tracking Audit

- **[.gitignore](file:///c:/Users/VISHAL/OneDrive/Desktop/StayFinder-AI/.gitignore):** Excludes `.env`, `.env.*`, `client/dist/`, `server/dist/`, and `node_modules/`, while explicitly allowing `!.env.example` and `!**/.env.example`.
- **Git-tracked `.env` files (`git ls-files`):** Only [client/.env.example](file:///c:/Users/VISHAL/OneDrive/Desktop/StayFinder-AI/client/.env.example) and [server/.env.example](file:///c:/Users/VISHAL/OneDrive/Desktop/StayFinder-AI/server/.env.example) are tracked. `server/.env` is untracked/ignored.
- **Credential pattern scan (`git grep`):** Returned `GIT_ZERO_REAL_SECRETS` (zero real `sb_secret_`, `sb_publishable_`, `AIzaSy`, `eyJhbGciOi`, or `postgres://user:pass@` strings in any tracked file).

---

## 6. Supabase Security & Migration `005` Status

Live schema & trigger behavior already verified prior to this read-only audit ([phase-6-verification-report.md](file:///c:/Users/VISHAL/OneDrive/Desktop/StayFinder-AI/docs/reverse-engineering/phase-6-verification-report.md)):
- Migrations `001` through `005` are active in live Supabase (`12/12` post-`005` checks and `20/20` full-`004` checks passed).
- `rls_enabled = true` on all 7 tables; `anon` has zero table grants on `profiles`, `wishlists`, and `bookings` (`42501`); `authenticated` `DELETE` on `bookings` is revoked (`42501`).
- Booking creation derives user ID strictly from verified JWT (`requireAuth` + `createSupabaseUserClient`) and computes INR pricing server-side, reinforced at PostgreSQL level by `005`'s `enforce_booking_insert_invariants()`, `enforce_booking_update_invariants()`, and `uq_bookings_user_idempotency` (`23505`).
- Baseline data preserved cleanly (`destinations: 6`, `properties: 12`, `profiles: 1`, `wishlists: 3`, `bookings: 0`).

---

## 7. Build, Typecheck & Test Results

- `npm.cmd --prefix server run typecheck` (`tsc --noEmit`): **passed (`exit 0`)**.
- `npm.cmd --prefix server run build` (`tsc`): **passed (`exit 0`)**.
- `npm.cmd --prefix client run typecheck` (`tsc -b --noEmit`): **passed (`exit 0`)**.
- `npm.cmd --prefix client run build` (`tsc -b && vite build`): **passed (`exit 0`, built `dist/assets/index-DB1hrMNc.js` & `dist/assets/index-BcGQ6mAJ.css`)**.
- **Latest Live Verification Suites (from Phase 6 / 6.8):** `20/20` full-`004` checks passed and `12/12` post-`005` hardening checks passed (`PORT=5007`). Not re-executed during this read-only audit per safety rules.

---

## 8. Browser QA Evidence & Limitations

- **Verified Evidence (Headless Google Chrome via CDP):** Tested complete booking journey, search filters, 5-panel detail gallery, mobile filter drawer, wishlist, profile, and AI Stay Assistant across Desktop (`1440×900`), Tablet (`768×1024`), and Mobile (`390×844`) with **0px horizontal overflow**, **0 console errors**, **0 uncaught exceptions**, and **0 failed network requests**. Screenshots saved in the conversation artifact directory (`redesign_home_1440.png`, `redesign_search_1440.png`, `redesign_detail_1440.png`, `redesign_home_390.png`, `redesign_search_mobile_390.png`, `qa_*`).
- **Limitations:**
  1. Chrome QA ran against local Vite/Express servers (`http://localhost:5173` → `http://localhost:5000`), not live Vercel/Render URLs (not deployed yet).
  2. Visual assets rely on deterministic `StayArtwork` SVGs rather than external photo URLs (`demoData` / Supabase store `artwork_variant` only).

---

## 9. Blockers & Required Pre-Deploy Actions

**No code blockers in the repository.** Before deploying:
1. **On Render (`server`):**
   - Set Root Directory = `server`, Build = `npm install && npm run build`, Start = `npm run start`.
   - Set `NODE_ENV=production`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SECRET_KEY`, `GEMINI_API_KEY`, and **`CLIENT_ORIGIN`** (`https://<your-vercel-domain>.vercel.app` — exact origin, no trailing slash).
2. **On Vercel (`client`):**
   - Set Root Directory = `client`, Framework = `Vite`, Build = `npm run build`, Output = `dist`.
   - Set **`VITE_API_BASE_URL`** (`https://<your-render-service>.onrender.com/api/v1`) **before** triggering Vercel build so `localhost:5000` is not bundled into production JS.
3. **In Supabase Auth Settings:**
   - Add your production Vercel URL to **Authentication → URL Configuration** (`Site URL` and `Redirect URLs`) so email confirmations/auth redirects work in production.

---

## 10. Final Deployment Recommendation

**READY WITH WARNINGS** — Repository code, builds, security policies, and database schema (`001`–`005`) are ready for deployment once you configure the external Vercel (`VITE_API_BASE_URL`), Render (`CLIENT_ORIGIN`, `NODE_ENV=production`, Supabase/Gemini keys), and Supabase Auth redirect settings listed in Section 9. After deploying, verify `GET https://<render>/api/v1/health` and run a smoke check on your live Vercel URL.
