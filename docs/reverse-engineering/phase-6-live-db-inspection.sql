-- =============================================================================
-- StayFinder AI — Phase 6 Live Database Catalog Inspection (READ-ONLY)
-- Target: Supabase PostgreSQL SQL Editor
-- Safety: Contains ONLY read-only SELECT queries against information_schema
--         and pg_catalog. Zero DDL, zero DML, zero test users or rows.
-- Note:   In Supabase SQL Editor, highlight and run queries 1-10 individually,
--         OR run Query 11 at the bottom to retrieve all 10 checks in one JSON view.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Booking table columns, data types, nullability, and defaults
-- -----------------------------------------------------------------------------
select
  ordinal_position,
  column_name,
  data_type,
  udt_name,
  is_nullable,
  column_default
from information_schema.columns
where table_schema = 'public'
  and table_name = 'bookings'
order by ordinal_position;

-- -----------------------------------------------------------------------------
-- 2. Booking constraints (CHECK, UNIQUE, FOREIGN KEY, PRIMARY KEY) via pg_constraint
-- -----------------------------------------------------------------------------
select
  c.conname as constraint_name,
  case c.contype
    when 'p' then 'PRIMARY KEY'
    when 'f' then 'FOREIGN KEY'
    when 'u' then 'UNIQUE'
    when 'c' then 'CHECK'
    else c.contype::text
  end as constraint_type,
  pg_get_constraintdef(c.oid, true) as definition,
  c.convalidated as is_validated
from pg_constraint c
join pg_class t on t.oid = c.conrelid
join pg_namespace n on n.oid = t.relnamespace
where n.nspname = 'public'
  and t.relname = 'bookings'
order by c.contype, c.conname;

-- -----------------------------------------------------------------------------
-- 3. All indexes on public.bookings via pg_indexes
-- -----------------------------------------------------------------------------
select
  indexname,
  indexdef
from pg_indexes
where schemaname = 'public'
  and tablename = 'bookings'
order by indexname;

-- -----------------------------------------------------------------------------
-- 4. Partial unique index details (especially uq_bookings_user_idempotency
--    and uq_bookings_reference) via pg_index + pg_class
-- -----------------------------------------------------------------------------
select
  idx.relname as index_name,
  i.indisunique as is_unique,
  i.indisvalid as is_valid,
  i.indisready as is_ready,
  pg_get_expr(i.indpred, i.indrelid, true) as partial_predicate,
  pg_get_indexdef(idx.oid) as full_index_definition
from pg_index i
join pg_class tbl on tbl.oid = i.indrelid
join pg_namespace n on n.oid = tbl.relnamespace
join pg_class idx on idx.oid = i.indexrelid
where n.nspname = 'public'
  and tbl.relname = 'bookings'
order by idx.relname;

-- -----------------------------------------------------------------------------
-- 5. Booking & Auth trigger attachments via pg_trigger
-- -----------------------------------------------------------------------------
select
  n.nspname as table_schema,
  t.relname as table_name,
  trg.tgname as trigger_name,
  case trg.tgenabled
    when 'O' then 'ENABLED'
    when 'D' then 'DISABLED'
    when 'R' then 'REPLICA'
    when 'A' then 'ALWAYS'
    else trg.tgenabled::text
  end as trigger_state,
  pg_get_triggerdef(trg.oid, true) as trigger_definition
from pg_trigger trg
join pg_class t on t.oid = trg.tgrelid
join pg_namespace n on n.oid = t.relnamespace
where not trg.tgisinternal
  and (
    (n.nspname = 'public' and t.relname = 'bookings')
    or (n.nspname = 'auth' and t.relname = 'users')
  )
order by n.nspname, t.relname, trg.tgname;

-- -----------------------------------------------------------------------------
-- 6. Trigger function definitions via pg_proc and pg_get_functiondef
-- -----------------------------------------------------------------------------
select
  n.nspname as schema_name,
  p.proname as function_name,
  pg_get_functiondef(p.oid) as function_definition
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.proname in (
    'set_updated_at',
    'handle_new_user',
    'enforce_booking_insert_invariants',
    'enforce_booking_update_invariants'
  )
order by p.proname;

-- -----------------------------------------------------------------------------
-- 7. Function security properties (owner, prosecdef, proconfig / search_path)
-- -----------------------------------------------------------------------------
select
  n.nspname as schema_name,
  p.proname as function_name,
  pg_get_userbyid(p.proowner) as owner_role,
  p.prosecdef as is_security_definer,
  case
    when p.prosecdef then 'SECURITY DEFINER'
    else 'SECURITY INVOKER'
  end as security_mode,
  p.proconfig as function_config
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.proname in (
    'set_updated_at',
    'handle_new_user',
    'enforce_booking_insert_invariants',
    'enforce_booking_update_invariants'
  )
order by p.proname;

-- -----------------------------------------------------------------------------
-- 8. Function EXECUTE privileges for PUBLIC, anon, authenticated, service_role
-- -----------------------------------------------------------------------------
select
  p.proname as function_name,
  has_function_privilege('public', p.oid, 'EXECUTE') as public_can_execute,
  has_function_privilege('anon', p.oid, 'EXECUTE') as anon_can_execute,
  has_function_privilege('authenticated', p.oid, 'EXECUTE') as authenticated_can_execute,
  has_function_privilege('service_role', p.oid, 'EXECUTE') as service_role_can_execute
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.proname in (
    'set_updated_at',
    'handle_new_user',
    'enforce_booking_insert_invariants',
    'enforce_booking_update_invariants'
  )
order by p.proname;

-- -----------------------------------------------------------------------------
-- 9a. RLS enablement across all 7 application tables via pg_class
-- -----------------------------------------------------------------------------
select
  c.relname as table_name,
  pg_get_userbyid(c.relowner) as table_owner,
  c.relrowsecurity as rls_enabled,
  c.relforcerowsecurity as rls_forced
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relname in (
    'destinations',
    'properties',
    'amenities',
    'property_amenities',
    'profiles',
    'wishlists',
    'bookings'
  )
order by c.relname;

-- -----------------------------------------------------------------------------
-- 9b. RLS policies across all 7 tables via pg_policies + pg_roles
-- -----------------------------------------------------------------------------
select
  pol.tablename as table_name,
  pol.policyname as policy_name,
  pol.permissive,
  pol.cmd as command,
  coalesce(array_agg(r.rolname order by r.rolname) filter (where r.rolname is not null), '{}') as matched_roles,
  pol.roles as raw_policy_roles,
  pol.qual as using_expression,
  pol.with_check as with_check_expression
from pg_policies pol
left join pg_roles r on r.rolname = any(pol.roles)
where pol.schemaname = 'public'
  and pol.tablename in (
    'destinations',
    'properties',
    'amenities',
    'property_amenities',
    'profiles',
    'wishlists',
    'bookings'
  )
group by
  pol.tablename,
  pol.policyname,
  pol.permissive,
  pol.cmd,
  pol.roles,
  pol.qual,
  pol.with_check
order by pol.tablename, pol.cmd, pol.policyname;

-- -----------------------------------------------------------------------------
-- 10. Table grants for PUBLIC, anon, authenticated, and service_role
-- -----------------------------------------------------------------------------
select
  table_name,
  grantee,
  string_agg(privilege_type, ', ' order by privilege_type) as granted_privileges
from information_schema.role_table_grants
where table_schema = 'public'
  and table_name in (
    'destinations',
    'properties',
    'amenities',
    'property_amenities',
    'profiles',
    'wishlists',
    'bookings'
  )
  and grantee in ('PUBLIC', 'anon', 'authenticated', 'service_role')
group by table_name, grantee
order by table_name, grantee;

-- -----------------------------------------------------------------------------
-- 11. OPTIONAL SINGLE-RUN COMBINED INSPECTION (returns all 10 checks as 1 JSON row)
-- -----------------------------------------------------------------------------
select jsonb_pretty(
  jsonb_build_object(
    '1_bookings_columns', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'ordinal', ordinal_position,
        'column', column_name,
        'type', data_type,
        'nullable', is_nullable,
        'default', column_default
      ) order by ordinal_position), '[]'::jsonb)
      from information_schema.columns
      where table_schema = 'public' and table_name = 'bookings'
    ),
    '2_bookings_constraints', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'name', c.conname,
        'type', c.contype,
        'validated', c.convalidated,
        'definition', pg_get_constraintdef(c.oid, true)
      ) order by c.contype, c.conname), '[]'::jsonb)
      from pg_constraint c
      join pg_class t on t.oid = c.conrelid
      join pg_namespace n on n.oid = t.relnamespace
      where n.nspname = 'public' and t.relname = 'bookings'
    ),
    '3_4_bookings_indexes', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'name', idx.relname,
        'unique', i.indisunique,
        'valid', i.indisvalid,
        'predicate', pg_get_expr(i.indpred, i.indrelid, true),
        'definition', pg_get_indexdef(idx.oid)
      ) order by idx.relname), '[]'::jsonb)
      from pg_index i
      join pg_class tbl on tbl.oid = i.indrelid
      join pg_namespace n on n.oid = tbl.relnamespace
      join pg_class idx on idx.oid = i.indexrelid
      where n.nspname = 'public' and tbl.relname = 'bookings'
    ),
    '5_triggers', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'schema', n.nspname,
        'table', t.relname,
        'trigger', trg.tgname,
        'state', trg.tgenabled,
        'definition', pg_get_triggerdef(trg.oid, true)
      ) order by n.nspname, t.relname, trg.tgname), '[]'::jsonb)
      from pg_trigger trg
      join pg_class t on t.oid = trg.tgrelid
      join pg_namespace n on n.oid = t.relnamespace
      where not trg.tgisinternal
        and (
          (n.nspname = 'public' and t.relname = 'bookings')
          or (n.nspname = 'auth' and t.relname = 'users')
        )
    ),
    '6_7_8_functions', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'name', p.proname,
        'owner', pg_get_userbyid(p.proowner),
        'prosecdef', p.prosecdef,
        'proconfig', p.proconfig,
        'public_exec', has_function_privilege('public', p.oid, 'EXECUTE'),
        'anon_exec', has_function_privilege('anon', p.oid, 'EXECUTE'),
        'auth_exec', has_function_privilege('authenticated', p.oid, 'EXECUTE'),
        'service_exec', has_function_privilege('service_role', p.oid, 'EXECUTE'),
        'definition', pg_get_functiondef(p.oid)
      ) order by p.proname), '[]'::jsonb)
      from pg_proc p
      join pg_namespace n on n.oid = p.pronamespace
      where n.nspname = 'public'
        and p.proname in (
          'set_updated_at',
          'handle_new_user',
          'enforce_booking_insert_invariants',
          'enforce_booking_update_invariants'
        )
    ),
    '9a_rls_tables', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'table', c.relname,
        'owner', pg_get_userbyid(c.relowner),
        'rls_enabled', c.relrowsecurity,
        'rls_forced', c.relforcerowsecurity
      ) order by c.relname), '[]'::jsonb)
      from pg_class c
      join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public'
        and c.relname in (
          'destinations', 'properties', 'amenities', 'property_amenities',
          'profiles', 'wishlists', 'bookings'
        )
    ),
    '9b_rls_policies', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'table', tablename,
        'policy', policyname,
        'permissive', permissive,
        'cmd', cmd,
        'roles', roles,
        'using', qual,
        'with_check', with_check
      ) order by tablename, cmd, policyname), '[]'::jsonb)
      from pg_policies
      where schemaname = 'public'
        and tablename in (
          'destinations', 'properties', 'amenities', 'property_amenities',
          'profiles', 'wishlists', 'bookings'
        )
    ),
    '10_table_grants', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'table', g.table_name,
        'grantee', g.grantee,
        'privileges', g.privileges
      ) order by g.table_name, g.grantee), '[]'::jsonb)
      from (
        select
          table_name,
          grantee,
          string_agg(privilege_type, ', ' order by privilege_type) as privileges
        from information_schema.role_table_grants
        where table_schema = 'public'
          and table_name in (
            'destinations', 'properties', 'amenities', 'property_amenities',
            'profiles', 'wishlists', 'bookings'
          )
          and grantee in ('PUBLIC', 'anon', 'authenticated', 'service_role')
        group by table_name, grantee
      ) g
    )
  )
) as stayfinder_live_catalog_audit;
