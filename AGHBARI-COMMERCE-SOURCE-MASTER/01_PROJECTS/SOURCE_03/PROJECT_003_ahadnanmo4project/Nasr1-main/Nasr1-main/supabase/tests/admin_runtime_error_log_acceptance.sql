-- PostgreSQL 17 acceptance for the persistent tenant-scoped runtime error log.
-- Only disposable local fixtures are created; this script never connects to Supabase hosted projects.
\set ON_ERROR_STOP on

DO $version_guard$
BEGIN
  IF pg_catalog.current_setting('server_version_num')::integer < 170000
     OR pg_catalog.current_setting('server_version_num')::integer >= 180000 THEN
    RAISE EXCEPTION 'This acceptance requires PostgreSQL 17.';
  END IF;
END
$version_guard$;

CREATE SCHEMA IF NOT EXISTS auth;
DO $roles$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='anon') THEN CREATE ROLE anon NOLOGIN; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='authenticated') THEN CREATE ROLE authenticated NOLOGIN; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN CREATE ROLE service_role NOLOGIN; END IF;
END
$roles$;

CREATE TABLE public.organizations (
  id uuid PRIMARY KEY,
  is_active boolean NOT NULL DEFAULT true
);
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY,
  auth_user_id uuid NOT NULL UNIQUE,
  organization_id uuid NOT NULL REFERENCES public.organizations(id),
  is_active boolean NOT NULL DEFAULT true
);
CREATE TABLE public.user_roles (
  profile_id uuid NOT NULL REFERENCES public.profiles(id),
  role text NOT NULL,
  PRIMARY KEY (profile_id, role)
);

CREATE OR REPLACE FUNCTION auth.uid()
RETURNS uuid
LANGUAGE sql STABLE
AS $function$
  SELECT nullif(pg_catalog.current_setting('request.jwt.claim.sub', true), '')::uuid
$function$;
CREATE OR REPLACE FUNCTION public.current_profile_id()
RETURNS uuid
LANGUAGE sql STABLE
AS $function$
  SELECT nullif(pg_catalog.current_setting('app.profile_id', true), '')::uuid
$function$;
CREATE OR REPLACE FUNCTION public.current_auth_session_id()
RETURNS uuid
LANGUAGE sql STABLE
AS $function$
  SELECT nullif(pg_catalog.current_setting('app.session_id', true), '')::uuid
$function$;

\ir ../migrations/20261208010000_admin_runtime_error_log.sql

INSERT INTO public.organizations (id) VALUES
  ('20000000-0000-4000-8000-000000000001'),
  ('20000000-0000-4000-8000-000000000002');
INSERT INTO public.profiles (id, auth_user_id, organization_id) VALUES
  ('30000000-0000-4000-8000-000000000001','40000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000001'),
  ('30000000-0000-4000-8000-000000000002','40000000-0000-4000-8000-000000000002','20000000-0000-4000-8000-000000000001'),
  ('30000000-0000-4000-8000-000000000003','40000000-0000-4000-8000-000000000003','20000000-0000-4000-8000-000000000002');
INSERT INTO public.user_roles(profile_id, role) VALUES
  ('30000000-0000-4000-8000-000000000001','admin'),
  ('30000000-0000-4000-8000-000000000002','staff'),
  ('30000000-0000-4000-8000-000000000003','manager');

BEGIN;
SET LOCAL ROLE authenticated;
SELECT pg_catalog.set_config('request.jwt.claim.sub','40000000-0000-4000-8000-000000000001',true);
SELECT pg_catalog.set_config('app.profile_id','30000000-0000-4000-8000-000000000001',true);
SELECT pg_catalog.set_config('app.session_id','50000000-0000-4000-8000-000000000001',true);

DO $admin_ingestion_and_idempotency$
DECLARE
  v_result jsonb;
  v_page jsonb;
  v_i integer;
BEGIN
  v_result := public.record_admin_runtime_error_event(
    '60000000-0000-4000-8000-000000000001','Error','storefront.checkout',500
  );
  IF v_result->>'accepted' <> 'true' OR v_result->>'inserted' <> 'true' THEN
    RAISE EXCEPTION 'first diagnostic event was not inserted: %', v_result;
  END IF;

  v_result := public.record_admin_runtime_error_event(
    '60000000-0000-4000-8000-000000000001','Error','storefront.checkout',500
  );
  IF v_result->>'accepted' <> 'true' OR v_result->>'inserted' <> 'false'
     OR v_result->>'reason' <> 'DUPLICATE' THEN
    RAISE EXCEPTION 'duplicate event key was not idempotent: %', v_result;
  END IF;

  FOR v_i IN 1..59 LOOP
    PERFORM public.record_admin_runtime_error_event(
      pg_catalog.gen_random_uuid(),'TypeError','admin.catalog',503
    );
  END LOOP;

  v_result := public.record_admin_runtime_error_event(
    pg_catalog.gen_random_uuid(),'TypeError','admin.catalog',503
  );
  IF v_result->>'accepted' <> 'false' OR v_result->>'reason' <> 'RATE_LIMITED' THEN
    RAISE EXCEPTION 'per-profile diagnostic rate limit was not enforced: %', v_result;
  END IF;

  v_page := public.list_admin_runtime_error_events(50,0,NULL);
  IF (v_page->>'total')::integer <> 60
     OR jsonb_array_length(v_page->'items') <> 50
     OR v_page->>'limit' <> '50'
     OR v_page->>'offset' <> '0' THEN
    RAISE EXCEPTION 'admin list paging/count failed: %', v_page;
  END IF;
  IF (v_page->'items'->0) ? 'message'
     OR (v_page->'items'->0) ? 'stack'
     OR (v_page->'items'->0) ? 'actor_profile_id' THEN
    RAISE EXCEPTION 'sensitive or non-allowlisted fields leaked from the read model: %', v_page->'items'->0;
  END IF;

  v_page := public.list_admin_runtime_error_events(50,0,'TypeError');
  IF (v_page->>'total')::integer <> 59 THEN
    RAISE EXCEPTION 'error type filter returned an incorrect count: %', v_page;
  END IF;
END
$admin_ingestion_and_idempotency$;

DO $direct_table_access_is_denied$
BEGIN
  BEGIN
    EXECUTE 'SELECT count(*) FROM public.admin_runtime_error_events';
    RAISE EXCEPTION 'authenticated role unexpectedly read the table directly';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;
END
$direct_table_access_is_denied$;

-- The same administrator role in another organization must receive an empty tenant projection.
SELECT pg_catalog.set_config('request.jwt.claim.sub','40000000-0000-4000-8000-000000000003',true);
SELECT pg_catalog.set_config('app.profile_id','30000000-0000-4000-8000-000000000003',true);
DO $cross_tenant_read_is_empty$
DECLARE v_page jsonb;
BEGIN
  v_page := public.list_admin_runtime_error_events(50,0,NULL);
  IF (v_page->>'total')::integer <> 0 OR jsonb_array_length(v_page->'items') <> 0 THEN
    RAISE EXCEPTION 'cross-tenant runtime error rows were visible: %', v_page;
  END IF;
END
$cross_tenant_read_is_empty$;

-- Staff may report an event but cannot read the organization-wide log.
SELECT pg_catalog.set_config('request.jwt.claim.sub','40000000-0000-4000-8000-000000000002',true);
SELECT pg_catalog.set_config('app.profile_id','30000000-0000-4000-8000-000000000002',true);
DO $staff_read_is_denied$
BEGIN
  BEGIN
    PERFORM public.list_admin_runtime_error_events(50,0,NULL);
    RAISE EXCEPTION 'staff unexpectedly read the runtime error log';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;
END
$staff_read_is_denied$;
COMMIT;

DO $events_are_immutable$
BEGIN
  BEGIN
    UPDATE public.admin_runtime_error_events
       SET error_name = 'TypeError'
     WHERE event_key = '60000000-0000-4000-8000-000000000001';
    RAISE EXCEPTION 'runtime error event unexpectedly changed';
  EXCEPTION WHEN SQLSTATE '55000' THEN
    NULL;
  END;
END
$events_are_immutable$;

SELECT 'PASS: PostgreSQL 17 runtime-error persistence, tenant scope, admin/manager reads, redaction, append-only, idempotency, rate-limit and paging' AS result;
