# User Flows (Phase 2 & Planned Roadmap)

## 1. Implemented Phase 2 User Flows

### Flow A: Landing & Destination Exploration (`/`)
1. User arrives at `/` and sees StayFinder AI branding, tagline (*Discover better stays. Plan smarter trips.*), and the hero search bar.
2. User can either:
   - Enter a destination (e.g., *Coorg*, *Jaipur*), select optional check-in/check-out dates and guest count, and click **Search Stays**, or
   - Click a quick-explore city chip or a **Featured Indian Destination** card (`Bengaluru`, `Coorg`, `Goa`, `Mysuru`, `Mumbai`, `Jaipur`).
3. Both actions route to `/search` with clean URL query parameters (e.g., `/search?destination=Coorg&guests=2`).
4. Below destinations, users inspect **Featured Demonstration Stays** accompanied by a clear demonstration notice banner.

### Flow B: Search & Multi-Criteria Filtering (`/search`)
1. `SearchResultsPage` parses `destination`, `checkIn`, `checkOut`, `guests`, `category`, `maxPrice`, and `sort` from `URLSearchParams`.
2. Client validates date ordering inside `SearchBar` (preventing `checkOut < checkIn`).
3. Client requests `GET /api/v1/properties` with active filters (and falls back cleanly to local demo records if the API server is offline).
4. User refines results using:
   - City quick-filter chips (`All`, `Bengaluru`, `Coorg`, `Goa`, `Mysuru`, `Mumbai`, `Jaipur`)
   - Stay style selector (`Heritage Haveli`, `Estate Cottage`, `Coastal Villa`, `Boutique Loft`, `Garden Retreat`, `Sea-View Studio`)
   - Nightly INR budget cap (`₹6,000`, `₹8,500`, `₹12,000`)
   - Sort selector (`Featured`, `Price: Low to High`, `Price: High to Low`, `Highest Rated`)
5. If zero properties match, an empty state offers a one-click **Reset all filters** action.

### Flow C: Invalid Route Handling (`*`)
1. Visiting an undefined route renders `NotFoundPage` with StayFinder AI styling and working links back to `/` and `/search`.

---

## 2. Comparison with Reference Flows

- **Reference:** Clicking a card opens a full listing detail modal/page with live calendar availability, fee breakdown, and instant checkout CTA.
- **StayFinder AI (Phase 2):** Intentionally stops at **discovery and filtering** (`Home` → `Search Results`) without simulated checkout or fake availability calendars. Listing detail pages, authenticated wishlists, and booking requests belong to later phases once PostgreSQL persistence is active.

---

## 3. Planned Future Flows (Out of Scope for Phase 2)

- **Phase 3 (Database & Property Details):** Dedicated `/stays/:slug` detail view backed by Supabase PostgreSQL.
- **Phase 4 (Auth & Bookings):** Supabase Auth sign-in, reservation requests, and host listing management.
- **Phase 5 (Gemini AI Concierge):** Server-side natural-language trip & stay assistant (`POST /api/v1/assistant/plan`).
