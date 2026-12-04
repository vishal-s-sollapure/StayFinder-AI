/* StayFinder AI - Phase 6.8 Minimal Database Security Hardening Migration */
/* Additive & non-destructive migration on top of 001, 002, 003, and 004. */
/* Addresses direct PostgREST insert tariff/date checks, immutable cancelled_at & status transitions,
   removal of direct client DELETE on bookings, and trigger function EXECUTE privilege hygiene. */

/* 1. Harden INSERT invariants: enforce property nightly rate, UTC non-past check-in, <=60 nights,
      server-consistent INR totals, and NULL initial cancelled_at */
create or replace function public.enforce_booking_insert_invariants()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  v_is_published boolean;
  v_max_guests integer;
  v_nightly_price_inr integer;
  v_today_utc date := (now() at time zone 'UTC')::date;
  v_nights integer;
  v_expected_subtotal bigint;
  v_expected_prep_fee constant bigint := 650;
  v_expected_service_fee bigint;
  v_expected_gst bigint;
  v_expected_total bigint;
begin
  if new.is_demo_booking is distinct from true then
    raise exception 'Only simulated demo bookings (is_demo_booking = true) are permitted';
  end if;

  if new.status not in ('confirmed_demo', 'draft_estimate', 'pending_demo') then
    raise exception 'Invalid initial booking status: %', new.status;
  end if;

  if new.check_in is null or new.check_out is null then
    raise exception 'Check-in and check-out dates are required';
  end if;

  if new.check_in < v_today_utc then
    raise exception 'Check-in date cannot be in the past';
  end if;

  if new.check_out <= new.check_in then
    raise exception 'Check-out date must be after check-in date';
  end if;

  v_nights := (new.check_out - new.check_in);
  if v_nights > 60 then
    raise exception 'Simulated bookings support up to 60 nights per stay';
  end if;

  select p.is_published, p.max_guests, p.nightly_price_inr
    into v_is_published, v_max_guests, v_nightly_price_inr
    from public.properties p
   where p.id = new.property_id;

  if not found or v_is_published is distinct from true then
    raise exception 'Bookings are only permitted for published properties';
  end if;

  if new.guests is null or new.guests < 1 or new.guests > v_max_guests then
    raise exception 'Guest count (%) must be between 1 and property capacity (%)', new.guests, v_max_guests;
  end if;

  if new.nightly_rate_inr is null or new.nightly_rate_inr <> v_nightly_price_inr then
    raise exception 'Nightly tariff (%) must match published stay tariff (%)', new.nightly_rate_inr, v_nightly_price_inr;
  end if;

  if new.nights is null then
    new.nights := v_nights;
  elsif new.nights <> v_nights then
    raise exception 'Night count (%) does not match check-in and check-out dates (%)', new.nights, v_nights;
  end if;

  v_expected_subtotal := v_nightly_price_inr::bigint * v_nights::bigint;
  v_expected_service_fee := round(v_expected_subtotal::numeric * 0.08)::bigint;
  v_expected_gst := round(v_expected_subtotal::numeric * 0.12)::bigint;
  v_expected_total := v_expected_subtotal + v_expected_prep_fee + v_expected_service_fee + v_expected_gst;

  if new.subtotal_inr is not null and new.subtotal_inr::bigint <> v_expected_subtotal then
    raise exception 'Subtotal (%) does not match nightly rate * nights (%)', new.subtotal_inr, v_expected_subtotal;
  end if;

  if new.preparation_fee_inr is not null and new.preparation_fee_inr::bigint <> v_expected_prep_fee then
    raise exception 'Preparation fee must equal % INR', v_expected_prep_fee;
  end if;

  if new.service_fee_inr is not null and new.service_fee_inr::bigint <> v_expected_service_fee then
    raise exception 'Service fee (%) does not match expected fee (%)', new.service_fee_inr, v_expected_service_fee;
  end if;

  if new.estimated_gst_inr is not null and new.estimated_gst_inr::bigint <> v_expected_gst then
    raise exception 'Estimated GST (%) does not match expected tax (%)', new.estimated_gst_inr, v_expected_gst;
  end if;

  if new.total_estimate_inr is null or new.total_estimate_inr::bigint <> v_expected_total then
    raise exception 'Total estimate (%) does not match authoritative INR breakdown (%)', new.total_estimate_inr, v_expected_total;
  end if;

  new.cancelled_at := null;
  return new;
end;
$$;

/* 2. Harden UPDATE invariants: forbid backward status downgrades and prevent cancelled_at spoofing or clearing */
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
  if new.booking_reference is distinct from old.booking_reference
     or new.idempotency_key is distinct from old.idempotency_key then
    raise exception 'Cannot mutate booking reference or idempotency key';
  end if;
  if new.check_in <> old.check_in
     or new.check_out <> old.check_out
     or new.guests <> old.guests
     or new.nights is distinct from old.nights then
    raise exception 'Cannot mutate booking dates, nights, or guest count';
  end if;
  if new.nightly_rate_inr <> old.nightly_rate_inr
     or new.subtotal_inr is distinct from old.subtotal_inr
     or new.preparation_fee_inr is distinct from old.preparation_fee_inr
     or new.service_fee_inr is distinct from old.service_fee_inr
     or new.estimated_gst_inr is distinct from old.estimated_gst_inr
     or new.total_estimate_inr <> old.total_estimate_inr
     or new.is_demo_booking <> old.is_demo_booking then
    raise exception 'Cannot mutate booking tariff, itemized fees, or demo flag';
  end if;
  if new.created_at <> old.created_at then
    raise exception 'Cannot mutate booking creation timestamp';
  end if;

  if old.status = 'cancelled' and new.status <> 'cancelled' then
    raise exception 'Cannot reopen a cancelled booking';
  end if;

  if old.status <> new.status and new.status <> 'cancelled' then
    raise exception 'Invalid booking status transition: % -> %', old.status, new.status;
  end if;

  if old.status <> 'cancelled' and new.status <> 'cancelled'
     and new.cancelled_at is distinct from old.cancelled_at then
    raise exception 'Cannot set cancelled_at on an active booking';
  end if;

  if old.status = 'cancelled' and new.cancelled_at is distinct from old.cancelled_at then
    raise exception 'Cannot mutate cancelled_at timestamp';
  end if;

  if old.status <> 'cancelled' and new.status = 'cancelled' then
    new.cancelled_at := now();
  end if;

  return new;
end;
$$;

/* 3. Tighten UPDATE RLS WITH CHECK to soft-cancellation only & revoke direct client DELETE */
drop policy if exists "Users can update own bookings" on public.bookings;
create policy "Users can update own bookings"
  on public.bookings
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and is_demo_booking = true
    and status = 'cancelled'
  );

drop policy if exists "Users can delete own bookings" on public.bookings;
revoke delete on public.bookings from authenticated;

/* 4. Align trigger function EXECUTE privileges with handle_new_user() least-privilege hygiene */
revoke all on function public.set_updated_at() from public, anon, authenticated;
revoke all on function public.enforce_booking_insert_invariants() from public, anon, authenticated;
revoke all on function public.enforce_booking_update_invariants() from public, anon, authenticated;
