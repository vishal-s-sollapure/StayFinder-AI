# StayFinder AI — Sprint 3.1: Location Data Foundation & Migration 006 Plan

**Date:** December 4, 2026  
**Revision:** Sprint 3.1.1 (Corrected timestamp trigger, coordinate-source invariant, OSM terminology, and non-destructive seed strategy)  
**Scope:** Design and provenance specification for adding nullable, locality-level location metadata to `public.properties`  
**Execution Status:** **Design Only** (Migration 006 has NOT been executed; migrations `001–005`, live Supabase tables, and application code remain untouched)

---

## 1. Existing Schema, RLS & Seed Review

### 1.1 `public.properties` Current Schema ([001_initial_schema.sql](file:///c:/Users/VISHAL/OneDrive/Desktop/StayFinder-AI/supabase/migrations/001_initial_schema.sql))
- Columns currently present: `id` (`uuid PK`), `slug` (`text unique`), `destination_id` (`uuid FK`), `title`, `subtitle`, `city`, `destination_slug`, `neighborhood`, `state`, `category`, `nightly_price_inr`, `max_guests`, `bedrooms`, `bathrooms`, `rating`, `review_count`, `featured`, `vibe_tags`, `short_description`, `artwork_variant`, `is_published`, `is_demo_data`, `created_at`, `updated_at`.
- Trigger: `trg_properties_updated_at` (`BEFORE UPDATE` calling `public.set_updated_at()` with `set search_path = public`).
- No coordinate columns exist today in `001–005` (`server/src/data/demoData.ts` and `client/src/data/demoData.ts` likewise carry only text locality fields: `neighborhood`, `city`, `state`, `destinationSlug`).

### 1.2 Current RLS Policies & Grants ([002_rls_policies.sql](file:///c:/Users/VISHAL/OneDrive/Desktop/StayFinder-AI/supabase/migrations/002_rls_policies.sql), [003_permission_and_booking_hardening.sql](file:///c:/Users/VISHAL/OneDrive/Desktop/StayFinder-AI/supabase/migrations/003_permission_and_booking_hardening.sql))
- `public.properties` has Row-Level Security enabled (`alter table public.properties enable row level security`).
- Grants to `public`, `anon`, and `authenticated` were explicitly revoked in `003`, leaving **`SELECT` only** on catalogue tables:
  - `grant select on public.properties to anon, authenticated;`
- Policy `"Public can view published properties"` restricts `SELECT` for `anon, authenticated` via `using (is_published = true)`.
- Migrations `004` and `005` reference `public.properties` solely to enforce `is_published = true`, `max_guests`, and `nightly_price_inr` invariants on booking inserts.
- **Compatibility Impact:** Adding nullable location columns to `public.properties` requires **zero changes to existing RLS policies or table grants**. Public clients can only read published rows (`is_published = true`), and write operations remain restricted to `postgres` / `service_role`.

### 1.3 Existing Seed Logic ([seedSupabase.ts](file:///c:/Users/VISHAL/OneDrive/Desktop/StayFinder-AI/server/src/scripts/seedSupabase.ts))
- Reads `DEMO_PROPERTIES` from [server/src/data/demoData.ts](file:///c:/Users/VISHAL/OneDrive/Desktop/StayFinder-AI/server/src/data/demoData.ts).
- Executes `admin.from('properties').upsert(propertyRows, { onConflict: 'slug' })`.
- PostgreSQL-generated `uuid` primary keys (`id`) are preserved on conflict because `id` is omitted from `propertyRows`.
- **Conflict Risk Observed:** `upsert(..., { onConflict: 'slug' })` updates every column present in `propertyRows`. Simply adding location fields into `propertyRows` would overwrite manually corrected or `verified` database coordinates on every re-seed. Section 5 details the non-destructive strategy preventing that overwrite.

---

## 2. Proposed Migration 006 SQL (`supabase/migrations/006_property_location_metadata.sql`)

```sql
/* StayFinder AI - Sprint 3.1 Additive Location Data Foundation (Migration 006) */
/* DESIGN ONLY: Do not alter migrations 001-005. Preserves all existing data, RLS policies, and grants. */

/* 1. Add nullable location metadata columns to public.properties */
alter table public.properties
  add column if not exists latitude double precision,
  add column if not exists longitude double precision,
  add column if not exists location_precision text,
  add column if not exists coordinate_source text,
  add column if not exists location_updated_at timestamptz;

comment on column public.properties.latitude is
  'Optional WGS84 latitude (-90 to 90). For demo properties, stores approximate locality representative points only, never exact residential street addresses.';
comment on column public.properties.longitude is
  'Optional WGS84 longitude (-180 to 180). For demo properties, stores approximate locality representative points only, never exact residential street addresses.';
comment on column public.properties.location_precision is
  'Precision classification: verified, neighborhood_demo, or city_center_demo (NULL when coordinates are unset).';
comment on column public.properties.coordinate_source is
  'Attribution and provenance label for stored coordinates (1 to 160 trimmed characters when coordinates exist; NULL when coordinates are unset).';
comment on column public.properties.location_updated_at is
  'Database-managed timestamp of the last location metadata assignment or update (NULL when coordinates are unset).';

/* 2. Add idempotent integrity constraints */
do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'chk_properties_coordinates_paired'
      and conrelid = 'public.properties'::regclass
  ) then
    alter table public.properties
      add constraint chk_properties_coordinates_paired
      check (
        (latitude is null and longitude is null)
        or (latitude is not null and longitude is not null)
      );
  end if;

  if not exists (
    select 1
    from pg_constraint
    where conname = 'chk_properties_latitude_range'
      and conrelid = 'public.properties'::regclass
  ) then
    alter table public.properties
      add constraint chk_properties_latitude_range
      check (latitude is null or (latitude >= -90 and latitude <= 90));
  end if;

  if not exists (
    select 1
    from pg_constraint
    where conname = 'chk_properties_longitude_range'
      and conrelid = 'public.properties'::regclass
  ) then
    alter table public.properties
      add constraint chk_properties_longitude_range
      check (longitude is null or (longitude >= -180 and longitude <= 180));
  end if;

  if not exists (
    select 1
    from pg_constraint
    where conname = 'chk_properties_location_precision'
      and conrelid = 'public.properties'::regclass
  ) then
    alter table public.properties
      add constraint chk_properties_location_precision
      check (
        location_precision is null
        or location_precision in ('verified', 'neighborhood_demo', 'city_center_demo')
      );
  end if;

  if not exists (
    select 1
    from pg_constraint
    where conname = 'chk_properties_precision_when_located'
      and conrelid = 'public.properties'::regclass
  ) then
    alter table public.properties
      add constraint chk_properties_precision_when_located
      check (
        (latitude is null and location_precision is null)
        or (latitude is not null and location_precision is not null)
      );
  end if;

  if not exists (
    select 1
    from pg_constraint
    where conname = 'chk_properties_coordinate_source_when_located'
      and conrelid = 'public.properties'::regclass
  ) then
    alter table public.properties
      add constraint chk_properties_coordinate_source_when_located
      check (
        (latitude is null and coordinate_source is null)
        or (
          latitude is not null
          and coordinate_source is not null
          and char_length(
            regexp_replace(
              coordinate_source,
              '^[[:space:]]+|[[:space:]]+$',
              '',
              'g'
            )
          ) between 1 and 160
        )
      );
  end if;
end
$$;

/* 3. Enforce database-managed location_updated_at on INSERT and UPDATE */
create or replace function public.sync_property_location_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    if new.latitude is null then
      new.location_updated_at = null;
    else
      new.location_updated_at = now();
    end if;

    return new;
  end if;

  if new.latitude is distinct from old.latitude
     or new.longitude is distinct from old.longitude
     or new.location_precision is distinct from old.location_precision
     or new.coordinate_source is distinct from old.coordinate_source then

    if new.latitude is null then
      new.location_updated_at = null;
    else
      new.location_updated_at = now();
    end if;
  else
    new.location_updated_at = old.location_updated_at;
  end if;

  return new;
end;
$$;

revoke all on function public.sync_property_location_updated_at() from public, anon, authenticated;

drop trigger if exists trg_properties_location_updated_at on public.properties;
create trigger trg_properties_location_updated_at
  before insert or update on public.properties
  for each row execute function public.sync_property_location_updated_at();

/* 4. Partial B-tree index for published properties with coordinates (bounding-box queries) */
create index if not exists idx_properties_published_coords
  on public.properties (latitude, longitude)
  where is_published = true and latitude is not null and longitude is not null;
```

### Design Rationales
- **Repeatability:** Every `ADD COLUMN IF NOT EXISTS`, `DO $$ IF NOT EXISTS (...)` constraint block (checking both `conname` and `conrelid`), `CREATE OR REPLACE FUNCTION`, `DROP TRIGGER IF EXISTS`, and `CREATE INDEX IF NOT EXISTS` is safe if re-run in the Supabase SQL Editor.
- **Database-Managed Timestamp:** `sync_property_location_updated_at()` ignores caller-supplied `location_updated_at` on `INSERT` and `UPDATE`. Clearing coordinates forces `location_updated_at = NULL`, updating any location field sets `now()`, and unrelated property edits (`nightly_price_inr`, `title`, etc.) preserve `OLD.location_updated_at`.
- **No Redundant Constraints:** `chk_properties_coordinate_source_when_located` enforces both `coordinate_source` NULL-pairing (`latitude is null and coordinate_source is null`) and POSIX-whitespace-trimmed length (`between 1 and 160` via `regexp_replace(..., '^[[:space:]]+|[[:space:]]+$', '', 'g')`) when coordinates exist, avoiding a redundant standalone length constraint.
- **Coexistence with `trg_properties_updated_at`:** Both triggers are `BEFORE` row triggers on `public.properties` updating disjoint columns (`NEW.location_updated_at` vs `NEW.updated_at`), causing zero interference.

---

## 3. Coordinate Provenance Research (All 12 Demo Properties)

Each locality was queried against **OpenStreetMap Nominatim (`nominatim.openstreetmap.org/search?format=jsonv2`)** on `2026-12-04`.

### OSM Feature Classification & Precision Semantics
To avoid misleading claims of geometric or street-level precision, features returned by Nominatim are categorized distinctly:
- **OSM locality representative point:** An OSM `place=suburb`, `place=neighbourhood`, `place=village`, or `place=town` node placed by OSM contributors to label a settlement or district. It is **not** a mathematically calculated polygon centroid (no polygon boundary geometry was retrieved or computed for this audit).
- **OSM named-road reference point:** A coordinate returned by Nominatim for an OSM highway way (e.g., `way/1151934210`), representing a point along the named thoroughfare rather than a building or suburb centroid.
- **Transit node proxy / Third-party POI:** A railway station (`railway=station`) or private shop/school (`shop`, `amenity`). Treated as insufficient evidence for general neighbourhood placement unless explicitly accepted as a civic landmark proxy.
- **Calculated polygon centroid:** Derived mathematically from an administrative boundary polygon; **none of the 12 rows below use a polygon-derived centroid**.
- **Formatting precision disclaimer:** Coordinates recorded below are rounded to 4 decimal places (`0.0001°`) strictly for compact storage and display formatting; four decimal places **do not** imply 11-metre positional accuracy or exact building placement.

| # | Slug | Locality / City | Queried String | Feature Classification | Proposed Lat / Lng | Location Precision | Provenance (`coordinate_source`) & Limitations |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | `indiranagar-canopy-loft` | Indiranagar 12th Main, Bengaluru | `Indiranagar, Bengaluru, Karnataka, India` *(also checked `12th Main Road, Indiranagar, Bengaluru`)* | OSM locality representative point *(named-road point also noted)* | `12.9733`, `77.6405` *(named road option: `12.9702, 77.6413`)* | `neighborhood_demo` | OSM Nominatim `node/448991617` (`place=suburb`, Indiranagar, Bengaluru 560008); road option `way/1151934210` (`highway=tertiary`, 12th Main Road). Approximate locality/corridor point only; not a building. |
| 2 | `sadashivanagar-garden-annex` | Sadashivanagar, Bengaluru | `Sadashivanagar, Bengaluru, Karnataka, India` | OSM locality representative point | `13.0110`, `77.5809` | `neighborhood_demo` | OSM Nominatim `node/461539035` (`place=suburb`, Sadashivanagar, Bengaluru 560080). Contributor-placed suburb representative point only. |
| 3 | `pollibetta-arabica-veranda` | Pollibetta Ridge, Coorg | `Pollibetta, Kodagu, Karnataka, India` | OSM locality representative point | `12.2402`, `75.9150` | `neighborhood_demo` | OSM Nominatim `node/2409970526` (`place=village`, Palibetta, Virajpet taluk, Kodagu 571215). Village representative point only; not a specific plantation estate. |
| 4 | `madikeri-cedar-ridge` | Madikeri Hills, Coorg | `Madikeri, Kodagu, Karnataka, India` | OSM locality representative point | `12.4215`, `75.7388` | `neighborhood_demo` | OSM Nominatim `node/390887113` (`place=town`, Madikeri, Kodagu 571201). Town representative point; `"Madikeri Hills"` in copy is descriptive, not a distinct OSM feature. |
| 5 | `assagao-laterite-house` | Assagao Village, Goa | `Assagao, North Goa, Goa, India` | OSM locality representative point | `15.5981`, `73.7722` | `neighborhood_demo` | OSM Nominatim `node/4269461179` (`place=village`, Assagao, Bardez, North Goa 403507). Village representative point only. |
| 6 | `fontainhas-ochre-suite` | Fontainhas, Panaji, Goa | `Fontainhas, Panaji, Goa, India` | OSM locality representative point | `15.4967`, `73.8311` | `neighborhood_demo` | OSM Nominatim `node/1687185066` (`place=suburb`, Fontainhas, Panaji 403001). Quarter representative point only. |
| 7 | `gokulam-sandstone-courtyard` | Gokulam 3rd Stage, Mysuru | `Gokulam, Mysuru, Karnataka, India` | OSM locality representative point | `12.3261`, `76.6283` | `neighborhood_demo` | OSM Nominatim `node/1001763003` (`place=suburb`, Gokulam, Mysuru 570002). Suburb-wide representative point; `3rd Stage` sub-sector not resolved separately in OSM. |
| 8 | `nazarbad-chamundi-terrace` | Nazarbad, Mysuru | `Nazarbad, Mysuru, Karnataka, India` | OSM locality representative point | `12.3093`, `76.6658` | `neighborhood_demo` | OSM Nominatim `node/1478012141` (`place=suburb`, Nazarbad, Mysuru 570001). Suburb representative point only. |
| 9 | `bandra-pali-seabreeze-studio` | Pali Hill, Bandra West, Mumbai | `Pali Hill, Bandra West, Mumbai, Maharashtra, India` | OSM locality representative point | `19.0649`, `72.8270` | `neighborhood_demo` | OSM Nominatim `node/593088354` (`place=neighbourhood`, Pali Hill, Bandra West, Mumbai 400052). Neighbourhood representative point only. |
| 10 | `colaba-art-deco-residence` | Colaba, Mumbai | `Colaba, Mumbai, Maharashtra, India` | OSM locality representative point | `18.9151`, `72.8260` | `neighborhood_demo` | OSM Nominatim `node/1640184983` (`place=suburb`, Colaba, Mumbai 400005). Suburb representative point only. |
| 11 | `civil-lines-sandstone-haveli` | Civil Lines, Jaipur | `Civil Lines, Jaipur, Rajasthan` | Transit node proxy only (`railway=station` / `highway=bus_stop`) | **`NULL`** | `NULL` | OSM Nominatim returned only transit nodes (`node/6783208321` Civil Lines metro station at `26.9097, 75.7812`), not a `place=suburb` locality point. Kept `NULL` under strict locality-level provenance until a defensible boundary/locality coordinate is established. |
| 12 | `c-scheme-terracotta-terrace` | C-Scheme, Jaipur | `C-Scheme, Jaipur, Rajasthan` / `C Scheme, Jaipur, Rajasthan` | Third-party POIs only (`shop`, `amenity=school`, `tourism`) | **`NULL`** | `NULL` | OSM Nominatim returned only third-party commercial/school POIs inside C-Scheme/Ashok Nagar (`node/8040490210`, `node/10904798522`) with no OSM `place=suburb` locality node for C-Scheme. Kept `NULL` to avoid anchoring a stay on a school or shop POI. |

---

## 4. NULL Handling Strategy

Because `latitude`, `longitude`, `location_precision`, `coordinate_source`, and `location_updated_at` are nullable (`10` mapped + `2` Jaipur `NULL` rows under strict provenance):
1. **Standard Search & Discovery Queries:** Queries filtering by `destination`, `category`, `guests`, `minPrice`, `maxPrice`, `minRating`, `amenities`, or `q` **must return all matching published properties regardless of whether coordinates are `NULL`**.
2. **Explicit Viewport Bounding-Box Queries:** When explicit viewport bounds (`swLat`, `swLng`, `neLat`, `neLng`) are supplied during interactive map panning, the query filters only rows with non-`NULL` coordinates inside the bounding box (`idx_properties_published_coords` supports this via partial indexing). Unlocated properties (`latitude IS NULL`) are excluded only from that viewport-filtered set and surfaced transparently in UI copy (`"Showing X mapped stays in view; unlocated listings omitted from map bounds"`).
3. **Detail & List UI:** Properties with `NULL` coordinates skip marker rendering in `StayMap`, show `"Approximate locality: C-Scheme, Jaipur (map pin pending)"` on `PropertyDetailPage`, and continue supporting all search, wishlist, and simulated booking flows without error.

---

## 5. Safe, Non-Destructive Seed Strategy

### Why Naive `upsert` Fails Safety Requirements
Current [seedSupabase.ts](file:///c:/Users/VISHAL/OneDrive/Desktop/StayFinder-AI/server/src/scripts/seedSupabase.ts) (lines 151–154) executes:
```ts
admin.from('properties').upsert(propertyRows, { onConflict: 'slug' })
```
Because PostgreSQL `ON CONFLICT (slug) DO UPDATE` overwrites every column included in `propertyRows`, adding location fields directly into `propertyRows` would overwrite manually curated or `location_precision = 'verified'` coordinates whenever the seed script runs.

### Chosen Safe Two-Step Design (No `--force-locations` Shortcut)
1. **Step 1 — Unchanged Identity & Metadata Upsert (Excluding Location Columns):**
   - Keep `propertyRows` in `seedSupabase.ts` free of `latitude`, `longitude`, `location_precision`, `coordinate_source`, and `location_updated_at`.
   - `upsert(..., { onConflict: 'slug' })` preserves existing PostgreSQL `uuid` `id`s, foreign-key links (`wishlists`, `bookings`, `property_amenities`), and **leaves all existing database location columns untouched**.
2. **Step 2 — Atomic Row-Predicate Backfill (`WHERE latitude IS NULL AND longitude IS NULL`):**
   - Maintain a separate optional location seed map keyed by `slug` (covering only verified provenance records, omitting `NULL` Jaipur records).
   - For each located seed record, perform a conditional PostgREST update:
     ```ts
     await admin
       .from('properties')
       .update({
         latitude: loc.latitude,
         longitude: loc.longitude,
         location_precision: loc.locationPrecision,
         coordinate_source: loc.coordinateSource,
       })
       .eq('slug', loc.slug)
       .is('latitude', null)
       .is('longitude', null);
     ```
   - **Guaranteed Invariants:**
     - Rows with `location_precision = 'verified'` or any existing non-`NULL` coordinate fail the PostgreSQL `latitude IS NULL AND longitude IS NULL` row predicate during the single `UPDATE` statement and are **never overwritten**.
     - `latitude`, `longitude`, `location_precision`, and `coordinate_source` are always written together in one row statement (`sync_property_location_updated_at()` sets `location_updated_at = now()` server-side).
     - Re-running `seedSupabase.ts` becomes completely idempotent (`0` rows updated once populated).
     - **No `--force-locations` CLI flag** is exposed; deliberate coordinate revisions require explicit reviewed SQL migrations or targeted SQL updates.
3. **Concurrency Limitation & Future Upgrade Path:**
   - Because Step 1 (`upsert`) and Step 2 (per-slug conditional `update`) execute over separate Supabase PostgREST HTTP requests rather than a single database transaction, a newly inserted property exists briefly with `NULL` coordinates between Step 1 and Step 2, and concurrent seed executions do not share a multi-statement snapshot.
   - Row-level atomicity of the `.is('latitude', null).is('longitude', null)` guard still prevents two concurrent seed runs from overwriting a `verified` row, though **for full multi-row transactional atomicity**, a future `SECURITY DEFINER` PostgreSQL RPC or SQL migration seed script is recommended over multi-call PostgREST orchestration.

---

## 6. Location API Design

### 6.1 Public Read Response Extension (`GET /api/v1/properties`, `GET /api/v1/properties/:slug`, `POST /api/v1/assistant/query`)
Extend `Property` (in `server/src/types/api.ts` and `client/src/types/stay.ts`) with public discovery metadata only:

```typescript
export type LocationPrecision = 'verified' | 'neighborhood_demo' | 'city_center_demo';

export interface Property {
  // ... existing fields preserved identically ...
  latitude: number | null;
  longitude: number | null;
  locationPrecision: LocationPrecision | null;
}
```

### 6.2 Strict Exposure & Filtering Rules
- **Exposed publicly:** `latitude`, `longitude`, `locationPrecision` (`null` when unlocated; `'neighborhood_demo'` for mapped demo stays). Existing `neighborhood`, `city`, `state`, and `destinationSlug` remain unchanged.
- **Kept internal by default:** `coordinate_source` and `location_updated_at` are omitted from default public API responses unless a documented attribution requirement is approved later; private user, wishlist, and booking fields remain isolated.
- **Bounding-Box Query Validation (`GET /api/v1/properties`):**
  - Optional query parameters `swLat`, `swLng`, `neLat`, `neLng` validated by Zod:
    - All four parameters must be supplied together (partial bounds return HTTP `400 VALIDATION_ERROR`).
    - All four must be finite numbers (`Number.isFinite`).
    - Geographic range & ordering: `-90 <= swLat < neLat <= 90` and `-180 <= swLng < neLng <= 180` (invalid or inverted bounds return HTTP `400 VALIDATION_ERROR`).
  - Only explicit viewport-bounded requests filter out `latitude IS NULL` properties; standard destination/filter searches continue returning both mapped and unlocated properties.

---

## 7. Security, Privacy & Rollback Considerations

### Security & RLS Compatibility
- **Zero RLS / Grant Modifications:** Existing RLS on `public.properties` (`"Public can view published properties"` using `is_published = true`) and `SELECT`-only grants to `anon` and `authenticated` remain untouched.
- **Trigger & Function Hardening:** `public.sync_property_location_updated_at()` pins `SET search_path = public` and revokes `EXECUTE` from `public`, `anon`, and `authenticated`.
- **Non-Exact Location Privacy:** Storing OSM locality representative points tagged `neighborhood_demo` ensures no residential street coordinates are exposed.

### Rollback SQL (Reverse Dependency Order)
Reversible without touching migrations `001–005`:
```sql
drop index if exists public.idx_properties_published_coords;
drop trigger if exists trg_properties_location_updated_at on public.properties;
drop function if exists public.sync_property_location_updated_at();
alter table public.properties
  drop constraint if exists chk_properties_coordinate_source_when_located,
  drop constraint if exists chk_properties_precision_when_located,
  drop constraint if exists chk_properties_location_precision,
  drop constraint if exists chk_properties_longitude_range,
  drop constraint if exists chk_properties_latitude_range,
  drop constraint if exists chk_properties_coordinates_paired,
  drop column if exists location_updated_at,
  drop column if exists coordinate_source,
  drop column if exists location_precision,
  drop column if exists longitude,
  drop column if exists latitude;
```

---

## 8. Post-Execution Verification & Testing Plan (When Approved for Execution)

1. **Read-Only Catalog Inspection:** Verify `information_schema.columns`, `pg_constraint`, `pg_indexes`, `pg_trigger`, `pg_proc` (`proconfig` = `{search_path=public}`), and `pg_policies` remain intact across `001–006`.
2. **Timestamp & Constraint Negative Tests (Rolled back in transaction):**
   - `INSERT` with `latitude = NULL` and spoofed `location_updated_at` forces `location_updated_at = NULL`.
   - `INSERT` with valid coords and spoofed past `location_updated_at` overrides to `now()`.
   - `UPDATE` changing `title` preserves `OLD.location_updated_at` even if caller sets `location_updated_at = now()`.
   - Reject unpaired `(latitude, NULL)`, out-of-range coordinates (`lat = 95`, `lng = -190`), coordinates missing `location_precision`, or coordinates missing/blank `coordinate_source`.
3. **Seed Idempotency Checks:** Verify 2 consecutive seed runs update `0` existing non-null/`verified` coordinates and keep booking/wishlist FKs intact.
4. **API Bounds & Parity Checks:** Verify HTTP `400` on partial/invalid/inverted bounds, `NULL`-safe inclusion on standard `/properties` searches, and parity between Supabase and fallback filters.
