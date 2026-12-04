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
