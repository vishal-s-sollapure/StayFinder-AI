# StayFinder AI — Sprint 3 Preparation: Map & Location Architecture Audit

**Date:** December 4, 2026  
**Scope:** Read-only architecture audit and technical design plan for **Sprint 3: Interactive Map-Based Discovery**  
**Status:** Preparation / Proposal Only (no application code, database migrations, or environment settings modified)

---

## 1. Existing Map & Location Infrastructure

An exhaustive repository search across `client/src/`, `server/src/`, `supabase/migrations/`, `client/package.json`, and `server/package.json` confirms that **no interactive mapping, tile rendering, or geocoding infrastructure currently exists** in StayFinder AI:

| Capability | Current Status | Findings |
| :--- | :--- | :--- |
| Map Rendering Library (`leaflet`, `mapbox-gl`, `maplibre-gl`, Google Maps) | **None installed** | `client/package.json` contains only `lucide-react`, `react`, `react-dom`, and `react-router-dom`. |
| Tile / Vector Map Provider | **None configured** | No OSM, CARTO, Mapbox, Stadia, or Google Maps API keys, env vars, or endpoints in `.env.example`, `vite.config.ts`, or `vercel.json`. |
| Geocoding / Reverse Geocoding | **None** | Destination filtering uses string matching (`destination_slug`, `city`, `neighborhood`, `state`). |
| Database Spatial Columns (`latitude`, `longitude`, PostGIS `geography`) | **Absent** | `public.destinations` and `public.properties` in `supabase/migrations/001_initial_schema.sql` contain no coordinate or geometry columns. |
| Map UI Components or Bounds Utilities | **None** | `client/src/utils/` has only `pricing.ts` and `propertyMedia.ts`. Location context on `PropertyDetailPage.tsx` renders descriptive copy (`Neighbourhood & Region Context`) sourced from `destinations`. |

---

## 2. Property Location Data Quality Audit (All 12 Catalogue Properties)

Inspected directly from [server/src/data/demoData.ts](file:///c:/Users/VISHAL/OneDrive/Desktop/StayFinder-AI/server/src/data/demoData.ts), [supabase/migrations/001_initial_schema.sql](file:///c:/Users/VISHAL/OneDrive/Desktop/StayFinder-AI/supabase/migrations/001_initial_schema.sql), and [server/src/types/api.ts](file:///c:/Users/VISHAL/OneDrive/Desktop/StayFinder-AI/server/src/types/api.ts).  
Every property has human-readable locality strings (`neighborhood`, `city`, `state`, `destinationSlug`), but **0 of 12 properties have geographic coordinates (`latitude` / `longitude`)**.

| # | Property Slug | Destination (`destinationSlug`) | City & State | Neighborhood Field | Lat / Lng Status | Coordinate Quality Classification |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | `indiranagar-canopy-loft` | `bengaluru` | Bengaluru, Karnataka | `Indiranagar 12th Main` | Absent (`undefined`) | **Missing** (text locality only; named Bengaluru demo stay) |
| 2 | `sadashivanagar-garden-annex` | `bengaluru` | Bengaluru, Karnataka | `Sadashivanagar` | Absent (`undefined`) | **Missing** (text locality only; mentions Sankey Tank in subtitle) |
| 3 | `pollibetta-arabica-veranda` | `coorg` | Coorg, Karnataka | `Pollibetta Ridge` | Absent (`undefined`) | **Missing** (text locality only) |
| 4 | `madikeri-cedar-ridge` | `coorg` | Coorg, Karnataka | `Madikeri Hills` | Absent (`undefined`) | **Missing** (text locality only) |
| 5 | `assagao-laterite-house` | `goa` | Goa, Goa | `Assagao Village` | Absent (`undefined`) | **Missing** (text locality only; mentions Vagator proximity in copy) |
| 6 | `fontainhas-ochre-suite` | `goa` | Goa, Goa | `Fontainhas, Panaji` | Absent (`undefined`) | **Missing** (text locality only) |
| 7 | `gokulam-sandstone-courtyard` | `mysuru` | Mysuru, Karnataka | `Gokulam 3rd Stage` | Absent (`undefined`) | **Missing** (text locality only) |
| 8 | `nazarbad-chamundi-terrace` | `mysuru` | Mysuru, Karnataka | `Nazarbad` | Absent (`undefined`) | **Missing** (text locality only; mentions Chamundi Hill view in copy) |
| 9 | `bandra-pali-seabreeze-studio` | `mumbai` | Mumbai, Maharashtra | `Pali Hill, Bandra West` | Absent (`undefined`) | **Missing** (text locality only; mentions Carter Road in copy) |
| 10 | `colaba-art-deco-residence` | `mumbai` | Mumbai, Maharashtra | `Colaba` | Absent (`undefined`) | **Missing** (text locality only) |
| 11 | `civil-lines-sandstone-haveli` | `jaipur` | Jaipur, Rajasthan | `Civil Lines` | Absent (`undefined`) | **Missing** (text locality only) |
| 12 | `c-scheme-terracotta-terrace` | `jaipur` | Jaipur, Rajasthan | `C-Scheme` | Absent (`undefined`) | **Missing** (text locality only) |

### Key Data Quality Findings
1. **No coordinates exist in DB or JSON fallback:** `Property` (`client/src/types/stay.ts` and `server/src/types/api.ts`) has no `latitude` or `longitude` fields, and `public.properties` (`001_initial_schema.sql`) has no numeric/float columns for location.
2. **Demo nature of addresses:** All 12 properties carry `isDemoData: true`. None represent verified street addresses of live accommodations; therefore, Sprint 3 coordinates stored for map plotting **must be clearly marked as approximate neighbourhood/demo display coordinates (`isApproximateLocation: true` / neighbourhood-level centroids)** rather than claiming exact rooftop pins.

---

## 3. Existing UI & API Architecture Inspection

### 3.1 Search Results Page ([SearchResultsPage.tsx](file:///c:/Users/VISHAL/OneDrive/Desktop/StayFinder-AI/client/src/pages/SearchResultsPage.tsx))
- **Layout & Breakpoints:**
  - Container: `mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8`.
  - Top bar: Page heading + link to `/assistant` + compact [`SearchBar`](file:///c:/Users/VISHAL/OneDrive/Desktop/StayFinder-AI/client/src/components/SearchBar.tsx).
  - Body grid (`mt-7 grid gap-8 lg:grid-cols-12 lg:items-start`):
    - **Desktop (`lg` >= `1024px`):** Sticky 3-column filter sidebar (`lg:sticky lg:top-24 lg:col-span-3`) + 9-column right results column (`lg:col-span-9`).
    - **Results Grid:** `sm:grid-cols-2 xl:grid-cols-3` (`640px` 2 columns, `1280px` 3 columns).
    - **Mobile / Tablet (`< 1024px`):** Sidebar hidden (`hidden ... lg:block`); filters open via bottom-sheet/centered modal dialog (`mobileFiltersOpen`).
- **State Management (`URLSearchParams`):**
  - All filters read/write cleanly via `useSearchParams()`: `destination`, `checkIn`, `checkOut`, `guests`, `category`, `minPrice`, `maxPrice`, `minRating`, `amenities`, `saved`, `sort`.
  - Fetches through [`useProperties`](file:///c:/Users/VISHAL/OneDrive/Desktop/StayFinder-AI/client/src/hooks/useProperties.ts) -> [`fetchProperties`](file:///c:/Users/VISHAL/OneDrive/Desktop/StayFinder-AI/client/src/services/stayService.ts) -> `GET /api/v1/properties`.
  - Offline/fallback gracefully runs `filterFallbackProperties(params)` in `client/src/data/demoData.ts`.

### 3.2 `PropertyCard` Integration Points ([PropertyCard.tsx](file:///c:/Users/VISHAL/OneDrive/Desktop/StayFinder-AI/client/src/components/PropertyCard.tsx))
- Accepts `{ property, searchContext, nightsCount }`.
- Ideal hooks to add optionally in Sprint 3 without breaking existing callers (`HomePage`, `WishlistPage`, `AssistantPage`):
  - `isHighlighted?: boolean` (visual highlight ring when hovered/selected from map marker).
  - `onHoverChange?: (hovered: boolean) => void` & `cardRef` or `data-property-slug={property.slug}` so clicking a marker can smoothly scroll to the matching card (`scrollIntoView`).

### 3.3 Property Detail Location Section ([PropertyDetailPage.tsx](file:///c:/Users/VISHAL/OneDrive/Desktop/StayFinder-AI/client/src/pages/PropertyDetailPage.tsx))
- Lines `292–320`: Renders **Neighbourhood & Region Context** inside the left 7-column content column (`lg:col-span-7`), alongside sticky [`BookingPriceCalculator`](file:///c:/Users/VISHAL/OneDrive/Desktop/StayFinder-AI/client/src/components/BookingPriceCalculator.tsx) in `lg:col-span-5`.
- Clean slot exists directly beneath the `highlights` chips in that section to render a compact single-property neighbourhood circle/pin map (`aspect-[16/9]` rounded-[16px]) with explicit `"Approximate neighbourhood area (demo listing)"` disclosure.

### 3.4 Dependency Assessment
| Package Option | React 19 Compatibility | API Key / Cost | Bundle Size & Notes | Recommendation |
| :--- | :--- | :--- | :--- | :--- |
| **`leaflet` (`^1.9.4`) + `@types/leaflet` (`^1.9.x`)** | **Full** (mounted via vanilla `useRef` + `useEffect`, avoids `react-leaflet` peer-dependency conflicts with React `^19.0.0`) | Zero API key required with public OSM/CARTO raster tiles; attribution required | ~42 kB gzipped JS + CSS | **Recommended (Primary)** |
| `react-leaflet` (`v4` / `v5`) | `v4` peers target React 18; `v5` RC targets React 19 | Same | Unnecessary abstraction layer for 12–100 markers with custom price `DivIcon` | Avoid unless needed |
| `maplibre-gl` | Full via ref wrapper | Requires vector style URL or hosted tiles (often API-key gated in prod tiers) | ~210 kB+ gzipped, WebGL dependency in headless CI | Overkill for Sprint 3 |
| `mapbox-gl` | Full via ref wrapper | Proprietary token (`pk.*`), usage billing, non-free telemetry | Heavy + vendor key dependency | Not recommended |

---

## 4. Proposed Sprint 3 Architecture

### 4.1 Database & Coordinate Grounding (Additive Migration `006`)
Because no coordinates exist today, Sprint 3 requires **one minimal, additive schema migration (`006_property_coordinates.sql`)**:
- Add nullable columns to `public.properties`:
  - `latitude double precision` (check constraint `between -90 and 90`)
  - `longitude double precision` (check constraint `between -180 and 180`)
  - `location_precision text not null default 'neighborhood_demo'` (`check (location_precision in ('verified', 'neighborhood_demo', 'city_center_demo'))`)
- Also add optional city centroid fallback coordinates (`center_lat`, `center_lng`) on `public.destinations` for empty/regional map centering.
- **Coordinate Integrity Rule:** Populate seeded demo properties ONLY with verified, real-world neighbourhood center coordinates for those named Indian neighbourhoods (e.g., Indiranagar 12th Main, Sadashivanagar, Pollibetta, Madikeri, Assagao, Fontainhas, Gokulam, Nazarbad, Pali Hill, Colaba, Civil Lines Jaipur, C-Scheme) accompanied by `location_precision = 'neighborhood_demo'`, rendered in UI as *"Approximate neighbourhood pin — demonstration listing"*.

### 4.2 Map Library & Component Architecture (`client/src/`)
1. **New Utilities (`client/src/utils/location.ts`):**
   - Bounding-box check (`isWithinBounds(property, bounds)`),
   - Center & fit-bounds calculation across filtered properties,
   - Optional Haversine helper (`haversineDistanceKm`) strictly tagged as straight-line approximation.
2. **Core Wrapper Component (`client/src/components/StayMap.tsx`):**
   - Initializes a `leaflet` `L.Map` cleanly via `useRef` + `useEffect` (React 19 safe, clean `map.remove()` teardown on unmount).
   - **Tile Layer:** CARTO Voyager (`https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png` — warm muted tones harmonizing with `#FAF7F2` / `#E8E0D5` far better than high-contrast OSM standard blue/yellow!) with OpenStreetMap fallback & required `© OpenStreetMap contributors © CARTO` attribution. Note: verify offline/CSP safety and include explicit graceful error overlay if map tiles fail to load (e.g. offline/ad-blocked browser).
   - **Price Pill Markers (`L.divIcon`):**
     - Custom interactive HTML buttons displaying actual `formatInr(property.nightlyPriceInr)` (`₹5,600`),
     - States synced to React state: default (`bg-ivory-soft text-charcoal border-sand`), hovered (`scale-105 border-terracotta`), selected/active (`bg-charcoal text-ivory border-charcoal z-index boosted`).
     - Accessible `aria-label` on each marker button: `"Canopy Courtyard Loft in Bengaluru — ₹5,600 per night (demo)"`.
   - **Popup Preview Card (`L.popup` / React Portal or controlled floating preview):** Clicking or pressing `Enter` on a marker opens a concise grounded preview (photo, title, neighbourhood, category, nightly demo INR rate, link to `/stays/:slug`) and focuses/highlights the corresponding `PropertyCard`.
   - **Keyboard & Accessible Controls:**
     - Native zoom controls (`+` / `-`) + explicit `"Fit all stays"` control button + `"Skip map to stay list"` accessible skip-link above map for keyboard users (`Tab` wouldn't get trapped panning map canvas).
3. **Search Results View Modes (`SearchResultsPage.tsx`):**
   - Toolbar view switcher (`URLSearchParams`: `view=grid | split | map`, or responsive `Grid` / `Map` toggle):
     - **Desktop (`>= lg` / `1024px`, and `xl` >= `1280px`):**
       - **`Grid` view (default or toggleable):** preserves existing 3-column sidebar + 3-column card grid.
       - **`Map Split` view:** Uses compact horizontal filter bar OR collapsible filter drawer so screen splits cleanly ~`55%` left scrollable 2-col card list + `45%` right sticky map (`h-[calc(100vh-11rem)] sticky top-24 rounded-[18px] border border-sand`). Note: keeping `lg:col-span-3` sidebar + cards + map all at `1024px` would squeeze cards too narrow (~280px wide); therefore, **switching filters into the existing drawer/popover trigger when Split-Map view is active on `lg`** keeps cards spacious and legible at both `1024px` and `1440px`!
     - **Tablet (`768px`) & Mobile (`390px`):**
       - Segmented **List / Map** switch (`aria-pressed`) pinned cleanly in the toolbar (plus optional bottom floating pill) — never stacks two competing scroll regions on narrow viewports. In Mobile `Map` view, tapping a marker reveals a single grounded floating summary card pinned cleanly at the bottom of the map (`16px` rounded) linking to `/stays/:slug`.
4. **Viewport Filtering (`Search this area`):**
   - **Opt-in / Explicit Trigger (Recommended over automatic re-query on drag):** When the user pans or zooms the map manually, reveal a floating `"Search stays in this area"` button inside the top-center of the map (`bounds=swLat,swLng,neLat,neLng` or client/API filter) plus optional toggle `"Update as map moves"`. Explicit button avoids accidental jitter, rate-limit bursts, or disorienting screen-reader list updates while panning.

---

## 5. Nearby Attractions Evaluation

| Approach | Feasibility Today | Honest Assessment | Recommendation for Sprint 3+ |
| :--- | :--- | :--- | :--- |
| Live distance calculation (`km` / minutes) from current DB | **Not Possible** | `public.properties` lacks `latitude` / `longitude` columns across all 12 stays. | Blocked until verified neighbourhood coordinates are added via Migration 006. |
| **Option A: Destination-Level Seeded Highlights (Already Grounded)** | **Possible Now** | `public.destinations.highlights` already stores verified regional highlights per city (e.g., *Cubbon Park Mornings*, *Coffee Estate Walks*, *Laterite Courtyards*) without claiming false numeric distances. | Keep in `PropertyDetailPage` with transparent wording (`"Regional highlights"`). |
| **Option B: Curated Seeded Landmarks + Straight-Line Haversine** | **Feasible with Migration 006** | Storing verified public coordinates for 3–4 well-known landmarks per city allows deterministic `haversineDistanceKm(propertyCoord, landmarkCoord)` displayed explicitly as **"~X.X km (straight-line estimate from neighbourhood area)"**. | Good Phase 2 add-on once coordinates exist; never fabricate walk/drive minutes from straight-line distance. |
| **Option C: External Routing / POI API (Overpass / OpenRouteService)** | **Feasible Later (Server-Side)** | Enables real road/walk distance & times, but adds external latency, rate-limit handling, and caching complexity (`server/` cache table). | Defer beyond core Sprint 3 map delivery unless explicitly prioritized. |

**Strict Integrity Rule:** Under no circumstance should distances, drive/walk minutes, or nearby landmarks be estimated by LLM generation or hardcoded without verified coordinates.

---

## 6. Security, Privacy & Performance Considerations

1. **Content Security Policy (CSP) & Tile Origins:**
   - Currently [client/vercel.json](file:///c:/Users/VISHAL/OneDrive/Desktop/StayFinder-AI/client/vercel.json) only sets SPA `rewrites` (no strict CSP header blocking external tile servers, though browser extensions or corporate proxies can block tile hosts). Ensure graceful visual fallback (e.g., neighbourhood indicator card + functional markers/reset controls) if tiles fail `tileerror`.
2. **Coordinate Privacy & Honesty:**
   - Although the 12 listings are seeded demo stays, framing pins cleanly as **approximate neighbourhood locations** (`~500m` neighbourhood circle on detail pages rather than implying exact residential street coordinates) establishes sound production privacy hygiene.
3. **API Input Validation (`server/src/routes/v1/propertyRoutes.ts`):**
   - If server-side viewport filtering (`swLat`, `swLng`, `neLat`, `neLng`) is added alongside existing `propertyQuerySchema`:
     - Validate numeric range bounds strictly via Zod (`-90 <= lat <= 90`, `-180 <= lng <= 180`, `swLat < neLat`),
     - Guard antimeridian/oversized bounding boxes,
     - Keep `is_published = true` & `anon` RLS untouched on `public.properties`.
4. **Zero Key Leakage:**
   - Selecting OpenStreetMap / CARTO raster tiles requires **zero** `VITE_` API keys in client bundles.

---

## 7. Recommended Sprint 3 Implementation Sequence

1. **Migration & Seed Grounding (`006_property_coordinates.sql` + `demoData.ts`):**
   - Add `latitude`, `longitude`, `location_precision` columns to `public.properties` (and optional city centroids on `public.destinations`), keeping `001–005` untouched.
   - Update `server/src/scripts/seedSupabase.ts`, `server/src/services/propertyService.ts`, and `client/src/data/demoData.ts` with verified neighbourhood centroids and `Property` TypeScript interfaces.
2. **API Bounds Support (`propertyRoutes.ts` & `propertyService.ts`):**
   - Add optional Zod-validated bounding-box params (`bounds` or `swLat/swLng/neLat/neLng`) with Supabase `.gte/.lte` filtering and parity in `listDemoPropertiesFallback()`.
3. **Frontend Map Package & Wrapper (`StayMap.tsx` + CSS):**
   - Install `leaflet` + `@types/leaflet` cleanly in `client/`, import `leaflet/dist/leaflet.css`, craft custom editorial ivory/charcoal price markers (`DivIcon`), popup cards, zoom/fit controls, and keyboard accessibility.
4. **Search Split-Screen & Mobile Map Toggle (`SearchResultsPage.tsx`):**
   - Add Grid / Map view toggle synced with `URLSearchParams`, desktop split layout (`>= lg`) converting desktop filter column to drawer trigger while map is open so card columns remain wide, mobile/tablet segmented List/Map switcher, `"Search stays in this area"` button on pan/zoom, and bidirectional card <-> marker focus sync.
5. **Property Detail Neighbourhood Map (`PropertyDetailPage.tsx`):**
   - Embed read-only compact neighbourhood radius map inside `Neighbourhood & Region Context` with explicit demo-pin disclosure.

---

## 8. Testing & Verification Strategy

- **Backend Unit & API Tests:**
  - Validate coordinate bounds rejection (`400` on invalid lat/lng, inverted `swLat > neLat`) via Zod route tests.
  - Verify `GET /api/v1/properties` returns exact `latitude`, `longitude`, and `locationPrecision` and preserves parity between Supabase query and offline fallback filtering inside bounding boxes.
- **Frontend Unit & Build Checks:**
  - Verify `tsc -b --noEmit` (no React 19 type issues with Leaflet refs) and `vite build` clean chunking (consider lazy-loading `StayMap` via `React.lazy` so `/` Homepage bundle size doesn't bloat with Leaflet JS).
- **Browser QA (`1440×900`, `768×1024`, `390×844`):**
  - Test Grid -> Split Map toggle, clicking & keyboard-activating price markers, card scroll-sync highlight, mobile List/Map toggle + floating bottom card, `"Search stays in this area"` filtering, graceful fallback UI when tile requests are mocked offline (`ERR_FAILED`), zero console errors, zero horizontal overflow.

---

## 9. Risks & Limitations

| Risk / Limitation | Impact | Mitigation |
| :--- | :--- | :--- |
| **Overlapping markers in dense cities** (2 properties in close proximity or low zoom across all 6 Indian cities) | Price pills overlap or look stacked at country-wide zoom | Implement smart `fitBounds` padding when destination is selected; add slight visual offset or marker z-index elevation on hover/active state when showing all 12 stays across India. |
| **Tile CDN availability in sandboxed/firewalled networks** | Blank grey map canvas if `basemaps.cartocdn.com` or `tile.openstreetmap.org` is blocked | Detect Leaflet `tileerror` events and surface a warm editorial fallback card (`"Map tiles unavailable in current network; listings remain filterable by city and bounds."`) plus keep DOM markers visible on `#F3EDE3` background. |
| **Bundle size impact on Homepage** | Importing Leaflet synchronously increases initial JS bundle for `/` users who only browse carousels | Code-split `StayMap` with `React.lazy` + `Suspense` so Leaflet (~42 kB gz) loads only on `/search` (when map view opens) or `/stays/:slug`. |
| **Filter sidebar width vs Split Map width at `1024px`** | Showing Sidebar (3 cols) + Cards (5 cols) + Map (4 cols) simultaneously crowds cards | Automatically collapse desktop filter sidebar into a top filter button drawer whenever Split-Map mode is active (`lg:grid-cols-12` splits `7` cols cards + `5` cols map). |
| **Approximate Demo Coordinates Misinterpretation** | Users assuming demo pins represent exact street addresses | Label pins cleanly in `PropertyDetailPage`, `StayMap`, and popups as `"Approximate neighbourhood location (demo listing)"`, using neighbourhood centroids & radius circles on detail pages. |
