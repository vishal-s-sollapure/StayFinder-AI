# Feature Mapping: Reference Concepts to StayFinder AI Modules

This document maps observed product capabilities from our reference study to concrete frontend/backend modules in StayFinder AI, distinguishing what is **implemented in Phase 2** versus **deferred to later phases**.

| Capability | Reference Pattern | StayFinder AI Module(s) | Phase 2 Status |
| --- | --- | --- | --- |
| **Brand Shell & Navigation** | Sticky header with logo & discovery links | `client/src/components/Navbar.tsx`, `BrandMark.tsx`, `MainLayout.tsx` | Implemented |
| **Destination / Date / Guest Search** | Multi-field hero search bar | `client/src/components/SearchBar.tsx` | Implemented |
| **Regional Entry Cards** | Curated destination highlights | `client/src/components/DestinationCard.tsx`, `GET /api/v1/destinations` | Implemented (6 Indian cities) |
| **Property Discovery Cards** | Visual summary cards with price & rating | `client/src/components/PropertyCard.tsx`, `GET /api/v1/properties` | Implemented (12 seeded demo stays) |
| **Filter & Sort Engine** | Category pills, price cap, guest capacity, sort | `client/src/pages/SearchResultsPage.tsx`, `server/src/services/propertyService.ts` | Implemented |
| **Request Validation & Errors** | Structured API errors & query validation | `server/src/middleware/validate.ts`, `errorHandler.ts` | Implemented (Zod + `AppError`) |
| **Demo Data Transparency** | N/A (live marketplace) | `client/src/components/DemoNoticeBanner.tsx`, `isDemoData: true` API metadata | Implemented |
| **AI Trip & Stay Assistant** | Not native in classic reference flow | `HomePage.tsx` (roadmap intro), `server/src/config/env.ts` (`GEMINI_API_KEY` slot) | Intro & config slot only (no fake AI) |
| **Property Detail Page** | Full photo gallery, amenities, host bio | Planned `/stays/:slug` & `GET /api/v1/properties/:slug` | Deferred (Phase 3) |
| **Persistent Database** | Relational + search index | `server/src/config/database.ts` (Supabase config-ready) | Deferred (Phase 3) |
| **User Accounts & Bookings** | OAuth/email auth + reservation checkout | Planned auth middleware & booking service | Deferred (Phase 4+) |
