# System Architecture (Phase 2 Foundation)

## 1. High-Level Overview

StayFinder AI uses a decoupled monorepo architecture with independently deployable frontend (`client/`) and backend (`server/`) applications.

```text
+-----------------------------------+          HTTP/JSON (CORS)          +-----------------------------------+
|      Frontend (Vercel-ready)      |  ------------------------------->  |       Backend (Render-ready)      |
|  React + TypeScript + Vite        |                                    |  Node.js + Express + TypeScript   |
|  Tailwind CSS + React Router      |  <-------------------------------  |  Zod Validation + Error Handler   |
+-----------------------------------+     /api/health, /api/v1/*         +-----------------------------------+
        |                                                                          |
        | Fallback demo data                                                       | Phase 2: Seeded Demo Data
        | when API is offline                                                      | Phase 3+: Supabase PostgreSQL
        v                                                                          | Future: Gemini API (Server-only)
  Local Seed Mirror                                                                v
```

---

## 2. Frontend Architecture (`client/src/`)

- **`layouts/MainLayout.tsx`**: Wraps pages with sticky `Navbar`, scroll/hash restoration, and `Footer`.
- **`pages/`**:
  - `HomePage.tsx`: Hero + `SearchBar`, 6 featured Indian destinations, featured demo accommodations, and AI Stay Assistant roadmap section.
  - `SearchResultsPage.tsx`: URL-synchronized filter state, city chips, stay category filter, INR budget cap, sorting, and empty-state recovery.
  - `NotFoundPage.tsx`: Branded 404 fallback.
- **`services/` & `hooks/`**:
  - `apiClient.ts` wraps `fetch` with `VITE_API_BASE_URL` and a 5-second `AbortController` timeout.
  - `stayService.ts` calls `/destinations` and `/properties`, returning `{ items, source: 'api' | 'fallback' }` so the UI remains functional even if the API server is stopped during static preview.
  - `useDestinations.ts` and `useProperties.ts` encapsulate loading state and clean effect cancellation.

---

## 3. Backend Architecture (`server/src/`)

- **`config/env.ts`**: Validates environment variables at startup using Zod (`PORT`, `NODE_ENV`, `CLIENT_ORIGIN`, optional `SUPABASE_*`, `DATABASE_URL`, `GEMINI_API_KEY`).
- **`config/database.ts`**: Inspects whether Supabase credentials are present and exposes readiness status (`demo-seeded` vs `configured-ready`) via `/api/health`.
- **`app.ts`**: Configures environment-driven CORS (`CLIENT_ORIGIN` supports comma-separated origins), JSON body parsing, `/api/health`, `/api/v1/*`, 404 fallback, and centralized error handling.
- **`middleware/validate.ts`**: Reusable Zod middleware (`validateQuery`, `validateParams`, `validateBody`) that forwards validation failures to `errorHandler`.
- **`middleware/errorHandler.ts`**: Normalizes `AppError`, `ZodError`, CORS rejections, and unexpected errors into a consistent `ApiErrorResponse` JSON shape with appropriate HTTP status codes (`400`, `403`, `404`, `500`).
- **`routes/v1/` → `controllers/` → `services/` → `data/`**: Clean layered separation so replacing `demoData.ts` with Supabase PostgreSQL repositories in Phase 3 requires minimal controller changes.

---

## 4. Security & Deployment Boundaries

- **No Secrets in Client:** `GEMINI_API_KEY` and `SUPABASE_SERVICE_ROLE_KEY` belong strictly in `server/.env`.
- **Independent Deployment:**
  - `client/` builds to static assets (`dist/`) for **Vercel**, configured via `VITE_API_BASE_URL`.
  - `server/` compiles TypeScript (`tsc` → `dist/index.js`) for **Render**, configured via `PORT` and `CLIENT_ORIGIN`.
