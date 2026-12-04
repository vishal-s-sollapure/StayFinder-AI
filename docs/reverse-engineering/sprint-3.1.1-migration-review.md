# StayFinder AI — Sprint 3.1.1: Migration 006 Corrections & Final SQL Review

**Date:** December 4, 2026  
**Reviewed Files:**
- [006_property_location_metadata.sql](file:///c:/Users/VISHAL/OneDrive/Desktop/StayFinder-AI/supabase/migrations/006_property_location_metadata.sql)
- [sprint-3-location-data-plan.md](file:///c:/Users/VISHAL/OneDrive/Desktop/StayFinder-AI/docs/reverse-engineering/sprint-3-location-data-plan.md)
- Reference Baseline: Migrations `001`–`005`, [seedSupabase.ts](file:///c:/Users/VISHAL/OneDrive/Desktop/StayFinder-AI/server/src/scripts/seedSupabase.ts), [server/src/data/demoData.ts](file:///c:/Users/VISHAL/OneDrive/Desktop/StayFinder-AI/server/src/data/demoData.ts), [client/src/data/demoData.ts](file:///c:/Users/VISHAL/OneDrive/Desktop/StayFinder-AI/client/src/data/demoData.ts)

**Execution Status:** **Design & Static Review Only** (Zero SQL executed; migrations `001–005` untouched)

---

## 1. Summary of Corrections Applied

| ID | Area | Issue in Prior Draft | Correction Applied |
| :--- | :--- | :--- | :--- |
| **A** | Database-managed `location_updated_at` | Trusted caller-supplied `location_updated_at` when provided on `INSERT` and did not explicitly restore `OLD.location_updated_at` on unrelated `UPDATE`s | Replaced `sync_property_location_updated_at()` so PostgreSQL unconditionally forces `location_updated_at` to `NULL` (when `latitude IS NULL`) or `now()` (when `latitude IS NOT NULL`) on `INSERT` and location-mutating `UPDATE`s, and restores `OLD.location_updated_at` on unrelated `UPDATE`s. |
| **B** | Coordinate source consistency | Only enforced `char_length(trim(coordinate_source))` when non-null (`chk_properties_coordinate_source_length`), allowing coordinates with `NULL` `coordinate_source`, unlocated rows with stale `coordinate_source`, or whitespace-only tabs/newlines | Replaced redundant length constraint with `chk_properties_coordinate_source_when_located` enforcing exact bidirectional pairing: `(latitude IS NULL AND coordinate_source IS NULL)` or `(latitude IS NOT NULL AND coordinate_source IS NOT NULL AND char_length(regexp_replace(coordinate_source, '^[[:space:]]+|[[:space:]]+$', '', 'g')) BETWEEN 1 AND 160)`. |
| **C** | OSM provenance terminology | Referred to OSM `place=*` nodes as "centroids" and equated 4-decimal rounding with "~11 m accuracy" | Reclassified all 10 OSM hits strictly as **OSM locality representative points** (`place=suburb`, `neighbourhood`, `village`, `town` nodes) and noted Indiranagar `12th Main` as an optional **OSM named-road reference point** (`way/1151934210`), removing all "calculated polygon centroid" and positional accuracy claims. Kept both Jaipur listings (`civil-lines-sandstone-haveli`, `c-scheme-terracotta-terrace`) `NULL`. |
| **D** | Non-destructive seed strategy | Mentioned a `--force-locations` flag and broad read-then-write phrasing | Removed `--force-locations` completely. Separated standard metadata `upsert(..., { onConflict: 'slug' })` (omitting location columns) from row-predicated `.is('latitude', null).is('longitude', null)` backfill updates, and documented multi-call PostgREST transaction boundaries honestly. |
| **E** | Rollback & API validation | Rollback needed alignment with consolidated constraint set; API plan reaffirmed | Updated rollback DDL to drop `chk_properties_coordinate_source_when_located` and removed `chk_properties_coordinate_source_length` reference; retained complete bounding-box Zod bounds (`400` on invalid/partial bounds), `NULL` inclusion on normal searches, and minimized public fields (`latitude`, `longitude`, `locationPrecision`). |

---

## 2. Final Constraint Inventory (`public.properties` via Migration 006)

All 6 constraints are guarded idempotently inside `DO $$ ... IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = ... AND conrelid = 'public.properties'::regclass) ... END $$;`:

| # | Constraint Name | Enforced Rule | Redundancy Check |
| :--- | :--- | :--- | :--- |
| 1 | `chk_properties_coordinates_paired` | `(latitude IS NULL AND longitude IS NULL) OR (latitude IS NOT NULL AND longitude IS NOT NULL)` | Non-redundant; guarantees symmetric `NULL` / non-`NULL` coordinates. |
| 2 | `chk_properties_latitude_range` | `latitude IS NULL OR (latitude >= -90 AND latitude <= 90)` | Non-redundant; validates WGS84 latitude range. |
| 3 | `chk_properties_longitude_range` | `longitude IS NULL OR (longitude >= -180 AND longitude <= 180)` | Non-redundant; validates WGS84 longitude range. |
| 4 | `chk_properties_location_precision` | `location_precision IS NULL OR location_precision IN ('verified', 'neighborhood_demo', 'city_center_demo')` | Non-redundant; restricts allowed classification vocabulary. |
| 5 | `chk_properties_precision_when_located` | `(latitude IS NULL AND location_precision IS NULL) OR (latitude IS NOT NULL AND location_precision IS NOT NULL)` | Non-redundant; pairs `location_precision` strictly to coordinate presence (and `longitude` via #1). |
| 6 | `chk_properties_coordinate_source_when_located` | `(latitude IS NULL AND coordinate_source IS NULL) OR (latitude IS NOT NULL AND coordinate_source IS NOT NULL AND char_length(regexp_replace(coordinate_source, '^[[:space:]]+|[[:space:]]+$', '', 'g')) BETWEEN 1 AND 160)` | Non-redundant; consolidates `coordinate_source` pairing and POSIX-whitespace-trimmed non-empty length bounds (rejecting tabs/newlines as empty; prior standalone `chk_properties_coordinate_source_length` removed to avoid duplication). |

---

## 3. Timestamp Trigger Behavior & `001` Coexistence Review

- **Function:** `public.sync_property_location_updated_at()` (`BEFORE INSERT OR UPDATE ON public.properties FOR EACH ROW`, triggered via `trg_properties_location_updated_at`).
- **INSERT paths:**
  - Row inserted without coordinates (`NEW.latitude IS NULL`, e.g., Jaipur rows or metadata-only seeds): `NEW.location_updated_at` is forced to `NULL`, overriding any caller-passed timestamp.
  - Row inserted with coordinates (`NEW.latitude IS NOT NULL`): `NEW.location_updated_at` is forced to `now()`, overriding any spoofed past/future timestamp.
- **UPDATE paths:**
  - Location fields mutated (`latitude`, `longitude`, `location_precision`, or `coordinate_source` changed via `IS DISTINCT FROM`):
    - If coordinates were cleared (`NEW.latitude IS NULL`): sets `NEW.location_updated_at = NULL`.
    - If coordinates remain set (`NEW.latitude IS NOT NULL`): refreshes `NEW.location_updated_at = now()`.
  - Unrelated fields mutated (e.g., `nightly_price_inr`, `title`, `rating`, `featured`, `is_published` with all 4 location fields unchanged): restores `NEW.location_updated_at = OLD.location_updated_at`, blocking direct caller spoofing of `location_updated_at`.
- **Compatibility with `trg_properties_updated_at` ([001_initial_schema.sql](file:///c:/Users/VISHAL/OneDrive/Desktop/StayFinder-AI/supabase/migrations/001_initial_schema.sql)):**
  - Both triggers are `BEFORE UPDATE FOR EACH ROW`. Alphabetically (`trg_properties_location_updated_at` before `trg_properties_updated_at`), `sync_property_location_updated_at()` touches only `NEW.location_updated_at` while `set_updated_at()` touches only `NEW.updated_at`. They write disjoint columns and are order-independent.

---

## 4. OSM Provenance Terminology Corrections

- Reviewed all 12 records in [sprint-3-location-data-plan.md](file:///c:/Users/VISHAL/OneDrive/Desktop/StayFinder-AI/docs/reverse-engineering/sprint-3-location-data-plan.md):
  - **10 located properties** (`bengaluru` x2, `coorg` x2, `goa` x2, `mysuru` x2, `mumbai` x2) are sourced from **OSM Nominatim `place` nodes** (`suburb`, `neighbourhood`, `village`, `town`) queried directly in this audit (`node/448991617`, `node/461539035`, `node/2409970526`, `node/390887113`, `node/4269461179`, `node/1687185066`, `node/1001763003`, `node/1478012141`, `node/593088354`, `node/1640184983`, plus `way/1151934210` noted as an optional named-road point for Indiranagar 12th Main).
  - Terminology throughout the SQL comments and plan has been corrected from "centroid" to **OSM locality representative point** (and **OSM named-road reference point** for `way/1151934210`).
  - Explicitly clarified that rounding to 4 decimal places is solely a coordinate formatting convention and guarantees zero street-level positional precision.
  - Preserved strict `NULL` recommendation for `civil-lines-sandstone-haveli` (transit-only Nominatim hit) and `c-scheme-terracotta-terrace` (commercial/school POIs only, no `place=suburb` boundary node).

---

## 5. Seed Safety Design & Concurrency Limitations

- **Current Risk Prevented:** `seedSupabase.ts` currently executes a full-column `upsert(..., { onConflict: 'slug' })`. Keeping location columns **out of `propertyRows`** guarantees re-seeding title, subtitle, tariff, or amenities can never clobber live coordinates.
- **Conditional Backfill Guard:** Proposed location backfill updates target individual slugs with `.is('latitude', null).is('longitude', null)`, evaluated atomically per row by PostgreSQL:
  - Rows with `location_precision = 'verified'` or any existing non-`NULL` coordinates cannot be modified.
  - All 4 assigned location fields (`latitude`, `longitude`, `location_precision`, `coordinate_source`) are supplied together in a single `UPDATE` statement, satisfying Migration `006` constraints cleanly.
  - Repeated runs are idempotent and zero `--force-locations` bypass flag exists.
- **Honest Concurrency Limitation:** Because PostgREST executes Step 1 (`upsert`) and Step 2 (per-row conditional `update`) as separate HTTP statements rather than a multi-statement DB transaction, there is no cross-statement snapshot isolation between property creation and backfill. For atomic all-or-nothing batch backfilling across many new stays, a future SQL migration backfill or `SECURITY DEFINER` PostgreSQL RPC is recommended.

---

## 6. RLS, Grants & Migration `001`–`005` Compatibility

- **Migrations `001`–`005`:** Completely unmodified.
- **RLS Policies (`002`, `003`):** `public.properties` RLS stays enabled with `"Public can view published properties"` (`FOR SELECT TO anon, authenticated USING (is_published = true)`). Unpublished properties (`is_published = false`) cannot expose coordinates to `anon` or `authenticated`.
- **Privilege Hygiene:** `anon` and `authenticated` hold `SELECT`-only access on `public.properties`; `sync_property_location_updated_at()` sets `SET search_path = public` and revokes `EXECUTE` from `public, anon, authenticated`.
- **Booking & Wishlist Triggers (`003`–`005`):** Booking insert/update invariants read `p.is_published`, `p.max_guests`, and `p.nightly_price_inr` from `public.properties` and are completely unaffected by additive nullable location columns.

---

## 7. Rollback Review

The reverse-dependency rollback block in [sprint-3-location-data-plan.md](file:///c:/Users/VISHAL/OneDrive/Desktop/StayFinder-AI/docs/reverse-engineering/sprint-3-location-data-plan.md) drops objects in clean reverse order:
1. `idx_properties_published_coords` (`INDEX`)
2. `trg_properties_location_updated_at` (`TRIGGER`)
3. `public.sync_property_location_updated_at()` (`FUNCTION`)
4. All 6 constraints (`chk_properties_coordinate_source_when_located`, `chk_properties_precision_when_located`, `chk_properties_location_precision`, `chk_properties_longitude_range`, `chk_properties_latitude_range`, `chk_properties_coordinates_paired`)
5. All 5 nullable columns (`location_updated_at`, `coordinate_source`, `location_precision`, `longitude`, `latitude`)

Zero tables, RLS policies, grants, sequences, triggers (`trg_properties_updated_at`), or columns from migrations `001–005` are touched by rollback.

---

## 8. Remaining Risks & Assumptions

1. **Jaipur `NULL` Coverage at Launch:** Until verified locality-level coordinates are sourced for `Civil Lines` and `C-Scheme`, Jaipur stays render cleanly in text/grid views and destination searches, while map markers will omit those two listings cleanly under Section 4 NULL handling.
2. **Coordinate Source Trust Boundary:** `coordinate_source` length/presence is database-enforced whenever coordinates exist, assuming `service_role` / migration authors supply truthful provenance strings.
3. **API Serialization:** Backend `Property` mappers and routes have not been modified yet; implementing Sprint 3 will require updating `server/src/services/propertyService.ts` and `propertyRoutes.ts` to expose `latitude`, `longitude`, `locationPrecision` (omitting `coordinate_source` and `location_updated_at` by default) and validate bounding-box params strictly via Zod.

---

## 9. Static Verification Checklist

- [x] Migration 006 is additive.
- [x] Migrations 001–005 are untouched.
- [x] All constraints are idempotently guarded (`conname` + `conrelid`).
- [x] Coordinate pairing is enforced (`chk_properties_coordinates_paired`).
- [x] Latitude and longitude bounds are enforced (`-90..90`, `-180..180`).
- [x] Precision is required when coordinates exist (`chk_properties_precision_when_located`).
- [x] Coordinate source is required when coordinates exist (`chk_properties_coordinate_source_when_located`, `1..160` trimmed chars).
- [x] Timestamp cannot be manually manipulated (`sync_property_location_updated_at()` overrides caller timestamps on `INSERT` and location-mutating `UPDATE`s).
- [x] Unrelated property updates preserve location timestamp (`NEW.location_updated_at = OLD.location_updated_at`).
- [x] Function `search_path` is hardened (`SET search_path = public`).
- [x] Function `EXECUTE` permissions remain revoked from `public`, `anon`, and `authenticated`.
- [x] Existing RLS policies and grants are unchanged.
- [x] Seed strategy preserves verified and existing non-NULL coordinates (without `--force-locations`).
- [x] No unsupported OSM provenance claims remain (place nodes labelled as OSM locality representative points; 4-decimal formatting not equated to 11 m accuracy).
- [x] Jaipur `NULL` decisions remain intact (`civil-lines-sandstone-haveli`, `c-scheme-terracotta-terrace`).
- [x] Rollback includes every new constraint and drops in reverse dependency order.
- [x] No SQL has been executed.

---

## Final Recommendation

**READY FOR MANUAL SQL REVIEW**
