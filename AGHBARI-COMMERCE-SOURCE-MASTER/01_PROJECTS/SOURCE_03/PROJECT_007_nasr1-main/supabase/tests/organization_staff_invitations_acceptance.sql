\set ON_ERROR_STOP on

DO $roles$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='anon') THEN EXECUTE 'CREATE ROLE anon NOLOGIN'; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='authenticated') THEN EXECUTE 'CREATE ROLE authenticated NOLOGIN'; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN EXECUTE 'CREATE ROLE service_role NOLOGIN BYPASSRLS'; END IF;
END;
$roles$;

CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA public;
CREATE SCHEMA auth;

CREATE TABLE auth.users (
  id uuid PRIMARY KEY,
  email text NOT NULL,
  email_confirmed_at timestamptz
);

CREATE TABLE public.organizations (
  id uuid PRIMARY KEY,
  name text NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_user_id uuid UNIQUE,
  organization_id uuid NOT NULL REFERENCES public.organizations(id),
  full_name text NOT NULL,
  email text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.user_roles (
  profile_id uuid NOT NULL REFERENCES public.profiles(id),
  role text NOT NULL,
  PRIMARY KEY(profile_id,role)
);

CREATE TABLE public.customers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id),
  profile_id uuid REFERENCES public.profiles(id)
);

CREATE TABLE public.customer_company_memberships (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL REFERENCES public.profiles(id),
  status text NOT NULL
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
SET search_path=''
AS $function$
  SELECT coalesce(
    nullif(pg_catalog.current_setting('request.jwt.claims',true),'')::jsonb,
    '{}'::jsonb
  );
$function$;

CREATE OR REPLACE FUNCTION auth.uid()
RETURNS uuid
LANGUAGE sql
STABLE
SET search_path=''
AS $function$
  SELECT nullif(
    coalesce(
      nullif(pg_catalog.current_setting('request.jwt.claim.sub',true),''),
      auth.jwt()->>'sub'
    ),
    ''
  )::uuid;
$function$;

CREATE OR REPLACE FUNCTION public.current_profile_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path=''
AS $function$
  SELECT p.id
    FROM public.profiles p
   WHERE p.auth_user_id=auth.uid() AND p.is_active
   LIMIT 1;
$function$;

CREATE OR REPLACE FUNCTION public.current_organization_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path=''
AS $function$
  SELECT p.organization_id
    FROM public.profiles p
   WHERE p.auth_user_id=auth.uid() AND p.is_active
   LIMIT 1;
$function$;

CREATE OR REPLACE FUNCTION public.can_manage_user_roles()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path=''
AS $function$
  SELECT EXISTS(
    SELECT 1 FROM public.profiles p
    JOIN public.user_roles r ON r.profile_id=p.id
    WHERE p.auth_user_id=auth.uid() AND p.is_active
      AND p.organization_id=public.current_organization_id()
      AND r.role='admin'
  );
$function$;

INSERT INTO public.organizations(id,name) VALUES
 ('10000000-0000-4000-8000-000000000001','Invitation tenant one'),
 ('10000000-0000-4000-8000-000000000002','Invitation tenant two');

INSERT INTO public.profiles(id,auth_user_id,organization_id,full_name,email) VALUES
 ('20000000-0000-4000-8000-000000000001','30000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001','Tenant One Admin','archive-9f37d602056f@example.invalid'),
 ('20000000-0000-4000-8000-000000000002','30000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000002','Tenant Two Admin','archive-aa520acf3073@example.invalid');
INSERT INTO public.user_roles(profile_id,role) VALUES
 ('20000000-0000-4000-8000-000000000001','admin'),
 ('20000000-0000-4000-8000-000000000002','admin');
INSERT INTO auth.users(id,email,email_confirmed_at) VALUES
 ('30000000-0000-4000-8000-000000000001','archive-9f37d602056f@example.invalid',now()),
 ('30000000-0000-4000-8000-000000000002','archive-aa520acf3073@example.invalid',now());

-- Apply the production migration under test, not a copied approximation.
\ir ../migrations/20261208012000_organization_staff_invitations.sql

DO $acceptance$
DECLARE
  v_admin uuid := '30000000-0000-4000-8000-000000000001';
  v_admin_two uuid := '30000000-0000-4000-8000-000000000002';
  v_worker uuid := '30000000-0000-4000-8000-000000000003';
  v_worker_two uuid := '30000000-0000-4000-8000-000000000004';
  v_customer uuid := '30000000-0000-4000-8000-000000000005';
  v_unknown_token_user uuid := '30000000-0000-4000-8000-000000000008';
  v_wrong_email_user uuid := '30000000-0000-4000-8000-000000000009';
  v_worker_profile uuid;
  v_worker_two_profile uuid;
  v_created jsonb;
  v_created_two jsonb;
  v_accepted jsonb;
  v_token text;
  v_token_two text;
  v_invitation_id uuid;
  v_pending_id uuid;
  v_list jsonb;
BEGIN
  PERFORM pg_catalog.set_config('request.jwt.claim.sub',v_admin::text,true);
  PERFORM pg_catalog.set_config(
    'request.jwt.claims',
    pg_catalog.jsonb_build_object('sub',v_admin,'email','archive-9f37d602056f@example.invalid')::text,
    true
  );

  v_created := public.create_organization_staff_invitation(
    'archive-3f5e2b94005b@example.invalid','staff',24
  );
  v_token := v_created->>'token';
  v_invitation_id := (v_created->>'invitation_id')::uuid;
  IF v_token !~ '^[0-9a-f]{64}$' THEN
    RAISE EXCEPTION 'expected a 256-bit invitation token';
  END IF;
  IF EXISTS(
    SELECT 1 FROM public.organization_staff_invitations
     WHERE id=v_invitation_id AND token_hash=v_token
  ) THEN
    RAISE EXCEPTION 'raw invitation token must never be stored';
  END IF;
  IF NOT EXISTS(
    SELECT 1 FROM public.organization_staff_invitations
     WHERE id=v_invitation_id
       AND token_hash=pg_catalog.encode(public.digest(v_token,'sha256'),'hex')
       AND invited_email='archive-3f5e2b94005b@example.invalid'
       AND invited_role='staff'
       AND organization_id='10000000-0000-4000-8000-000000000001'
  ) THEN
    RAISE EXCEPTION 'invitation must store only the SHA-256 token hash and tenant binding';
  END IF;

  BEGIN
    PERFORM public.create_organization_staff_invitation(
      'archive-8b451223192e@example.invalid','admin',24
    );
    RAISE EXCEPTION 'admin-role invitation unexpectedly succeeded';
  EXCEPTION WHEN SQLSTATE '22023' THEN
    NULL;
  END;

  BEGIN
    PERFORM public.create_organization_staff_invitation(
      'archive-de915d21ea09@example.invalid','customer',24
    );
    RAISE EXCEPTION 'customer-role invitation unexpectedly succeeded';
  EXCEPTION WHEN SQLSTATE '22023' THEN
    NULL;
  END;

  INSERT INTO auth.users(id,email,email_confirmed_at) VALUES
    (v_worker,'archive-3f5e2b94005b@example.invalid',NULL);
  PERFORM pg_catalog.set_config('request.jwt.claim.sub',v_worker::text,true);
  PERFORM pg_catalog.set_config(
    'request.jwt.claims',
    pg_catalog.jsonb_build_object('sub',v_worker,'email','archive-3f5e2b94005b@example.invalid')::text,
    true
  );
  BEGIN
    PERFORM public.ensure_profile('موظف الاختبار');
    RAISE EXCEPTION 'unconfirmed signup unexpectedly linked a staff profile';
  EXCEPTION WHEN SQLSTATE '42501' THEN
    NULL;
  END;
  IF EXISTS(SELECT 1 FROM public.profiles WHERE auth_user_id=v_worker) THEN
    RAISE EXCEPTION 'unconfirmed email must not reserve the invited staff profile';
  END IF;

  BEGIN
    PERFORM public.accept_organization_staff_invitation(v_token);
    RAISE EXCEPTION 'unconfirmed email unexpectedly accepted an invitation';
  EXCEPTION WHEN SQLSTATE '42501' THEN
    NULL;
  END;

  UPDATE auth.users SET email_confirmed_at=now() WHERE id=v_worker;
  PERFORM public.ensure_profile('موظف الاختبار');
  v_worker_profile := public.current_profile_id();
  IF v_worker_profile IS NULL OR NOT EXISTS(
    SELECT 1 FROM public.profiles
     WHERE id=v_worker_profile
       AND organization_id='10000000-0000-4000-8000-000000000001'
       AND auth_user_id=v_worker
  ) THEN
    RAISE EXCEPTION 'confirmed profile must be linked to the invited tenant';
  END IF;
  IF EXISTS(SELECT 1 FROM public.user_roles WHERE profile_id=v_worker_profile) THEN
    RAISE EXCEPTION 'profile must remain roleless before invitation acceptance';
  END IF;
  IF NOT EXISTS(
    SELECT 1 FROM public.organization_staff_invitations
     WHERE id=v_invitation_id AND profile_id=v_worker_profile AND status='pending'
  ) THEN
    RAISE EXCEPTION 'pending invitation must bind the roleless profile';
  END IF;

  -- An unknown token from another confirmed identity must not provision a profile.
  INSERT INTO auth.users(id,email,email_confirmed_at) VALUES
    (v_unknown_token_user,'archive-7b871c773fe9@example.invalid',now());
  PERFORM pg_catalog.set_config('request.jwt.claim.sub',v_unknown_token_user::text,true);
  PERFORM pg_catalog.set_config(
    'request.jwt.claims',
    pg_catalog.jsonb_build_object('sub',v_unknown_token_user,'email','archive-7b871c773fe9@example.invalid')::text,
    true
  );
  BEGIN
    PERFORM public.accept_organization_staff_invitation(repeat('0',64));
    RAISE EXCEPTION 'unknown token unexpectedly accepted';
  EXCEPTION WHEN SQLSTATE '42501' THEN
    NULL;
  END;
  IF EXISTS(SELECT 1 FROM public.profiles WHERE auth_user_id=v_unknown_token_user) THEN
    RAISE EXCEPTION 'unknown invitation token must not create or bind a profile';
  END IF;

  INSERT INTO auth.users(id,email,email_confirmed_at) VALUES
    (v_wrong_email_user,'archive-bca126d94a67@example.invalid',now());
  PERFORM pg_catalog.set_config('request.jwt.claim.sub',v_wrong_email_user::text,true);
  PERFORM pg_catalog.set_config(
    'request.jwt.claims',
    pg_catalog.jsonb_build_object('sub',v_wrong_email_user,'email','archive-bca126d94a67@example.invalid')::text,
    true
  );
  BEGIN
    PERFORM public.accept_organization_staff_invitation(v_token);
    RAISE EXCEPTION 'a different confirmed email unexpectedly accepted the invitation';
  EXCEPTION WHEN SQLSTATE '42501' THEN
    NULL;
  END;
  IF EXISTS(SELECT 1 FROM public.profiles WHERE auth_user_id=v_wrong_email_user) THEN
    RAISE EXCEPTION 'a different confirmed email must not be bound to the invited tenant';
  END IF;

  PERFORM pg_catalog.set_config('request.jwt.claim.sub',v_worker::text,true);
  PERFORM pg_catalog.set_config(
    'request.jwt.claims',
    pg_catalog.jsonb_build_object('sub',v_worker,'email','archive-3f5e2b94005b@example.invalid')::text,
    true
  );

  v_accepted := public.accept_organization_staff_invitation(v_token);
  IF v_accepted->>'status'<>'accepted' OR v_accepted->>'role'<>'staff'
     OR (v_accepted->>'profile_id')::uuid<>v_worker_profile
     OR (v_accepted->>'replayed')::boolean THEN
    RAISE EXCEPTION 'server did not confirm the expected staff acceptance';
  END IF;
  IF NOT EXISTS(
    SELECT 1 FROM public.user_roles WHERE profile_id=v_worker_profile AND role='staff'
  ) THEN
    RAISE EXCEPTION 'accepted staff role was not assigned';
  END IF;
  IF EXISTS(SELECT 1 FROM public.customers WHERE profile_id=v_worker_profile) THEN
    RAISE EXCEPTION 'staff invitation must not create or link a customer account';
  END IF;

  v_accepted := public.accept_organization_staff_invitation(v_token);
  IF (v_accepted->>'replayed')::boolean IS NOT TRUE THEN
    RAISE EXCEPTION 'same-profile acceptance replay must be idempotent';
  END IF;
  IF (
    SELECT count(*) FROM public.audit_logs
     WHERE entity_id=v_invitation_id
       AND action='organization_staff_invitation.accepted'
  )<>1 THEN
    RAISE EXCEPTION 'acceptance replay must not duplicate audit entries';
  END IF;

  BEGIN
    PERFORM public.list_organization_staff_invitations();
    RAISE EXCEPTION 'staff user unexpectedly listed organization invitations';
  EXCEPTION WHEN SQLSTATE '42501' THEN
    NULL;
  END;

  PERFORM pg_catalog.set_config('request.jwt.claim.sub',v_admin::text,true);
  PERFORM pg_catalog.set_config(
    'request.jwt.claims',
    pg_catalog.jsonb_build_object('sub',v_admin,'email','archive-9f37d602056f@example.invalid')::text,
    true
  );
  v_created_two := public.create_organization_staff_invitation(
    'archive-042126b10743@example.invalid','accountant',48
  );
  v_pending_id := (v_created_two->>'invitation_id')::uuid;

  PERFORM pg_catalog.set_config('request.jwt.claim.sub',v_admin_two::text,true);
  PERFORM pg_catalog.set_config(
    'request.jwt.claims',
    pg_catalog.jsonb_build_object('sub',v_admin_two,'email','archive-aa520acf3073@example.invalid')::text,
    true
  );
  v_list := public.list_organization_staff_invitations();
  IF pg_catalog.jsonb_array_length(v_list)<>0 THEN
    RAISE EXCEPTION 'tenant two must not see tenant-one invitations';
  END IF;
  BEGIN
    PERFORM public.revoke_organization_staff_invitation(v_pending_id);
    RAISE EXCEPTION 'tenant two unexpectedly revoked a tenant-one invitation';
  EXCEPTION WHEN SQLSTATE '42501' THEN
    NULL;
  END;

  BEGIN
    PERFORM public.create_organization_staff_invitation(
      'archive-042126b10743@example.invalid','manager',48
    );
    RAISE EXCEPTION 'same email unexpectedly received concurrent cross-tenant invitations';
  EXCEPTION WHEN SQLSTATE '23505' THEN
    NULL;
  END;

  v_created_two := public.create_organization_staff_invitation(
    'archive-88f3fed92a81@example.invalid','customer_manager',72
  );
  v_token_two := v_created_two->>'token';
  INSERT INTO auth.users(id,email,email_confirmed_at) VALUES
    (v_worker_two,'archive-88f3fed92a81@example.invalid',now());
  PERFORM pg_catalog.set_config('request.jwt.claim.sub',v_worker_two::text,true);
  PERFORM pg_catalog.set_config(
    'request.jwt.claims',
    pg_catalog.jsonb_build_object('sub',v_worker_two,'email','archive-88f3fed92a81@example.invalid')::text,
    true
  );
  PERFORM public.ensure_profile('مسؤول عملاء');
  v_worker_two_profile := public.current_profile_id();
  IF NOT EXISTS(
    SELECT 1 FROM public.profiles
     WHERE id=v_worker_two_profile
       AND organization_id='10000000-0000-4000-8000-000000000002'
  ) THEN
    RAISE EXCEPTION 'second-tenant invitation leaked the first tenant scope';
  END IF;
  PERFORM public.accept_organization_staff_invitation(v_token_two);
  IF NOT EXISTS(
    SELECT 1 FROM public.user_roles
     WHERE profile_id=v_worker_two_profile AND role='customer_manager'
  ) THEN
    RAISE EXCEPTION 'second-tenant role was not assigned';
  END IF;

  INSERT INTO public.profiles(id,auth_user_id,organization_id,full_name,email) VALUES
    ('20000000-0000-4000-8000-000000000005',v_customer,
     '10000000-0000-4000-8000-000000000001','Existing Customer','archive-404c821f1a9a@example.invalid');
  INSERT INTO public.user_roles(profile_id,role)
  VALUES('20000000-0000-4000-8000-000000000005','customer');
  PERFORM pg_catalog.set_config('request.jwt.claim.sub',v_admin::text,true);
  PERFORM pg_catalog.set_config(
    'request.jwt.claims',
    pg_catalog.jsonb_build_object('sub',v_admin,'email','archive-9f37d602056f@example.invalid')::text,
    true
  );
  BEGIN
    PERFORM public.create_organization_staff_invitation(
      'archive-404c821f1a9a@example.invalid','staff',24
    );
    RAISE EXCEPTION 'existing customer account unexpectedly received a staff invitation';
  EXCEPTION WHEN SQLSTATE '23505' THEN
    NULL;
  END;

  IF public.revoke_organization_staff_invitation(v_pending_id) IS NOT TRUE THEN
    RAISE EXCEPTION 'tenant-one admin could not revoke its own pending invitation';
  END IF;
  IF NOT EXISTS(
    SELECT 1 FROM public.organization_staff_invitations
     WHERE id=v_pending_id AND status='revoked' AND revoked_at IS NOT NULL
  ) THEN
    RAISE EXCEPTION 'revocation did not persist the terminal status';
  END IF;


  -- Preserve the original public self-service behavior when no staff invitation exists.
  DECLARE
    v_public_customer uuid := '30000000-0000-4000-8000-000000000006';
    v_public_profile uuid;
    v_preprovisioned_auth uuid := '30000000-0000-4000-8000-000000000007';
    v_preprovisioned_profile uuid := '20000000-0000-4000-8000-000000000006';
    v_preprovisioned_invite jsonb;
    v_preprovisioned_token text;
  BEGIN
    INSERT INTO auth.users(id,email,email_confirmed_at) VALUES
      (v_public_customer,'archive-f623f95db44f@example.invalid',now());
    PERFORM pg_catalog.set_config('request.jwt.claim.sub',v_public_customer::text,true);
    PERFORM pg_catalog.set_config(
      'request.jwt.claims',
      pg_catalog.jsonb_build_object('sub',v_public_customer,'email','archive-f623f95db44f@example.invalid')::text,
      true
    );
    PERFORM public.ensure_profile('عميل تسجيل عام');
    v_public_profile := public.current_profile_id();
    IF NOT EXISTS(
      SELECT 1 FROM public.user_roles
       WHERE profile_id=v_public_profile AND role='customer'
    ) THEN
      RAISE EXCEPTION 'public self-service registration without staff invitation must still receive customer role';
    END IF;

    -- An existing roleless profile in the same organization can be safely reused.
    INSERT INTO public.profiles(id,auth_user_id,organization_id,full_name,email)
    VALUES(
      v_preprovisioned_profile,NULL,
      '10000000-0000-4000-8000-000000000001',
      'ملف موظف مسبق','archive-91122e813ec4@example.invalid'
    );
    PERFORM pg_catalog.set_config('request.jwt.claim.sub',v_admin::text,true);
    PERFORM pg_catalog.set_config(
      'request.jwt.claims',
      pg_catalog.jsonb_build_object('sub',v_admin,'email','archive-9f37d602056f@example.invalid')::text,
      true
    );
    v_preprovisioned_invite := public.create_organization_staff_invitation(
      'archive-91122e813ec4@example.invalid','accountant',36
    );
    v_preprovisioned_token := v_preprovisioned_invite->>'token';
    IF (v_preprovisioned_invite->>'invitation_id') IS NULL OR NOT EXISTS(
      SELECT 1 FROM public.organization_staff_invitations
       WHERE id=(v_preprovisioned_invite->>'invitation_id')::uuid
         AND profile_id=v_preprovisioned_profile
    ) THEN
      RAISE EXCEPTION 'invitation did not retain the existing roleless profile binding';
    END IF;

    INSERT INTO auth.users(id,email,email_confirmed_at) VALUES
      (v_preprovisioned_auth,'archive-91122e813ec4@example.invalid',now());
    PERFORM pg_catalog.set_config('request.jwt.claim.sub',v_preprovisioned_auth::text,true);
    PERFORM pg_catalog.set_config(
      'request.jwt.claims',
      pg_catalog.jsonb_build_object('sub',v_preprovisioned_auth,'email','archive-91122e813ec4@example.invalid')::text,
      true
    );
    PERFORM public.ensure_profile('موظف مسبق');
    IF public.current_profile_id()<>v_preprovisioned_profile THEN
      RAISE EXCEPTION 'ensure_profile replaced the pre-provisioned profile instead of binding it';
    END IF;
    IF EXISTS(SELECT 1 FROM public.user_roles WHERE profile_id=v_preprovisioned_profile) THEN
      RAISE EXCEPTION 'a reused profile must remain roleless until invitation acceptance';
    END IF;
    PERFORM public.accept_organization_staff_invitation(v_preprovisioned_token);
    IF NOT EXISTS(
      SELECT 1 FROM public.user_roles
       WHERE profile_id=v_preprovisioned_profile AND role='accountant'
    ) THEN
      RAISE EXCEPTION 'pre-provisioned profile did not receive the invited accountant role';
    END IF;
  END;

  RAISE NOTICE 'organization staff invitation acceptance passed';
END;
$acceptance$;
