# StayFinder AI

**Discover better stays. Plan smarter trips.**

StayFinder AI is an AI-powered accommodation discovery and trip-planning platform tailored for the Indian market. While product workflows are informed by studying established vacation-rental marketplaces such as Airbnb, StayFinder AI is built with its own original identity, visual system, architecture, and demonstration data.

> **Current Stage:** Phase 2 — Project Foundation (Frontend Shell, Express API, Seeded Demo Data, and Architecture Documentation).  
> All listings, destinations, and tariffs currently displayed are **seeded demonstration records**, not live bookable inventory.

---

## Tech Stack

- **Frontend (`client/`):** React 19, TypeScript, Vite, Tailwind CSS, React Router (`lucide-react` icons) — deployable to **Vercel**
- **Backend (`server/`):** Node.js, Express, TypeScript, Zod validation, CORS — deployable to **Render**
- **Database (Planned Phase 3):** Supabase PostgreSQL (configure-ready environment structure)
- **AI Concierge (Planned Future Phase):** Google Gemini API (server-side only; never exposed in frontend code)

---

## Repository Structure

```text
StayFinder-AI/
├── client/                     # React + Vite + TypeScript frontend
│   ├── src/
│   │   ├── assets/             # Original regional architectural SVG artwork
│   │   ├── components/         # Reusable UI components (Navbar, SearchBar, Cards, etc.)
│   │   ├── data/               # Fallback demonstration catalogue
│   │   ├── hooks/              # Data-fetching React hooks
│   │   ├── layouts/            # Shared page layouts (MainLayout)
│   │   ├── pages/              # HomePage, SearchResultsPage, NotFoundPage
│   │   ├── services/           # Typed API client and formatting helpers
│   │   └── types/              # Strict frontend TypeScript interfaces
│   └── .env.example
├── server/                     # Express + TypeScript REST API
│   ├── src/
│   │   ├── config/             # Environment validation and DB readiness helpers
│   │   ├── controllers/        # HTTP request/response handlers
│   │   ├── data/               # Seeded Indian demonstration stays & destinations
│   │   ├── middleware/         # Zod query/body/params validation & error handling
│   │   ├── routes/             # /api/health and /api/v1/* route definitions
│   │   ├── services/           # Business & filtering logic
│   │   └── types/              # API contracts and domain types
│   └── .env.example
├── docs/
│   └── reverse-engineering/    # Reference analysis, flows, mapping, architecture & decisions
├── .gitignore
├── package.json
└── README.md
```

---

## Initial Demonstration Destinations

- **Bengaluru** (Karnataka)
- **Coorg** (Karnataka)
- **Goa** (Goa)
- **Mysuru** (Karnataka)
- **Mumbai** (Maharashtra)
- **Jaipur** (Rajasthan)

---

## Local Development

### 1. Install Dependencies

```bash
npm --prefix client install
npm --prefix server install
```

*(Or from the root directory: `npm run install:all`)*

### 2. Configure Environment Variables

Copy `.env.example` to `.env` in each workspace as needed:

- `server/.env.example` → `server/.env`
- `client/.env.example` → `client/.env`

In Phase 2, `SUPABASE_*` and `GEMINI_API_KEY` may remain empty; the backend automatically runs in `demo-seeded` mode.

### 3. Run Frontend & Backend Independently

Backend API (defaults to `http://localhost:5000`):

```bash
npm --prefix server run dev
```

Frontend Vite dev server (defaults to `http://localhost:5173`):

```bash
npm --prefix client run dev
```

### 4. Verify Endpoints

- `GET http://localhost:5000/api/health`
- `GET http://localhost:5000/api/v1/health`
- `GET http://localhost:5000/api/v1/destinations`
- `GET http://localhost:5000/api/v1/properties`

### 5. Production Builds & Type Checks

```bash
npm --prefix server run typecheck
npm --prefix server run build
npm --prefix client run typecheck
npm --prefix client run build
```

---

## Documentation Index

- [Reference Analysis](docs/reverse-engineering/reference-analysis.md)
- [User Flows](docs/reverse-engineering/user-flows.md)
- [Feature Mapping](docs/reverse-engineering/feature-mapping.md)
- [Architecture](docs/reverse-engineering/architecture.md)
- [Design Decisions](docs/reverse-engineering/design-decisions.md)
