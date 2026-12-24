\set ON_ERROR_STOP on

DO $roles$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_catalog.pg_roles WHERE rolname = 'anon') THEN
    EXECUTE 'CREATE ROLE anon NOLOGIN';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_catalog.pg_roles WHERE rolname = 'authenticated') THEN
    EXECUTE 'CREATE ROLE authenticated NOLOGIN';
  END IF;
END;
$roles$;

CREATE SCHEMA auth;
GRANT USAGE ON SCHEMA auth TO PUBLIC;

CREATE TABLE public.organizations (
  id uuid PRIMARY KEY,
  name text NOT NULL
);

CREATE TABLE public.profiles (
  id uuid PRIMARY KEY,
  auth_user_id uuid UNIQUE,
  organization_id uuid NOT NULL REFERENCES public.organizations(id),
  is_active boolean NOT NULL DEFAULT true
);

CREATE TABLE public.customers (
  id uuid PRIMARY KEY,
  organization_id uuid NOT NULL REFERENCES public.organizations(id),
  profile_id uuid NOT NULL REFERENCES public.profiles(id),
  business_name text NOT NULL,
  status text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.user_roles (
  profile_id uuid NOT NULL REFERENCES public.profiles(id),
  role text NOT NULL,
  PRIMARY KEY (profile_id, role)
);

CREATE TABLE public.customer_company_memberships (
  id uuid PRIMARY KEY,
  organization_id uuid NOT NULL REFERENCES public.organizations(id),
  customer_id uuid NOT NULL REFERENCES public.customers(id),
  profile_id uuid NOT NULL REFERENCES public.profiles(id),
  member_role text NOT NULL CHECK (member_role IN ('buyer', 'finance', 'viewer')),
  status text NOT NULL CHECK (status IN ('active', 'revoked')),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL,
  actor_id uuid NOT NULL,
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id uuid NOT NULL,
  old_value jsonb,
  new_value jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE OR REPLACE FUNCTION auth.jwt()
RETURNS jsonb
LANGUAGE sql
STABLE
SET search_path = ''
AS $function$
  SELECT coalesce(
    nullif(pg_catalog.current_setting('request.jwt.claims', true), '')::jsonb,
    '{}'::jsonb
  );
$function$;

CREATE OR REPLACE FUNCTION auth.uid()
RETURNS uuid
LANGUAGE sql
STABLE
SET search_path = ''
AS $function$
  SELECT nullif(
    coalesce(
      nullif(pg_catalog.current_setting('request.jwt.claim.sub', true), ''),
      auth.jwt() ->> 'sub'
    ),
    ''
  )::uuid;
$function$;

CREATE OR REPLACE FUNCTION public.current_profile_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$
  SELECT p.id
    FROM public.profiles p
   WHERE p.auth_user_id = auth.uid()
     AND p.is_active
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
    FROM public.profiles p
   WHERE p.auth_user_id = auth.uid()
     AND p.is_active
   LIMIT 1;
$function$;

-- Seed an intentionally over-broad table grant; the production migration must remove it.
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.customer_company_memberships TO authenticated, anon;

-- Apply the real production migration under test.
\ir ../migrations/20261209110000_customer_company_member_role_update.sql

INSERT INTO public.organizations(id, name) VALUES
  ('10000000-0000-4000-8000-000000000001', 'Customer company tenant one'),
  ('10000000-0000-4000-8000-000000000002', 'Customer company tenant two');

INSERT INTO public.profiles(id, auth_user_id, organization_id, is_active) VALUES
  ('20000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', true),
  ('20000000-0000-4000-8000-000000000002', '30000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', true),
  ('20000000-0000-4000-8000-000000000003', '30000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000002', true),
  ('20000000-0000-4000-8000-000000000004', '30000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000001', true),
  ('20000000-0000-4000-8000-000000000005', '30000000-0000-4000-8000-000000000005', '10000000-0000-4000-8000-000000000001', true),
  ('20000000-0000-4000-8000-000000000006', '30000000-0000-4000-8000-000000000006', '10000000-0000-4000-8000-000000000001', true),
  ('20000000-0000-4000-8000-000000000007', '30000000-0000-4000-8000-000000000007', '10000000-0000-4000-8000-000000000002', true),
  ('20000000-0000-4000-8000-000000000008', '30000000-0000-4000-8000-000000000008', '10000000-0000-4000-8000-000000000001', true);

INSERT INTO public.user_roles(profile_id, role) VALUES
  ('20000000-0000-4000-8000-000000000001', 'customer'),
  ('20000000-0000-4000-8000-000000000002', 'customer'),
  ('20000000-0000-4000-8000-000000000003', 'customer'),
  ('20000000-0000-4000-8000-000000000004', 'customer'),
  ('20000000-0000-4000-8000-000000000005', 'customer'),
  ('20000000-0000-4000-8000-000000000006', 'customer'),
  ('20000000-0000-4000-8000-000000000007', 'customer'),
  ('20000000-0000-4000-8000-000000000008', 'staff');

INSERT INTO public.customers(id, organization_id, profile_id, business_name, status) VALUES
  ('40000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', 'شركة المالك الأول', 'approved'),
  ('40000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000002', 'شركة المالك الثاني', 'approved'),
  ('40000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000003', 'شركة مؤسسة أخرى', 'approved');

INSERT INTO public.customer_company_memberships(
  id, organization_id, customer_id, profile_id, member_role, status
) VALUES
  ('50000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', '40000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000004', 'buyer', 'active'),
  ('50000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', '40000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000005', 'viewer', 'active'),
  ('50000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000001', '40000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000006', 'buyer', 'revoked'),
  ('50000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000002', '40000000-0000-4000-8000-000000000003', '20000000-0000-4000-8000-000000000007', 'finance', 'active'),
  ('50000000-0000-4000-8000-000000000005', '10000000-0000-4000-8000-000000000001', '40000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000008', 'buyer', 'active');

DO $grant_check$
BEGIN
  IF pg_catalog.has_table_privilege(
    'authenticated',
    'public.customer_company_memberships',
    'UPDATE'
  ) OR pg_catalog.has_table_privilege(
    'authenticated',
    'public.customer_company_memberships',
    'SELECT'
  ) OR pg_catalog.has_table_privilege(
    'anon',
    'public.customer_company_memberships',
    'UPDATE'
  ) THEN
    RAISE EXCEPTION 'direct customer membership table grants were not revoked';
  END IF;
  IF NOT pg_catalog.has_function_privilege(
    'authenticated',
    'public.update_customer_company_member_role(uuid,text)',
    'EXECUTE'
  ) THEN
    RAISE EXCEPTION 'authenticated must receive execute on the owner-only role RPC';
  END IF;
  IF pg_catalog.has_function_privilege(
    'anon',
    'public.update_customer_company_member_role(uuid,text)',
    'EXECUTE'
  ) THEN
    RAISE EXCEPTION 'anon must not receive execute on the role RPC';
  END IF;
  IF NOT EXISTS (
    SELECT 1
      FROM pg_catalog.pg_proc p
      JOIN pg_catalog.pg_namespace n ON n.oid = p.pronamespace
     WHERE n.nspname = 'public'
       AND p.proname = 'update_customer_company_member_role'
       AND p.prosecdef
       AND coalesce(array_length(p.proconfig, 1), 0) > 0
  ) THEN
    RAISE EXCEPTION 'role RPC must be SECURITY DEFINER with an explicit function-local search_path';
  END IF;
END;
$grant_check$;

SET ROLE authenticated;
DO $happy_path$
DECLARE
  v_result jsonb;
BEGIN
  PERFORM pg_catalog.set_config('request.jwt.claim.sub', '30000000-0000-4000-8000-000000000001', true);
  PERFORM pg_catalog.set_config(
    'request.jwt.claims',
    '{"sub":"30000000-0000-4000-8000-000000000001","email":"archive-0c56e87c6cc2@example.invalid"}',
    true
  );

  v_result := public.update_customer_company_member_role(
    '20000000-0000-4000-8000-000000000004',
    'finance'
  );
  IF v_result ->> 'status' <> 'active'
     OR v_result ->> 'previous_role' <> 'buyer'
     OR v_result ->> 'member_role' <> 'finance'
     OR (v_result ->> 'changed')::boolean IS NOT TRUE THEN
    RAISE EXCEPTION 'owner role update response is not the committed state: %', v_result;
  END IF;

  v_result := public.update_customer_company_member_role(
    '20000000-0000-4000-8000-000000000004',
    'finance'
  );
  IF (v_result ->> 'changed')::boolean IS NOT FALSE
     OR v_result ->> 'previous_role' <> 'finance'
     OR v_result ->> 'member_role' <> 'finance' THEN
    RAISE EXCEPTION 'same-role retry must be a no-op: %', v_result;
  END IF;

  BEGIN
    PERFORM public.update_customer_company_member_role(
      '20000000-0000-4000-8000-000000000004',
      'admin'
    );
    RAISE EXCEPTION 'unsupported role unexpectedly succeeded';
  EXCEPTION WHEN SQLSTATE '22023' THEN
    NULL;
  END;
END;
$happy_path$;
RESET ROLE;

DO $assert_happy_audit$
DECLARE
  v_old jsonb;
  v_new jsonb;
BEGIN
  IF (SELECT member_role FROM public.customer_company_memberships
       WHERE id = '50000000-0000-4000-8000-000000000001') <> 'finance' THEN
    RAISE EXCEPTION 'membership role was not changed on the server';
  END IF;

  IF (SELECT count(*) FROM public.audit_logs
       WHERE action = 'customer_company_member.role_updated'
         AND entity_id = '50000000-0000-4000-8000-000000000001') <> 1 THEN
    RAISE EXCEPTION 'successful update and same-role retry must produce exactly one audit event';
  END IF;

  SELECT old_value, new_value INTO v_old, v_new
    FROM public.audit_logs
   WHERE action = 'customer_company_member.role_updated'
     AND entity_id = '50000000-0000-4000-8000-000000000001';

  IF v_old ->> 'member_role' <> 'buyer'
     OR v_new ->> 'member_role' <> 'finance'
     OR v_old ->> 'member_profile_id' <> '20000000-0000-4000-8000-000000000004'
     OR v_new ->> 'member_profile_id' <> '20000000-0000-4000-8000-000000000004' THEN
    RAISE EXCEPTION 'audit log does not preserve before/after role and target identity';
  END IF;
END;
$assert_happy_audit$;

SET ROLE authenticated;
DO $rejection_matrix$
DECLARE
  v_result jsonb;
BEGIN
  -- Delegated members cannot mutate other members or themselves.
  PERFORM pg_catalog.set_config('request.jwt.claim.sub', '30000000-0000-4000-8000-000000000004', true);
  PERFORM pg_catalog.set_config('request.jwt.claims', '{"sub":"30000000-0000-4000-8000-000000000004","email":"archive-79449d287481@example.invalid"}', true);
  BEGIN
    PERFORM public.update_customer_company_member_role('20000000-0000-4000-8000-000000000004', 'viewer');
    RAISE EXCEPTION 'delegated member unexpectedly changed a role';
  EXCEPTION WHEN SQLSTATE '42501' THEN
    NULL;
  END;

  -- Owner one cannot reach a membership belonging to another customer in the same tenant.
  PERFORM pg_catalog.set_config('request.jwt.claim.sub', '30000000-0000-4000-8000-000000000001', true);
  PERFORM pg_catalog.set_config('request.jwt.claims', '{"sub":"30000000-0000-4000-8000-000000000001","email":"archive-0c56e87c6cc2@example.invalid"}', true);
  BEGIN
    PERFORM public.update_customer_company_member_role('20000000-0000-4000-8000-000000000005', 'finance');
    RAISE EXCEPTION 'cross-customer membership update unexpectedly succeeded';
  EXCEPTION WHEN SQLSTATE '42501' THEN
    NULL;
  END;

  -- An already revoked target is not reactivated or edited by this function.
  BEGIN
    PERFORM public.update_customer_company_member_role('20000000-0000-4000-8000-000000000006', 'viewer');
    RAISE EXCEPTION 'revoked membership unexpectedly changed role';
  EXCEPTION WHEN SQLSTATE '42501' THEN
    NULL;
  END;

  -- An owner identity is protected even when passed as a profile target.
  BEGIN
    PERFORM public.update_customer_company_member_role('20000000-0000-4000-8000-000000000001', 'viewer');
    RAISE EXCEPTION 'owner profile unexpectedly changed through member-role RPC';
  EXCEPTION WHEN SQLSTATE '42501' THEN
    NULL;
  END;

  -- Cross-tenant member profile cannot be addressed by owner one.
  BEGIN
    PERFORM public.update_customer_company_member_role('20000000-0000-4000-8000-000000000007', 'viewer');
    RAISE EXCEPTION 'cross-tenant member update unexpectedly succeeded';
  EXCEPTION WHEN SQLSTATE '42501' THEN
    NULL;
  END;

  -- A staff identity must never be managed through the customer-member role RPC.
  BEGIN
    PERFORM public.update_customer_company_member_role('20000000-0000-4000-8000-000000000008', 'finance');
    RAISE EXCEPTION 'staff identity unexpectedly accepted a customer-company role update';
  EXCEPTION WHEN SQLSTATE '42501' THEN
    NULL;
  END;
END;
$rejection_matrix$;
RESET ROLE;

DO $assert_rejections$
BEGIN
  IF (SELECT member_role FROM public.customer_company_memberships
       WHERE id = '50000000-0000-4000-8000-000000000002') <> 'viewer'
     OR (SELECT member_role FROM public.customer_company_memberships
       WHERE id = '50000000-0000-4000-8000-000000000003') <> 'buyer'
     OR (SELECT member_role FROM public.customer_company_memberships
       WHERE id = '50000000-0000-4000-8000-000000000004') <> 'finance'
     OR (SELECT member_role FROM public.customer_company_memberships
       WHERE id = '50000000-0000-4000-8000-000000000005') <> 'buyer' THEN
    RAISE EXCEPTION 'rejected cross-customer, revoked, or cross-tenant attempt changed a membership';
  END IF;
  IF (SELECT count(*) FROM public.audit_logs WHERE action = 'customer_company_member.role_updated') <> 1 THEN
    RAISE EXCEPTION 'rejected attempts unexpectedly wrote audit records';
  END IF;
END;
$assert_rejections$;

SET ROLE authenticated;
DO $direct_table_guard$
BEGIN
  BEGIN
    UPDATE public.customer_company_memberships
       SET member_role = 'viewer'
     WHERE id = '50000000-0000-4000-8000-000000000001';
    RAISE EXCEPTION 'authenticated direct table update unexpectedly succeeded';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;
END;
$direct_table_guard$;
RESET ROLE;

DO $unauthenticated$
BEGIN
  PERFORM pg_catalog.set_config('request.jwt.claim.sub', '', true);
  PERFORM pg_catalog.set_config('request.jwt.claims', '{}', true);
  BEGIN
    PERFORM public.update_customer_company_member_role(
      '20000000-0000-4000-8000-000000000004',
      'viewer'
    );
    RAISE EXCEPTION 'unauthenticated role update unexpectedly succeeded';
  EXCEPTION WHEN SQLSTATE '42501' THEN
    NULL;
  END;
END;
$unauthenticated$;

DO $final$
BEGIN
  IF (SELECT member_role FROM public.customer_company_memberships
       WHERE id = '50000000-0000-4000-8000-000000000001') <> 'finance' THEN
    RAISE EXCEPTION 'unauthenticated call changed active member role';
  END IF;
  RAISE NOTICE 'customer company member role update acceptance passed';
END;
$final$;
