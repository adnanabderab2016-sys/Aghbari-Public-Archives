\set ON_ERROR_STOP on

DO $roles$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='anon') THEN
    EXECUTE 'CREATE ROLE anon NOLOGIN';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='authenticated') THEN
    EXECUTE 'CREATE ROLE authenticated NOLOGIN';
  END IF;
END;
$roles$;

CREATE SCHEMA IF NOT EXISTS auth;
GRANT USAGE ON SCHEMA auth TO authenticated;

CREATE TABLE public.organizations (
  id uuid PRIMARY KEY,
  name text NOT NULL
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

CREATE TABLE public.admin_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id),
  key text NOT NULL,
  value jsonb,
  category text NOT NULL DEFAULT 'general',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id, key)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.admin_settings TO authenticated;

CREATE OR REPLACE FUNCTION auth.uid()
RETURNS uuid
LANGUAGE sql
STABLE
SET search_path = ''
AS $function$
  SELECT nullif(pg_catalog.current_setting('request.jwt.claim.sub', true), '')::uuid;
$function$;

CREATE OR REPLACE FUNCTION public.current_profile_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$
  SELECT p.id
    FROM public.profiles AS p
   WHERE p.auth_user_id = auth.uid()
     AND p.is_active = true
   ORDER BY p.id
   LIMIT 1;
$function$;

CREATE OR REPLACE FUNCTION public.current_organization_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$
  SELECT p.organization_id
    FROM public.profiles AS p
   WHERE p.auth_user_id = auth.uid()
     AND p.is_active = true
   ORDER BY p.id
   LIMIT 1;
$function$;

CREATE OR REPLACE FUNCTION public.is_staff()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$
  SELECT EXISTS (
    SELECT 1
      FROM public.user_roles AS r
     WHERE r.profile_id = public.current_profile_id()
       AND r.role IN ('admin', 'manager', 'staff')
  );
$function$;

ALTER TABLE public.admin_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY staff_all_admin_settings
  ON public.admin_settings
  AS PERMISSIVE
  FOR ALL
  TO authenticated
  USING (public.is_staff())
  WITH CHECK (public.is_staff());

CREATE POLICY tenant_org_scope_admin_settings
  ON public.admin_settings
  AS RESTRICTIVE
  FOR ALL
  TO authenticated
  USING (organization_id = public.current_organization_id())
  WITH CHECK (organization_id = public.current_organization_id());

INSERT INTO public.organizations(id, name) VALUES
  ('11111111-1111-4111-8111-111111111111', 'Integration settings tenant A'),
  ('12121212-1212-4121-8121-121212121212', 'Integration settings tenant B');

INSERT INTO public.profiles(id, auth_user_id, organization_id, is_active) VALUES
  ('22222222-2222-4222-8222-222222222221', '33333333-3333-4333-8333-333333333331', '11111111-1111-4111-8111-111111111111', true),
  ('22222222-2222-4222-8222-222222222222', '33333333-3333-4333-8333-333333333332', '11111111-1111-4111-8111-111111111111', true),
  ('22222222-2222-4222-8222-222222222223', '33333333-3333-4333-8333-333333333333', '11111111-1111-4111-8111-111111111111', true),
  ('22222222-2222-4222-8222-222222222224', '33333333-3333-4333-8333-333333333334', '11111111-1111-4111-8111-111111111111', true),
  ('22222222-2222-4222-8222-222222222225', '33333333-3333-4333-8333-333333333335', '12121212-1212-4121-8121-121212121212', true);

INSERT INTO public.user_roles(profile_id, role) VALUES
  ('22222222-2222-4222-8222-222222222221', 'admin'),
  ('22222222-2222-4222-8222-222222222222', 'manager'),
  ('22222222-2222-4222-8222-222222222223', 'staff'),
  ('22222222-2222-4222-8222-222222222224', 'accountant'),
  ('22222222-2222-4222-8222-222222222225', 'manager');

INSERT INTO public.admin_settings(organization_id, key, value, category)
SELECT
  tenant.id,
  setting.key,
  jsonb_build_object('fixture', true),
  'integrations'
FROM public.organizations AS tenant
CROSS JOIN unnest(ARRAY[
  'onyx_client_key',
  'onyx_app_key',
  'onyx_token',
  'onyx_private_key',
  'whatsapp_meta_access_token',
  'whatsapp_webhook_verify_token'
]::text[]) AS setting(key);

INSERT INTO public.admin_settings(organization_id, key, value, category) VALUES
  ('11111111-1111-4111-8111-111111111111', 'show_price_on_cards', 'true'::jsonb, 'general'),
  ('12121212-1212-4121-8121-121212121212', 'show_price_on_cards', 'false'::jsonb, 'general');

\ir ../migrations/20261207030000_admin_settings_integration_secret_roles.sql

-- Admin: can read and update all six credential keys in its own tenant.
SET ROLE authenticated;
SELECT pg_catalog.set_config('request.jwt.claim.sub', '33333333-3333-4333-8333-333333333331', false);
DO $admin_access$
DECLARE
  v_count integer;
  v_changed integer;
BEGIN
  IF NOT private.can_manage_integration_secrets() THEN
    RAISE EXCEPTION 'admin was not recognized as an integration-secret manager';
  END IF;

  SELECT count(*)::integer INTO v_count
    FROM public.admin_settings
   WHERE key = ANY (ARRAY[
     'onyx_client_key','onyx_app_key','onyx_token','onyx_private_key',
     'whatsapp_meta_access_token','whatsapp_webhook_verify_token'
   ]);
  IF v_count <> 6 THEN RAISE EXCEPTION 'admin could not read all six own-tenant secrets: %', v_count; END IF;

  UPDATE public.admin_settings
     SET value = jsonb_build_object('updated_by', 'admin-fixture'), updated_at = now()
   WHERE key = ANY (ARRAY[
     'onyx_client_key','onyx_app_key','onyx_token','onyx_private_key',
     'whatsapp_meta_access_token','whatsapp_webhook_verify_token'
   ]);
  GET DIAGNOSTICS v_changed = ROW_COUNT;
  IF v_changed <> 6 THEN RAISE EXCEPTION 'admin could not update all six secrets: %', v_changed; END IF;

  INSERT INTO public.admin_settings(organization_id, key, value, category)
  VALUES ('11111111-1111-4111-8111-111111111111', 'whatsapp_meta_access_token', '{"replacement":true}', 'integrations')
  ON CONFLICT (organization_id, key)
  DO UPDATE SET value = excluded.value, updated_at = now();

  GET DIAGNOSTICS v_changed = ROW_COUNT;
  IF v_changed <> 1 THEN RAISE EXCEPTION 'admin secret upsert did not affect exactly one row'; END IF;
END;
$admin_access$;
RESET ROLE;

-- Manager: same permitted credential lifecycle, still limited to its own tenant.
SET ROLE authenticated;
SELECT pg_catalog.set_config('request.jwt.claim.sub', '33333333-3333-4333-8333-333333333332', false);
DO $manager_access$
DECLARE
  v_count integer;
  v_changed integer;
BEGIN
  IF NOT private.can_manage_integration_secrets() THEN
    RAISE EXCEPTION 'manager was not recognized as an integration-secret manager';
  END IF;

  SELECT count(*)::integer INTO v_count
    FROM public.admin_settings
   WHERE key = ANY (ARRAY[
     'onyx_client_key','onyx_app_key','onyx_token','onyx_private_key',
     'whatsapp_meta_access_token','whatsapp_webhook_verify_token'
   ]);
  IF v_count <> 6 THEN RAISE EXCEPTION 'manager could not read all six own-tenant secrets: %', v_count; END IF;

  UPDATE public.admin_settings
     SET value = jsonb_build_object('updated_by', 'manager-fixture'), updated_at = now()
   WHERE key = ANY (ARRAY[
     'onyx_client_key','onyx_app_key','onyx_token','onyx_private_key',
     'whatsapp_meta_access_token','whatsapp_webhook_verify_token'
   ]);
  GET DIAGNOSTICS v_changed = ROW_COUNT;
  IF v_changed <> 6 THEN RAISE EXCEPTION 'manager could not update all six secrets: %', v_changed; END IF;
END;
$manager_access$;
RESET ROLE;

-- Staff: secret reads are absent, and direct INSERT / UPDATE / DELETE are denied.
-- The non-secret settings workflow remains usable for staff inside the same tenant.
SET ROLE authenticated;
SELECT pg_catalog.set_config('request.jwt.claim.sub', '33333333-3333-4333-8333-333333333333', false);
DO $staff_denied$
DECLARE
  v_count integer;
  v_changed integer;
  v_denied boolean;
BEGIN
  IF private.can_manage_integration_secrets() THEN
    RAISE EXCEPTION 'staff unexpectedly passed the integration-secret authorization helper';
  END IF;

  SELECT count(*)::integer INTO v_count
    FROM public.admin_settings
   WHERE key = ANY (ARRAY[
     'onyx_client_key','onyx_app_key','onyx_token','onyx_private_key',
     'whatsapp_meta_access_token','whatsapp_webhook_verify_token'
   ]);
  IF v_count <> 0 THEN RAISE EXCEPTION 'staff read secret rows directly: %', v_count; END IF;

  SELECT count(*)::integer INTO v_count
    FROM public.admin_settings
   WHERE key = 'show_price_on_cards';
  IF v_count <> 1 THEN RAISE EXCEPTION 'staff lost existing non-secret settings read access'; END IF;

  v_denied := false;
  BEGIN
    INSERT INTO public.admin_settings(organization_id, key, value, category)
    VALUES ('11111111-1111-4111-8111-111111111111', 'onyx_client_key', '{"staff_insert":true}', 'integrations');
  EXCEPTION WHEN insufficient_privilege THEN
    v_denied := true;
  END;
  IF NOT v_denied THEN RAISE EXCEPTION 'staff inserted a secret credential row directly'; END IF;

  UPDATE public.admin_settings
     SET value = '{"staff_update":true}'::jsonb
   WHERE key = ANY (ARRAY[
     'onyx_client_key','onyx_app_key','onyx_token','onyx_private_key',
     'whatsapp_meta_access_token','whatsapp_webhook_verify_token'
   ]);
  GET DIAGNOSTICS v_changed = ROW_COUNT;
  IF v_changed <> 0 THEN RAISE EXCEPTION 'staff updated secret credential rows directly: %', v_changed; END IF;

  DELETE FROM public.admin_settings
   WHERE key = ANY (ARRAY[
     'onyx_client_key','onyx_app_key','onyx_token','onyx_private_key',
     'whatsapp_meta_access_token','whatsapp_webhook_verify_token'
   ]);
  GET DIAGNOSTICS v_changed = ROW_COUNT;
  IF v_changed <> 0 THEN RAISE EXCEPTION 'staff deleted secret credential rows directly: %', v_changed; END IF;

  INSERT INTO public.admin_settings(organization_id, key, value, category)
  VALUES ('11111111-1111-4111-8111-111111111111', 'staff_non_secret_setting', '{"allowed":true}', 'integrations')
  ON CONFLICT (organization_id, key)
  DO UPDATE SET value = excluded.value, updated_at = now();
  GET DIAGNOSTICS v_changed = ROW_COUNT;
  IF v_changed <> 1 THEN RAISE EXCEPTION 'staff lost the existing non-secret settings write path'; END IF;
END;
$staff_denied$;
RESET ROLE;

-- Accountant is intentionally not an admin or manager for integration credentials.
SET ROLE authenticated;
SELECT pg_catalog.set_config('request.jwt.claim.sub', '33333333-3333-4333-8333-333333333334', false);
DO $accountant_denied$
DECLARE
  v_count integer;
BEGIN
  IF private.can_manage_integration_secrets() THEN
    RAISE EXCEPTION 'accountant unexpectedly passed the integration-secret authorization helper';
  END IF;
  SELECT count(*)::integer INTO v_count
    FROM public.admin_settings
   WHERE key = 'whatsapp_meta_access_token';
  IF v_count <> 0 THEN RAISE EXCEPTION 'accountant read integration credentials'; END IF;
END;
$accountant_denied$;
RESET ROLE;

-- Cross-tenant: admin A cannot read tenant B secrets even though admin is authorized
-- for its own tenant; manager B can read/update B, but cannot see A.
SET ROLE authenticated;
SELECT pg_catalog.set_config('request.jwt.claim.sub', '33333333-3333-4333-8333-333333333331', false);
DO $cross_tenant_admin$
DECLARE v_count integer;
BEGIN
  SELECT count(*)::integer INTO v_count
    FROM public.admin_settings
   WHERE organization_id = '12121212-1212-4121-8121-121212121212'
     AND key = 'onyx_client_key';
  IF v_count <> 0 THEN RAISE EXCEPTION 'admin read another tenant secret'; END IF;
END;
$cross_tenant_admin$;
RESET ROLE;

SET ROLE authenticated;
SELECT pg_catalog.set_config('request.jwt.claim.sub', '33333333-3333-4333-8333-333333333335', false);
DO $cross_tenant_manager$
DECLARE v_count integer;
BEGIN
  SELECT count(*)::integer INTO v_count
    FROM public.admin_settings
   WHERE key = ANY (ARRAY[
     'onyx_client_key','onyx_app_key','onyx_token','onyx_private_key',
     'whatsapp_meta_access_token','whatsapp_webhook_verify_token'
   ]);
  IF v_count <> 6 THEN RAISE EXCEPTION 'manager B could not read its own six secrets'; END IF;

  SELECT count(*)::integer INTO v_count
    FROM public.admin_settings
   WHERE organization_id = '11111111-1111-4111-8111-111111111111'
     AND key = 'onyx_client_key';
  IF v_count <> 0 THEN RAISE EXCEPTION 'manager B read tenant A secret'; END IF;
END;
$cross_tenant_manager$;
RESET ROLE;

DO $helper_privileges$
BEGIN
  IF pg_catalog.has_function_privilege('anon', 'private.can_manage_integration_secrets()', 'EXECUTE') THEN
    RAISE EXCEPTION 'anonymous role can execute the private integration-secret helper';
  END IF;
  IF NOT pg_catalog.has_function_privilege('authenticated', 'private.can_manage_integration_secrets()', 'EXECUTE') THEN
    RAISE EXCEPTION 'authenticated role cannot execute the policy helper';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_catalog.pg_proc AS p
    JOIN pg_catalog.pg_namespace AS n ON n.oid = p.pronamespace
    WHERE n.nspname = 'private'
      AND p.proname = 'can_manage_integration_secrets'
      AND p.prosecdef = true
      AND p.proconfig @> ARRAY['search_path=""']::text[]
  ) THEN
    RAISE EXCEPTION 'private helper is not SECURITY DEFINER with an empty search_path';
  END IF;
END;
$helper_privileges$;

SELECT 'PostgreSQL 17 admin-settings integration-secret authorization: PASS' AS result;
