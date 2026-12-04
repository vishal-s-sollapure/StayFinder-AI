# StayFinder AI

**Discover better stays. Plan smarter trips.**

StayFinder AI is a GenAI-powered accommodation discovery platform for Indian travellers, developed by reverse engineering core hospitality discovery and booking workflows inspired by Airbnb—recreated with an original editorial identity, Warm Limestone & Olive architectural UI, transparent INR pricing, and grounded AI recommendations.

> **Demonstration & Simulation Notice:** All listings, regional tariffs, and reservation workflows are **curated demonstration records and simulated bookings**—no live hotel inventory is held and no real payments are collected.

- **Live Demo (Vercel):** https://stay-finder-ai.vercel.app/
- **Backend API (Render):** https://stayfinder-ai.onrender.com/
- **API Health Check:** https://stayfinder-ai.onrender.com/api/v1/health

---

## Key Features

- **AI-Powered Natural-Language Stay Discovery:** Google Gemini extracts structured travel preferences (destination, dates, guest count, INR budget, property style, amenities) and ranks verified catalogue matches via `POST /api/v1/assistant/query`.
- **Intelligent Grounded Recommendations:** Strictly returns properties verified against the catalogue—explicitly distinguishing exact matches from close alternatives without inventing stays or claiming live room availability.
- **Search, Filters & Destination Exploration:** Multi-filter discovery across six Indian regions (Bengaluru, Coorg, Goa, Mysuru, Mumbai, Jaipur) by destination, check-in/out dates, guest capacity, category, INR price bounds, rating, amenities, and sort order.
- **Side-by-Side Property Comparison & Wishlists:** Compare shortlisted stays directly and persist saved stays per signed-in account (with guest fallback cleanly supported).
- **Transparent INR Price Estimation:** Calculates nightly rates, preparation fees, service fees, and illustrative GST breakdowns upfront in Indian Rupees on property detail and booking review views.
- **Simulated Booking & Reservation Management:** Protected end-to-end reservation review, idempotent simulated booking creation, booking history (`/my-bookings`), and reservation cancellation enforced by Supabase Row-Level Security (RLS) and PostgreSQL triggers.
- **Quiet-Luxury Editorial UI:** Built in a Warm Limestone (`#F6F4EF`), Pure White (`#FFFFFF`), Muted Sage (`#4A5D4E`), and Deep Olive (`#2E3A2F`) visual system pairing `Cormorant Garamond` and `Plus Jakarta Sans`.

---

## Tech Stack

- **Frontend (`client/`):** React 19, TypeScript, Vite, Tailwind CSS, React Router, Lucide React (hosted on **Vercel**)
- **Backend (`server/`):** Node.js, Express, TypeScript, Zod validation, explicit CORS allowlist (hosted on **Render**)
- **Database & Auth (`supabase/`):** Supabase PostgreSQL, Row-Level Security (RLS), Supabase Auth JWT verification (`001`–`005` active; `006` location metadata draft)
- **Generative AI:** Google Gemini API (`server/` integration only; API keys never exposed in browser code)

---

## Repository Structure

```text
StayFinder-AI/
├── client/                     # React + Vite + TypeScript frontend
│   ├── public/images/          # Editorial hospitality photography assets
│   ├── src/
│   │   ├── assets/             # Original regional architectural SVG artwork
│   │   ├── components/         # HeroSection, PropertyGrid, PropertyCard, SearchBar, Navbar, Footer
│   │   ├── data/               # Offline fallback demonstration catalogue
│   │   ├── hooks/              # Auth, properties, destinations, and wishlist hooks
│   │   ├── layouts/            # Shared MainLayout wrapper
│   │   ├── pages/              # Home, SearchResults, PropertyDetail, Assistant, Wishlist, Auth, Bookings
│   │   ├── services/           # Typed REST API client and INR formatting utilities
│   │   └── types/              # Strict frontend TypeScript domain contracts
│   ├── vercel.json             # Vercel SPA fallback rewrite rules
│   └── .env.example
├── server/                     # Express + TypeScript REST API
│   ├── src/
│   │   ├── config/             # Zod env validation and Supabase/Gemini clients
│   │   ├── controllers/        # Auth, Catalogue, Assistant, Wishlist, Booking, Health handlers
│   │   ├── data/               # Seeded Indian demonstration stays & destinations
│   │   ├── middleware/         # Auth JWT verification, Zod validators, error handler
│   │   ├── routes/             # /api/health and /api/v1/* endpoints
│   │   ├── services/           # Filtering, Gemini preference parsing, INR calculation, bookings
│   │   └── types/              # Shared API & domain interfaces
│   ├── tests/                  # AI Stay Assistant integration & grounding tests
│   └── .env.example
├── supabase/
│   └── migrations/             # SQL schema, RLS policies, and booking hardening (001–006)
├── docs/
│   └── reverse-engineering/    # Architecture, user flows, QA & deployment reports
├── .gitignore
├── package.json
└── README.md
```

---

## Curated Indian Regions

- **Bengaluru** (Karnataka) — Canopy lofts & garden residences
- **Coorg** (Karnataka) — Highland coffee-estate cottages & cedar cabins
- **Goa** (Goa) — Laterite courtyard villas & Latin Quarter suites
- **Mysuru** (Karnataka) — Heritage sandstone courtyards & hilltop terraces
- **Mumbai** (Maharashtra) — Sea-breeze studios & Art Deco residences
- **Jaipur** (Rajasthan) — Restored pink-sandstone havelis & rooftop terraces

---

## Local Development

### 1. Install Dependencies

```bash
npm --prefix client install
npm --prefix server install
```

*(Or from the repository root: `npm run install:all`)*

### 2. Configure Environment Variables

Copy the example templates into `.env` files (never commit real secrets):

- `server/.env.example` → `server/.env` (`PORT`, `NODE_ENV`, `CLIENT_ORIGIN`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SECRET_KEY`, `GEMINI_API_KEY`)
- `client/.env.example` → `client/.env` (`VITE_API_BASE_URL=http://localhost:5000/api/v1`)

If Supabase or Gemini credentials are omitted locally, the server degrades cleanly to `demo-seeded` fallback mode for catalogue exploration.

### 3. Run Frontend & Backend Independently

Backend API (defaults to `http://localhost:5000`):

```bash
npm --prefix server run dev
```

Frontend Vite dev server (defaults to `http://localhost:5173`):

```bash
npm --prefix client run dev
```

### 4. Verify Endpoints & Tests

- `GET http://localhost:5000/api/health`
- `GET http://localhost:5000/api/v1/health`
- `GET http://localhost:5000/api/v1/destinations`
- `GET http://localhost:5000/api/v1/properties`

Run backend assistant grounding tests:

```bash
npx --prefix server tsx --test server/tests/assistant.test.ts
```

### 5. Production Builds & Type Checks

```bash
npm --prefix server run typecheck
npm --prefix server run build
npm --prefix client run typecheck
npm --prefix client run build
```

---

## Documentation & Audit Index

- [Reference Analysis](docs/reverse-engineering/reference-analysis.md)
- [User Flows](docs/reverse-engineering/user-flows.md)
- [Feature Mapping](docs/reverse-engineering/feature-mapping.md)
- [Architecture](docs/reverse-engineering/architecture.md)
- [Design Decisions](docs/reverse-engineering/design-decisions.md)
- [Phase 6 Live DB Verification Report](docs/reverse-engineering/phase-6-verification-report.md)
- [Deployment Readiness Report](docs/reverse-engineering/deployment-readiness-report.md)
- [Production Deployment Report](docs/reverse-engineering/production-deployment-report.md)
- [Production Smoke Test Report](docs/reverse-engineering/production-smoke-test-report.md)
