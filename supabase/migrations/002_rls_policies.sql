/* StayFinder AI - Phase 4.1 Row Level Security (RLS) & Least-Privilege Grants */
/* Public browsing for published properties/destinations/amenities; user-isolated profiles, wishlists, and bookings. */

alter table public.destinations enable row level security;
alter table public.profiles enable row level security;
alter table public.properties enable row level security;
alter table public.amenities enable row level security;
alter table public.property_amenities enable row level security;
alter table public.wishlists enable row level security;
alter table public.bookings enable row level security;

/* Least-privilege table grants (remove default broad anon/authenticated write grants) */
revoke all on public.destinations from anon, authenticated;
revoke all on public.properties from anon, authenticated;
revoke all on public.amenities from anon, authenticated;
revoke all on public.property_amenities from anon, authenticated;
revoke all on public.profiles from anon, authenticated;
revoke all on public.wishlists from anon, authenticated;
revoke all on public.bookings from anon, authenticated;

grant select on public.destinations to anon, authenticated;
grant select on public.properties to anon, authenticated;
grant select on public.amenities to anon, authenticated;
grant select on public.property_amenities to anon, authenticated;

grant select, insert, update on public.profiles to authenticated;
grant select, insert, delete on public.wishlists to authenticated;
grant select, insert, update, delete on public.bookings to authenticated;

/* Public catalogue read policies (anon + authenticated) */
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

/* Profiles: users may only read, create, and update their own profile */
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

/* Wishlists: users may only read, add published properties to, and remove their own saved items */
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
  with check (
    auth.uid() = user_id
    and exists (
      select 1
      from public.properties p
      where p.id = wishlists.property_id
        and p.is_published = true
    )
  );

drop policy if exists "Users can remove from own wishlist" on public.wishlists;
create policy "Users can remove from own wishlist"
  on public.wishlists
  for delete
  to authenticated
  using (auth.uid() = user_id);

/* Bookings: users may only read, create demo bookings for published stays, cancel/update, or delete their own */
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
  with check (
    auth.uid() = user_id
    and is_demo_booking = true
    and status in ('draft_estimate', 'pending_demo')
    and exists (
      select 1
      from public.properties p
      where p.id = bookings.property_id
        and p.is_published = true
    )
  );

drop policy if exists "Users can update own bookings" on public.bookings;
create policy "Users can update own bookings"
  on public.bookings
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and is_demo_booking = true
    and status in ('draft_estimate', 'pending_demo', 'cancelled')
  );

drop policy if exists "Users can delete own bookings" on public.bookings;
create policy "Users can delete own bookings"
  on public.bookings
  for delete
  to authenticated
  using (auth.uid() = user_id);
