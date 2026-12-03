/* StayFinder AI - Phase 4.1 Initial Normalized PostgreSQL Schema */
/* Additive-only migration: creates tables, constraints, indexes, and triggers */

create extension if not exists pgcrypto;

/* Shared updated_at trigger function with pinned search_path */
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

/* 1. Destinations (6 initial Indian demo regions) */
create table if not exists public.destinations (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  state text not null,
  region_tag text not null,
  tagline text not null,
  description text not null,
  average_nightly_inr integer not null check (average_nightly_inr > 0),
  best_season text not null,
  highlights text[] not null default '{}',
  is_demo_data boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint chk_destinations_slug_format check (slug ~ '^[a-z0-9-]+$')
);

drop trigger if exists trg_destinations_updated_at on public.destinations;
create trigger trg_destinations_updated_at
  before update on public.destinations
  for each row execute function public.set_updated_at();

/* 2. User Profiles (1:1 with Supabase auth.users) */
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text,
  phone text,
  preferred_city text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

/* Automatically provision a profile row when a new Supabase Auth user signs up */
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke all on function public.handle_new_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

/* 3. Properties (12 initial Indian demonstration stays) */
create table if not exists public.properties (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  destination_id uuid not null references public.destinations(id) on delete restrict,
  title text not null,
  subtitle text not null,
  city text not null,
  destination_slug text not null,
  neighborhood text not null,
  state text not null,
  category text not null,
  nightly_price_inr integer not null check (nightly_price_inr > 0),
  max_guests integer not null check (max_guests > 0 and max_guests <= 20),
  bedrooms integer not null check (bedrooms >= 0),
  bathrooms integer not null check (bathrooms >= 0),
  rating numeric(3, 2) not null check (rating >= 0 and rating <= 5),
  review_count integer not null default 0 check (review_count >= 0),
  featured boolean not null default false,
  vibe_tags text[] not null default '{}',
  short_description text not null,
  artwork_variant text not null,
  is_published boolean not null default true,
  is_demo_data boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint chk_properties_slug_format check (slug ~ '^[a-z0-9-]+$'),
  constraint chk_properties_category check (
    category in (
      'Heritage Haveli',
      'Estate Cottage',
      'Coastal Villa',
      'Boutique Loft',
      'Garden Retreat',
      'Sea-View Studio'
    )
  )
);

drop trigger if exists trg_properties_updated_at on public.properties;
create trigger trg_properties_updated_at
  before update on public.properties
  for each row execute function public.set_updated_at();

create index if not exists idx_properties_destination_id on public.properties (destination_id);
create index if not exists idx_properties_destination_slug on public.properties (destination_slug);
create index if not exists idx_properties_city on public.properties (city);
create index if not exists idx_properties_category on public.properties (category);
create index if not exists idx_properties_nightly_price on public.properties (nightly_price_inr);
create index if not exists idx_properties_rating on public.properties (rating desc);
create index if not exists idx_properties_published_featured on public.properties (is_published, featured desc);

/* 4. Amenities (normalized catalogue) */
create table if not exists public.amenities (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null unique,
  filter_group text,
  created_at timestamptz not null default now()
);

create index if not exists idx_amenities_filter_group on public.amenities (filter_group);

/* 5. Property <-> Amenity Join Table */
create table if not exists public.property_amenities (
  property_id uuid not null references public.properties(id) on delete cascade,
  amenity_id uuid not null references public.amenities(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (property_id, amenity_id)
);

create index if not exists idx_property_amenities_amenity_id on public.property_amenities (amenity_id);

/* 6. Wishlists (persisted per authenticated user) */
create table if not exists public.wishlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  property_id uuid not null references public.properties(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint uq_wishlists_user_property unique (user_id, property_id)
);

create index if not exists idx_wishlists_user_id on public.wishlists (user_id);
create index if not exists idx_wishlists_property_id on public.wishlists (property_id);

/* 7. Bookings (schema-ready demo/future booking estimates per user) */
create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  property_id uuid not null references public.properties(id) on delete restrict,
  check_in date not null,
  check_out date not null,
  guests integer not null check (guests > 0 and guests <= 20),
  nightly_rate_inr integer not null check (nightly_rate_inr > 0),
  total_estimate_inr integer not null check (total_estimate_inr > 0),
  status text not null default 'draft_estimate',
  is_demo_booking boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint chk_bookings_dates check (check_out > check_in),
  constraint chk_bookings_status check (
    status in ('draft_estimate', 'pending_demo', 'cancelled')
  )
);

drop trigger if exists trg_bookings_updated_at on public.bookings;
create trigger trg_bookings_updated_at
  before update on public.bookings
  for each row execute function public.set_updated_at();

/* Prevent client-side tampering with booking ownership, pricing, or demo flags */
create or replace function public.enforce_booking_update_invariants()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.user_id <> old.user_id then
    raise exception 'Cannot reassign booking ownership';
  end if;
  if new.property_id <> old.property_id then
    raise exception 'Cannot change property on an existing booking';
  end if;
  if new.nightly_rate_inr <> old.nightly_rate_inr
     or new.total_estimate_inr <> old.total_estimate_inr
     or new.is_demo_booking <> old.is_demo_booking then
    raise exception 'Cannot mutate booking tariff or demo flag directly';
  end if;
  if old.status = 'cancelled' and new.status <> 'cancelled' then
    raise exception 'Cannot reopen a cancelled booking';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_bookings_enforce_invariants on public.bookings;
create trigger trg_bookings_enforce_invariants
  before update on public.bookings
  for each row execute function public.enforce_booking_update_invariants();

create index if not exists idx_bookings_user_id on public.bookings (user_id);
create index if not exists idx_bookings_property_id on public.bookings (property_id);
