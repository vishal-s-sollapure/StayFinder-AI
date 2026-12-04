# StayFinder AI — Sprint 3.1: Location Data Foundation & Migration 006 Plan

**Date:** December 4, 2026  
**Scope:** Design and provenance specification for adding nullable, neighbourhood-level location metadata to `public.properties`  
**Execution Status:** **Design Only** (Migration 006 has NOT been executed; migrations `001–005`, live Supabase tables, and application code remain untouched)

---

## 1. Existing Schema, RLS & Seed Review

### 1.1 `public.properties` Current Schema ([001_initial_schema.sql](file:///c:/Users/VISHAL/OneDrive/Desktop/StayFinder-AI/supabase/migrations/001_initial_schema.sql))
- Columns currently present: `id` (`uuid PK`), `slug` (`text unique`), `destination_id` (`uuid FK`), `title`, `subtitle`, `city`, `destination_slug`, `neighborhood`, `state`, `category`, `nightly_price_inr`, `max_guests`, `bedrooms`, `bathrooms`, `rating`, `review_count`, `featured`, `vibe_tags`, `short_description`, `artwork_variant`, `is_published`, `is_demo_data`, `created_at`, `updated_at`.
- Trigger: `trg_properties_updated_at` (`BEFORE UPDATE` calling `public.set_updated_at()` with `set search_path = public`).
- No coordinate columns exist today.

### 1.2 Current RLS Policies & Grants ([002_rls_policies.sql](file:///c:/Users/VISHAL/OneDrive/Desktop/StayFinder-AI/supabase/migrations/002_rls_policies.sql), [003_permission_and_booking_hardening.sql](file:///c:/Users/VISHAL/OneDrive/Desktop/StayFinder-AI/supabase/migrations/003_permission_and_booking_hardening.sql))
- `public.properties` has Row-Level Security enabled (`alter table public.properties enable row level security`).
- Grants to `anon` and `authenticated` were explicitly revoked and re-granted as **`SELECT` only**:
  - `grant select on public.properties to anon, authenticated;`
- Policy `"Public can view published properties"` restricts `SELECT` for `anon, authenticated` via `using (is_published = true)`.
- Migrations `004` and `005` reference `public.properties` inside triggers/checks solely to confirm `is_published = true` on bookings.
- **Compatibility Impact:** Adding nullable columns (`latitude`, `longitude`, `location_precision`, `coordinate_source`, `location_updated_at`) to `public.properties` requires **zero changes to existing RLS policies or grants**. Public clients can read the new columns only for `is_published = true` rows, while write access stays restricted exclusively to `service_role` / `postgres`.

### 1.3 Existing Seed Logic ([seedSupabase.ts](file:///c:/Users/VISHAL/OneDrive/Desktop/StayFinder-AI/server/src/scripts/seedSupabase.ts))
- Reads `DEMO_PROPERTIES` from [server/src/data/demoData.ts](file:///c:/Users/VISHAL/OneDrive/Desktop/StayFinder-AI/server/src/data/demoData.ts).
- Executes `admin.from('properties').upsert(propertyRows, { onConflict: 'slug' })` using the admin client (`SUPABASE_SECRET_KEY`).
- Existing UUID `id` primary keys are auto-generated on first insert and preserved on subsequent `onConflict: 'slug'` updates because `id` is omitted from `propertyRows`.
- `property_amenities` join links use `onConflict: 'property_id,amenity_id', ignoreDuplicates: true`.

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
  'Optional WGS84 latitude (-90 to 90). For demo properties, stores approximate neighbourhood centroids only, never exact residential street addresses.';
comment on column public.properties.longitude is
  'Optional WGS84 longitude (-180 to 180). For demo properties, stores approximate neighbourhood centroids only, never exact residential street addresses.';
comment on column public.properties.location_precision is
  'Precision classification: verified, neighborhood_demo, or city_center_demo (NULL when coordinates are unset).';
comment on column public.properties.coordinate_source is
  'Attribution and provenance label for stored coordinates (e.g., OSM Nominatim node/way identifier).';
comment on column public.properties.location_updated_at is
  'Timestamp of the last location metadata assignment or update.';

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
    where conname = 'chk_properties_coordinate_source_length'
      and conrelid = 'public.properties'::regclass
  ) then
    alter table public.properties
      add constraint chk_properties_coordinate_source_length
      check (
        coordinate_source is null
        or char_length(trim(coordinate_source)) between 1 and 160
      );
  end if;
end
$$;

/* 3. Maintain location_updated_at automatically when location fields are inserted or modified */
create or replace function public.sync_property_location_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    if new.latitude is not null and new.location_updated_at is null then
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
- **Repeatability:** Every `ADD COLUMN IF NOT EXISTS`, `DO $$ IF NOT EXISTS (...)` constraint block, `CREATE OR REPLACE FUNCTION`, `DROP TRIGGER IF EXISTS`, and `CREATE INDEX IF NOT EXISTS` is safe if re-run in the Supabase SQL Editor.
- **No Unpaired Partial Data:** `chk_properties_coordinates_paired` and `chk_properties_precision_when_located` ensure a row can never have a latitude without longitude or coordinates without an explicit `location_precision` tier.
- **`neighborhood_demo` Non-Exact Semantics:** Coordinates represent neighbourhood-level map placement only. Storing `location_precision = 'neighborhood_demo'` makes the approximation queryable and auditable at both database and UI layers.

---

## 3. Coordinate Provenance Research (All 12 Demo Properties)

Each locality was queried directly against **OpenStreetMap Nominatim (`nominatim.openstreetmap.org/search?format=jsonv2`)** on `2026-12-04`. None represent street-level house coordinates; where OSM holds an authentic `place` (`suburb`, `neighbourhood`, `village`, `town`) or named street centroid, that centroid is recorded rounded to 4 decimal places (~11 m grid reference for approximate neighbourhood pin placement). Where OSM returned **only transit stops or unrelated third-party shops/schools** rather than an administrative suburb/neighbourhood centroid, provenance is explicitly flagged so the coordinate is either documented as a transit/landmark proxy or safely left `NULL` until a polygon centroid is verified.

| # | Slug | Neighbourhood / City | Queried Locality | Proposed Lat / Lng | Location Precision | Defensible Provenance (`coordinate_source`) & Limitations |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | `indiranagar-canopy-loft` | Indiranagar 12th Main, Bengaluru | Indiranagar (Suburb / 12th Main) | `12.9733`, `77.6405` *(or `12.9702, 77.6413` on 12th Main Rd)* | `neighborhood_demo` | OSM Nominatim `node/448991617` (`place=suburb`, Indiranagar, Bengaluru 560008); named `way/1151934210` (`12th Main Road`). Suburb centroid only; not a specific building. |
| 2 | `sadashivanagar-garden-annex` | Sadashivanagar, Bengaluru | Sadashivanagar, Bengaluru | `13.0110`, `77.5809` | `neighborhood_demo` | OSM Nominatim `node/461539035` (`place=suburb`, Sadashivanagar, Bengaluru 560080). Neighbourhood centroid only. |
| 3 | `pollibetta-arabica-veranda` | Pollibetta Ridge, Coorg | Pollibetta (Palibetta), Kodagu | `12.2402`, `75.9150` | `neighborhood_demo` | OSM Nominatim `node/2409970526` (`place=village`, Palibetta, Virajpet taluk, Kodagu 571215). Village center only; not a specific plantation parcel. |
| 4 | `madikeri-cedar-ridge` | Madikeri Hills, Coorg | Madikeri, Kodagu | `12.4215`, `75.7388` | `neighborhood_demo` | OSM Nominatim `node/390887113` (`place=town`, Madikeri, Kodagu 571201). Town centroid; `"Madikeri Hills"` refers to surrounding hills generally rather than a surveyed peak. |
| 5 | `assagao-laterite-house` | Assagao Village, Goa | Assagao, North Goa | `15.5981`, `73.7722` | `neighborhood_demo` | OSM Nominatim `node/4269461179` (`place=village`, Assagao, Bardez, North Goa 403507). Village center centroid only. |
| 6 | `fontainhas-ochre-suite` | Fontainhas, Panaji, Goa | Fontainhas, Panaji | `15.4967`, `73.8311` | `neighborhood_demo` | OSM Nominatim `node/1687185066` (`place=suburb`, Fontainhas, Panaji 403001). Historic quarter centroid only. |
| 7 | `gokulam-sandstone-courtyard` | Gokulam 3rd Stage, Mysuru | Gokulam, Mysuru | `12.3261`, `76.6283` | `neighborhood_demo` | OSM Nominatim `node/1001763003` (`place=suburb`, Gokulam, Mysuru 570002). Neighbourhood-wide centroid (3rd Stage polygon not distinct in OSM node). |
| 8 | `nazarbad-chamundi-terrace` | Nazarbad, Mysuru | Nazarbad, Mysuru | `12.3093`, `76.6658` | `neighborhood_demo` | OSM Nominatim `node/1478012141` (`place=suburb`, Nazarbad, Mysuru 570001). Suburb centroid only. |
| 9 | `bandra-pali-seabreeze-studio` | Pali Hill, Bandra West, Mumbai | Pali Hill, Bandra West | `19.0649`, `72.8270` | `neighborhood_demo` | OSM Nominatim `node/593088354` (`place=neighbourhood`, Pali Hill, Bandra West, Mumbai 400052). Neighbourhood centroid only. |
| 10 | `colaba-art-deco-residence` | Colaba, Mumbai | Colaba, Mumbai | `18.9151`, `72.8260` | `neighborhood_demo` | OSM Nominatim `node/1640184983` (`place=suburb`, Colaba, Mumbai 400005). Neighbourhood centroid only. |
| 11 | `civil-lines-sandstone-haveli` | Civil Lines, Jaipur | Civil Lines, Jaipur | **`NULL` recommended** *(or transit proxy `26.9097, 75.7812` if proxy policy allowed)* | `NULL` *(or `city_center_demo`)* | OSM Nominatim returned **only transit nodes** (`node/6783208321` Civil Lines metro station at `26.9097, 75.7812`) with no `place=suburb` polygon/centroid. Under strict neighbourhood centroid provenance, leave `NULL` until a verified boundary centroid is sourced. |
| 12 | `c-scheme-terracotta-terrace` | C-Scheme, Jaipur | C-Scheme, Jaipur | **`NULL` recommended** | `NULL` | OSM Nominatim returned **only third-party businesses/schools** inside C-Scheme/Ashok Nagar (`node/8040490210` clothes shop, `node/10904798522` school) and no `place=suburb` node for C-Scheme. Leave `NULL` rather than pinning a demo property on a school or shop POI. |

---

## 4. NULL Handling Strategy

Designing for partial coordinate coverage (`10` mapped + `2` `NULL`, or any future un-geocoded stay) guarantees clean degradation:
1. **Database Queries:** `idx_properties_published_coords` is a partial index (`WHERE latitude IS NOT NULL AND longitude IS NOT NULL`).
   - Unfiltered city/search queries (`GET /api/v1/properties?destination=Jaipur`) **must still return all matching properties**, even if `latitude` is `NULL`.
   - Viewport bounding-box filters (`swLat/swLng/neLat/neLng`), when explicitly supplied by map pan/zoom, filter only rows where `latitude IS NOT NULL AND longitude IS NOT NULL` within bounds—while a UI banner notes `"Showing X stays plotted on map (Y listings without map coordinates omitted from viewport)"`.
2. **Map UI (`StayMap.tsx`):** Skip marker creation for `property.latitude == null || property.longitude == null` (`Number.isFinite`), display them cleanly in the card list with a quiet `"Map pin unavailable — approximate locality: C-Scheme, Jaipur"` tag, and show a friendly `"Approximate area map unavailable"` state on `PropertyDetailPage` if both coordinates are `NULL`.

---

## 5. Idempotent Seed Strategy (Zero Overwrite of Live/Manual Edits)

Current [seedSupabase.ts](file:///c:/Users/VISHAL/OneDrive/Desktop/StayFinder-AI/server/src/scripts/seedSupabase.ts) overwrites all property columns on every `upsert(..., { onConflict: 'slug' })`. To populate optional coordinates safely **without wiping manually verified or operator-adjusted coordinates later**:

1. **Non-Destructive Default Seeding:**
   - Attach optional `latitude`, `longitude`, `locationPrecision`, `coordinateSource` fields to seed data records in `server/src/data/demoData.ts` (and `client/src/data/demoData.ts` for offline fallback parity).
   - **Preserve existing DB coordinates when already set (or `verified`):** Perform property upsert without blindly overwriting non-null `latitude`/`longitude`/`location_precision` on existing rows whose `location_precision = 'verified'` OR whose `latitude IS NOT NULL` unless `--force-locations` is passed:
     - Fetch existing `(slug, latitude, longitude, location_precision, coordinate_source)` for matching slugs first, OR split into:
       1. Standard metadata upsert (identity, price, title, category) on `onConflict: 'slug'` **without** overwriting existing `latitude`/`longitude`/`location_precision`/`coordinate_source` columns when the DB row already has non-null coordinates (or `location_precision = 'verified'`).
       2. Targeted `UPDATE` per slug `WHERE latitude IS NULL` to backfill missing demo centroids.
2. **Identity Preservation:** Because matching continues strictly via `slug` (`onConflict: 'slug'`), existing PostgreSQL `uuid` `id`s referenced by `wishlists`, `bookings`, and `property_amenities` never change and zero duplicate property rows can be created.

---

## 6. Location API Design

### 6.1 Public Read Response Extension (`GET /api/v1/properties`, `GET /api/v1/properties/:slug`, `POST /api/v1/assistant/query`)
Extend `Property` (in [server/src/types/api.ts](file:///c:/Users/VISHAL/OneDrive/Desktop/StayFinder-AI/server/src/types/api.ts) and [client/src/types/stay.ts](file:///c:/Users/VISHAL/OneDrive/Desktop/StayFinder-AI/client/src/types/stay.ts)) with **public discovery metadata only**:

```typescript
export type LocationPrecision = 'verified' | 'neighborhood_demo' | 'city_center_demo';

export interface Property {
  // ... existing fields preserved identically ...
  latitude: number | null;
  longitude: number | null;
  locationPrecision: LocationPrecision | null;
}
```

### 6.2 Deliberate Data Minimization
- **Included publicly:** `latitude`, `longitude`, `locationPrecision` (`neighborhood_demo` or `verified`, plus `city`, `neighborhood`, `state` already present).
- **Omitted from default public API payload (internal/audit-only unless needed for map attribution):** `coordinate_source` and `location_updated_at` can remain internal audit columns or be exposed only as needed; no street number, private host contact, user IDs, wishlist rows, or booking details are ever touched or returned.

### 6.3 Optional Bounding-Box Filter Params (`GET /api/v1/properties`)
When Sprint 3 adds viewport filtering:
- Query parameters: `swLat`, `swLng`, `neLat`, `neLng` (all optional; must be provided together as 4 finite numbers via Zod refinement with `-90 <= swLat < neLat <= 90`, `-180 <= swLng < neLng <= 180`).
- Reject invalid or partial bounds with HTTP `400 VALIDATION_ERROR`.

---

## 7. Security, Privacy & Rollback Considerations

### Security & RLS Check
- **Zero RLS weakening:** No policy changes to `properties`, `wishlists`, `bookings`, or `profiles`. Unpublished properties (`is_published = false`) stay hidden from `anon` and `authenticated`, including their coordinates.
- **No `anon`/`authenticated` write surface:** Only `SELECT` remains granted on `public.properties`; coordinates can only be inserted/updated via migrations or admin/service-role seed scripts.
- **Trigger hardening:** `sync_property_location_updated_at()` pins `SET search_path = public` and revokes `EXECUTE` from `public`, `anon`, and `authenticated`.
- **Coordinate precision hygiene:** Storing rounded neighbourhood centroids (`~11 m` grid centroid of suburb/village, flagged `'neighborhood_demo'`) avoids exposing precise residential coordinates even when real listings are eventually onboarded.

### Rollback Plan
Because Migration `006` is purely additive (`NULL`-defaulted columns + index + trigger), rollback (only if executed previously and before production reliance) is cleanly reversible in reverse dependency order without touching migrations `001–005`:
```sql
drop index if exists public.idx_properties_published_coords;
drop trigger if exists trg_properties_location_updated_at on public.properties;
drop function if exists public.sync_property_location_updated_at();
alter table public.properties
  drop constraint if exists chk_properties_coordinate_source_length,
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

1. **Migration Catalog Verification (Read-Only):**
   - Inspect `information_schema.columns`, `pg_constraint`, `pg_indexes`, `pg_trigger`, `pg_proc` (`proconfig` confirms `search_path=public`), and `pg_policies` to verify zero policy regressions on `public.properties`, `bookings`, `wishlists`, and `profiles`.
   - Confirm all 12 existing properties still exist with identical UUIDs and zero unintended `updated_at` corruption.
2. **Constraint Negative Tests (Rolled back or isolated):**
   - Reject unpaired `(latitude, NULL)` (`chk_properties_coordinates_paired` violation).
   - Reject out-of-range latitude `95` or longitude `-190`.
   - Reject coordinates without `location_precision` (`chk_properties_precision_when_located`).
   - Confirm `anon` / `authenticated` `UPDATE` on `latitude` is denied (`42501` permission denied).
3. **Seed Idempotency Tests:**
   - Re-run location backfill twice: verify counts stay `12` properties, existing booking/wishlist FKs remain valid, and pre-existing non-null/verified coordinates are not overwritten.
4. **API Parity Tests (`propertyRoutes` + `propertyService`):**
   - Verify `GET /api/v1/properties` returns `latitude`, `longitude`, `locationPrecision` cleanly (including `null` for unlocated rows).
   - Verify bounding-box query returns identical sets from Supabase and `demo-fallback`.
