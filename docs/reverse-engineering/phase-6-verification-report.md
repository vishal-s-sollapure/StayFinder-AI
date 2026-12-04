# Phase 6 — Live Verification Report & Cleanup Evidence

**Project:** StayFinder AI  
**Scope:** Simulated Booking Workflow (`001`–`004`), Live Supabase Catalog Audit, 20-Check Full-Schema Suite, and Real-Browser QA  
**Status:** Verified (`20/20` backend/DB checks passing under `schemaMode: '004-full'`; `0` console/network errors and `0px` horizontal overflow in Chrome QA)

---

## 1. Live PostgreSQL Catalog Audit (`001`–`004` Active State)

Verified via read-only catalog queries in [phase-6-live-db-inspection.sql](file:///c:/Users/VISHAL/OneDrive/Desktop/StayFinder-AI/docs/reverse-engineering/phase-6-live-db-inspection.sql) against the Supabase SQL Editor:

- **Columns & Defaults (`public.bookings` — 20/20):** All 12 initial `001` columns plus all 8 additive `004` columns (`booking_reference`, `nights`, `subtotal_inr`, `preparation_fee_inr`, `service_fee_inr`, `estimated_gst_inr`, `idempotency_key`, `cancelled_at`), with `status` default `'confirmed_demo'::text`.
- **Constraints (`pg_constraint` — 11/11 validated):** `chk_bookings_status`, `chk_bookings_dates`, `chk_bookings_nights_positive`, `chk_bookings_subtotal_positive`, `chk_bookings_fees_nonnegative`, guest/tariff/total checks, and FKs to `auth.users(id)` (`ON DELETE CASCADE`) and `public.properties(id)` (`ON DELETE RESTRICT`).
- **Indexes (`pg_indexes` / `pg_index` — 6/6 valid, 0 duplicates):** `bookings_pkey`, `idx_bookings_property_id`, `idx_bookings_user_id`, `idx_bookings_user_created`, `uq_bookings_reference` (`WHERE booking_reference IS NOT NULL`), and `uq_bookings_user_idempotency` (`ON (user_id, idempotency_key) WHERE idempotency_key IS NOT NULL`).
- **Triggers & Functions (`pg_trigger` / `pg_proc` — 4/4 enabled `"O"`):**
  - `trg_bookings_enforce_insert_invariants` (`BEFORE INSERT` → `enforce_booking_insert_invariants()`)
  - `trg_bookings_enforce_invariants` (`BEFORE UPDATE` → `enforce_booking_update_invariants()`, confirming `004` replaced `003`)
  - `trg_bookings_updated_at` (`BEFORE UPDATE` → `set_updated_at()`)
  - `on_auth_user_created` (`AFTER INSERT` on `auth.users` → `handle_new_user()`)
  - All 4 functions pin `search_path=public`; only `handle_new_user` is `SECURITY DEFINER` with `EXECUTE` revoked from `PUBLIC`, `anon`, and `authenticated`.
- **RLS & Grants (`pg_class`, `pg_policies`, `role_table_grants`):**
  - `rls_enabled = true` on all 7 tables (`destinations`, `properties`, `amenities`, `property_amenities`, `profiles`, `wishlists`, `bookings`).
  - Zero `PUBLIC` table grants.
  - `anon` has `SELECT` only on the 4 public catalogue tables and **zero grants** on `profiles`, `wishlists`, and `bookings` (`42501` confirmed via PostgREST).

---

## 2. 20-Check Full-Schema Live Verification Suite (`20/20 PASS`)

Executed against the live Supabase project (`PORT=5006`, active `schemaMode: '004-full'`):

| # | Check | Result | Verification Summary |
| --- | --- | --- | --- |
| 1 | `confirmed_demo` persisted | **PASS** | Express `201` + direct DB read confirmed `status = 'confirmed_demo'`, `is_demo_booking = true`, `schemaMode = '004-full'`. |
| 2 | `booking_reference` persisted | **PASS** | Stored natively (`SF-DEMO-...`) in `bookings.booking_reference`. |
| 3 | `nights` persisted | **PASS** | Stored natively as `3` in `bookings.nights`. |
| 4 | Itemized INR breakdown persisted | **PASS** | `nightly_rate_inr`, `subtotal_inr`, `preparation_fee_inr`, `service_fee_inr`, `estimated_gst_inr`, `total_estimate_inr` stored natively. |
| 5 | `idempotency_key` persisted | **PASS** | Stored natively in `bookings.idempotency_key`. |
| 6 | `cancelled_at` persisted | **PASS** | Populated as non-null timestamptz upon `PATCH /api/v1/bookings/:id/cancel`. |
| 7 | 5-way concurrent Express idempotency | **PASS** | `1 × 201`, `4 × 200` (`deduplicated: true`), identical `booking.id`, `1` DB row. |
| 8 | Direct Postgres concurrent `INSERT` (`23505`) | **PASS** | 5 parallel `userClient.from('bookings').insert(...)` bypassing Express yielded `1` insert success and `4` PostgreSQL `23505` unique-index errors (`uq_bookings_user_idempotency`). |
| 9 | Sequential duplicate replay | **PASS** | Returned `200`, `deduplicated: true`, original `booking.id`. |
| 10 | Cross-user read blocked | **PASS** | Express `404` on `/bookings/:id`, `0` items on `GET /bookings`, `0` rows via direct `userBClient` RLS query. |
| 11 | Cross-user cancel blocked | **PASS** | Express `404` and `0` rows updated via direct `userBClient`. |
| 12 | Unpublished property rejected | **PASS** | Express `404` and direct `userClient` RLS/trigger error on an isolated `is_published = false` test property. |
| 13 | Guest capacity enforced | **PASS** | Express `400` and DB insert trigger rejection (`exceeds property capacity`). |
| 14 | Immutable fields protected | **PASS** | Direct `UPDATE` attempts on `total_estimate_inr`, `booking_reference`, `check_in`, and `idempotency_key` raised DB trigger exceptions. |
| 15 | Reopening cancelled booking blocked | **PASS** | Express repeat cancel `409`; direct DB `UPDATE` to `confirmed_demo` failed (`Cannot reopen a cancelled booking`). |
| 16 | Legacy `001` (`pending_demo`) readable | **PASS** | Reconstructed deterministic `SF-DEMO-...` reference and INR breakdown via `GET /bookings/:id`. |
| 17 | Legacy `001` (`pending_demo`) cancellable | **PASS** | `PATCH /bookings/:id/cancel` transitioned row to `'cancelled'` and persisted `cancelledAt`. |
| 18 | Anonymous booking access denied | **PASS** | Fresh `anonClient.from('bookings').select('id')` returned PostgreSQL `42501`; unauthenticated Express returned `401`. |
| 19 | Authenticated owner read access | **PASS** | `GET /bookings` and `GET /bookings/:id` succeeded (`200`). |
| 20 | Phase 1–5 regression endpoints | **PASS** | `/health`, `/destinations` (6), `/properties` (12), `/auth/me`, `/wishlist`, `/assistant/suggestions`, `/assistant/query` all returned `200`. |

---

## 3. Data Isolation & Cleanup Evidence

All tests used isolated ephemeral accounts (`phase6.v2.alpha.*@stayfinder.test`, `phase6.v2.beta.*@stayfinder.test`) and one temporary unpublished test property deleted inside `finally` strictly by tracked IDs:

- **Pre-Test Baseline Row Counts:**
  `{"destinations": 6, "properties": 12, "profiles": 1, "wishlists": 3, "bookings": 0}`
- **Post-Cleanup Row Counts:**
  `{"destinations": 6, "properties": 12, "profiles": 1, "wishlists": 3, "bookings": 0}`

Zero existing user profiles, wishlist items, or bookings were altered, and zero test rows remained.

---

## 4. Browser QA & Build Verification Summary

- **Headless Google Chrome QA (1440×900, 768×1024, 390×844):** Verified complete user journeys (`Search → Property Details → Login Redirect → Booking Review → Confirmation + Refresh → My Bookings → Cancellation Dialog + Refresh`), category navigation, mobile filter drawer, wishlist, profile, and AI Stay Assistant with **0px horizontal overflow**, **0 console errors**, **0 uncaught page exceptions**, and **0 failed network requests**.
- **Client Typecheck, Production Build & Bundle Secret Audit:**
  - `npm.cmd --prefix client run typecheck` (`tsc -b --noEmit`): passed (`exit 0`).
  - `npm.cmd --prefix client run build` (`tsc -b && vite build`): passed (`exit 0`).
  - Frontend bundle scan (`client/dist/assets/*.js`): `CLIENT_BUNDLE_CLEAN` (zero server secrets).

---

## 5. Migration `005` Hardening Execution & Live Verification (`12/12 PASS`)

[005_booking_security_hardening.sql](file:///c:/Users/VISHAL/OneDrive/Desktop/StayFinder-AI/supabase/migrations/005_booking_security_hardening.sql) was executed in Supabase SQL Editor (`Success. No rows returned`) and verified via [verify_phase6_005.ts](file:///C:/Users/VISHAL/.gemini/antigravity/brain/39d5dac1-901b-412b-b538-f9acf223df0b/scratch/verify_phase6_005.ts) (`PORT=5007`, **12/12 PASSED, 0/12 FAILED**):

- **Trigger Execution After `REVOKE EXECUTE` (`PASS`):** `confirmed_demo`, `booking_reference`, `nights`, itemized INR fields, `idempotency_key`, and authoritative `cancelled_at` all persist cleanly via Express & DB triggers (`Checks 1–3`).
- **PostgreSQL `23505` Concurrency (`PASS`):** 5 simultaneous direct Supabase `INSERT` calls yielded `1` insert success and `4` `23505` rejections (`Check 4`).
- **Direct PostgREST Forgery & Validation Rejections (`PASS`):** `nightly_rate_inr = 1`, forged `total_estimate_inr`, past `check_in`, and `NULL check_in` all rejected explicitly by `enforce_booking_insert_invariants()` (`Checks 5–7`).
- **Update & Cancellation Hardening (`PASS`):** Downgrading `confirmed_demo` → `pending_demo`, setting `cancelled_at` on active rows, wiping `cancelled_at` on cancelled rows, and reopening cancelled rows all rejected (`Check 8`).
- **`DELETE` Denial (`PASS`):** Direct `authenticated` `DELETE` on `bookings` rejected with PostgreSQL `42501` (`Check 9`).
- **Legacy `001`, Cross-User, Anon & Regression (`PASS`):** Legacy `pending_demo` read/cancel (`Check 10`), anon `42501` / cross-user `404` / unpublished rejection (`Check 11`), and Phase 1–5 APIs (`Check 12`) all passed.
- **Post-Cleanup Row Counts:** Identical to baseline (`{"destinations": 6, "properties": 12, "profiles": 1, "wishlists": 3, "bookings": 0}`).
