/* StayFinder AI - Phase 4.7 Additive Permission & Booking Hardening Migration */
/* Minimal, additive, non-destructive migration to apply on top of 001 & 002. */
/* Preserves all existing tables, seeded data, and legitimate authenticated flows. */

/* 1. Pin search_path on trigger functions and lock down SECURITY DEFINER trigger helper */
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

revoke all on function public.handle_new_user() from public, anon, authenticated;

/* 2. Replace broad default schema privileges with least-privilege table grants */
revoke all on public.destinations from public, anon, authenticated;
revoke all on public.properties from public, anon, authenticated;
revoke all on public.amenities from public, anon, authenticated;
revoke all on public.property_amenities from public, anon, authenticated;
revoke all on public.profiles from public, anon, authenticated;
revoke all on public.wishlists from public, anon, authenticated;
revoke all on public.bookings from public, anon, authenticated;

/* Public catalogue tables: read-only for anon and authenticated visitors */
grant select on public.destinations to anon, authenticated;
grant select on public.properties to anon, authenticated;
grant select on public.amenities to anon, authenticated;
grant select on public.property_amenities to anon, authenticated;

/* User-owned tables: zero privileges for anon; least-privilege for authenticated */
grant select, insert, update on public.profiles to authenticated;
grant select, insert, delete on public.wishlists to authenticated;
grant select, insert, update, delete on public.bookings to authenticated;

/* 3. Harden booking update invariants against price, date, guest, ownership, or status tampering */
create or replace function public.enforce_booking_update_invariants()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.id <> old.id then
    raise exception 'Cannot change booking primary key';
  end if;
  if new.user_id <> old.user_id then
    raise exception 'Cannot reassign booking ownership';
  end if;
  if new.property_id <> old.property_id then
    raise exception 'Cannot change property on an existing booking';
  end if;
  if new.check_in <> old.check_in
     or new.check_out <> old.check_out
     or new.guests <> old.guests then
    raise exception 'Cannot mutate booking dates or guest count directly';
  end if;
  if new.nightly_rate_inr <> old.nightly_rate_inr
     or new.total_estimate_inr <> old.total_estimate_inr
     or new.is_demo_booking <> old.is_demo_booking then
    raise exception 'Cannot mutate booking tariff or demo flag directly';
  end if;
  if new.created_at <> old.created_at then
    raise exception 'Cannot mutate booking creation timestamp';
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

/* 4. Ensure RLS policies enforce published-property and demo-booking checks */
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
