-- StayFinder AI — Phase 4.1 Row Level Security (RLS) Policies
-- Ensures public browsing of published properties/destinations/amenities while
-- strictly isolating profiles, wishlists, and bookings to their owning user.

alter table public.destinations enable row level security;
alter table public.profiles enable row level security;
alter table public.properties enable row level security;
alter table public.amenities enable row level security;
alter table public.property_amenities enable row level security;
alter table public.wishlists enable row level security;
alter table public.bookings enable row level security;

-- Public catalogue read policies (anon + authenticated)
drop policy if exists "Public can view destinations" on public.destinations;
create policy "Public can view destinations"
  on public.destinations
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Public can view published properties" on public.properties;
create policy "Public can view published properties"
  on public.properties
  for select
  to anon, authenticated
  using (is_published = true);

drop policy if exists "Public can view amenities" on public.amenities;
create policy "Public can view amenities"
  on public.amenities
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Public can view amenities of published properties" on public.property_amenities;
create policy "Public can view amenities of published properties"
  on public.property_amenities
  for select
  to anon, authenticated
  using (
    exists (
      select 1
      from public.properties p
      where p.id = property_amenities.property_id
        and p.is_published = true
    )
  );

-- Profiles: users may only read, create, and update their own profile
drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile"
  on public.profiles
  for select
  to authenticated
  using (auth.uid() = id);

drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile"
  on public.profiles
  for insert
  to authenticated
  with check (auth.uid() = id);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles
  for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Wishlists: users may only read, add, and remove their own saved items
drop policy if exists "Users can view own wishlist" on public.wishlists;
create policy "Users can view own wishlist"
  on public.wishlists
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can add to own wishlist" on public.wishlists;
create policy "Users can add to own wishlist"
  on public.wishlists
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can remove from own wishlist" on public.wishlists;
create policy "Users can remove from own wishlist"
  on public.wishlists
  for delete
  to authenticated
  using (auth.uid() = user_id);

-- Bookings: users may only read, create, update, and cancel their own bookings
drop policy if exists "Users can view own bookings" on public.bookings;
create policy "Users can view own bookings"
  on public.bookings
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can create own bookings" on public.bookings;
create policy "Users can create own bookings"
  on public.bookings
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own bookings" on public.bookings;
create policy "Users can update own bookings"
  on public.bookings
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own bookings" on public.bookings;
create policy "Users can delete own bookings"
  on public.bookings
  for delete
  to authenticated
  using (auth.uid() = user_id);
