/* StayFinder AI - Phase 6.1 Additive Simulated Booking Workflow Migration */
/* Minimal, additive migration on top of 001, 002, and 003. */
/* Preserves existing bookings rows without dropping or truncating data. */

/* 1. Add snapshot, itemized pricing, reference, and idempotency columns to public.bookings */
alter table public.bookings
  add column if not exists booking_reference text,
  add column if not exists nights integer,
  add column if not exists subtotal_inr integer,
  add column if not exists preparation_fee_inr integer,
  add column if not exists service_fee_inr integer,
  add column if not exists estimated_gst_inr integer,
  add column if not exists idempotency_key text,
  add column if not exists cancelled_at timestamptz;

/* 2. Add non-negative / positive value constraints on new itemized columns */
alter table public.bookings
  drop constraint if exists chk_bookings_nights_positive,
  add constraint chk_bookings_nights_positive check (nights is null or nights > 0);

alter table public.bookings
  drop constraint if exists chk_bookings_subtotal_positive,
  add constraint chk_bookings_subtotal_positive check (subtotal_inr is null or subtotal_inr > 0);

alter table public.bookings
  drop constraint if exists chk_bookings_fees_nonnegative,
  add constraint chk_bookings_fees_nonnegative check (
    (preparation_fee_inr is null or preparation_fee_inr >= 0)
    and (service_fee_inr is null or service_fee_inr >= 0)
    and (estimated_gst_inr is null or estimated_gst_inr >= 0)
  );

/* 3. Expand status check constraint to support confirmed_demo while keeping legacy statuses */
alter table public.bookings
  drop constraint if exists chk_bookings_status,
  add constraint chk_bookings_status check (
    status in ('confirmed_demo', 'draft_estimate', 'pending_demo', 'cancelled')
  );

alter table public.bookings
  alter column status set default 'confirmed_demo';

/* 4. Indexes for booking reference, user history, and idempotent duplicate protection */
create unique index if not exists uq_bookings_reference
  on public.bookings (booking_reference)
  where booking_reference is not null;

create unique index if not exists uq_bookings_user_idempotency
  on public.bookings (user_id, idempotency_key)
  where idempotency_key is not null;

create index if not exists idx_bookings_user_created
  on public.bookings (user_id, created_at desc);

/* 5. Enforce booking integrity on INSERT (published property, guest capacity, demo flag) */
create or replace function public.enforce_booking_insert_invariants()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  v_is_published boolean;
  v_max_guests integer;
begin
  if new.is_demo_booking is distinct from true then
    raise exception 'Only simulated demo bookings (is_demo_booking = true) are permitted';
  end if;

  if new.status not in ('confirmed_demo', 'draft_estimate', 'pending_demo') then
    raise exception 'Invalid initial booking status: %', new.status;
  end if;

  if new.check_out <= new.check_in then
    raise exception 'Check-out date must be after check-in date';
  end if;

  select p.is_published, p.max_guests
    into v_is_published, v_max_guests
    from public.properties p
   where p.id = new.property_id;

  if not found or v_is_published is distinct from true then
    raise exception 'Bookings are only permitted for published properties';
  end if;

  if new.guests > v_max_guests then
    raise exception 'Guest count (%) exceeds property capacity (%)', new.guests, v_max_guests;
  end if;

  if new.nights is null then
    new.nights := (new.check_out - new.check_in);
  end if;

  return new;
end;
$$;

drop trigger if exists trg_bookings_enforce_insert_invariants on public.bookings;
create trigger trg_bookings_enforce_insert_invariants
  before insert on public.bookings
  for each row execute function public.enforce_booking_insert_invariants();

/* 6. Enforce immutable snapshot fields and cancellation rules on UPDATE */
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
  if old.status <> 'cancelled' and new.status = 'cancelled' and new.cancelled_at is null then
    new.cancelled_at := now();
  end if;
  return new;
end;
$$;

drop trigger if exists trg_bookings_enforce_invariants on public.bookings;
create trigger trg_bookings_enforce_invariants
  before update on public.bookings
  for each row execute function public.enforce_booking_update_invariants();

/* 7. Update RLS policies to support confirmed_demo while enforcing ownership */
drop policy if exists "Users can create own bookings" on public.bookings;
create policy "Users can create own bookings"
  on public.bookings
  for insert
  to authenticated
  with check (
    auth.uid() = user_id
    and is_demo_booking = true
    and status in ('confirmed_demo', 'draft_estimate', 'pending_demo')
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
    and status in ('confirmed_demo', 'draft_estimate', 'pending_demo', 'cancelled')
  );
