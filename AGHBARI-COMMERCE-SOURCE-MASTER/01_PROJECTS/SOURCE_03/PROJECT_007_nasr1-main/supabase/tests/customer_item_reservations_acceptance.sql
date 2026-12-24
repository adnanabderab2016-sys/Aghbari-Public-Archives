\set ON_ERROR_STOP on

DO $version$
BEGIN
  IF current_setting('server_version_num')::integer < 170000
     OR current_setting('server_version_num')::integer >= 180000 THEN
    RAISE EXCEPTION 'PostgreSQL 17 is required';
  END IF;
END
$version$;

CREATE SCHEMA IF NOT EXISTS auth;
CREATE SCHEMA IF NOT EXISTS extensions;
DO $roles$
BEGIN
  IF NOT EXISTS(SELECT 1 FROM pg_roles WHERE rolname='anon') THEN CREATE ROLE anon NOLOGIN; END IF;
  IF NOT EXISTS(SELECT 1 FROM pg_roles WHERE rolname='authenticated') THEN CREATE ROLE authenticated NOLOGIN; END IF;
  IF NOT EXISTS(SELECT 1 FROM pg_roles WHERE rolname='service_role') THEN CREATE ROLE service_role NOLOGIN; END IF;
END
$roles$;
CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

DO $auth_uid$
BEGIN
  IF to_regprocedure('auth.uid()') IS NULL THEN
    RAISE EXCEPTION 'Supabase PostgreSQL test image must provide auth.uid()';
  END IF;
END
$auth_uid$;

CREATE TABLE public.organizations(
  id uuid PRIMARY KEY,
  is_active boolean NOT NULL DEFAULT true
);
CREATE TABLE public.profiles(
  id uuid PRIMARY KEY,
  auth_user_id uuid NOT NULL UNIQUE,
  organization_id uuid NOT NULL REFERENCES public.organizations(id),
  is_active boolean NOT NULL DEFAULT true
);
CREATE TABLE public.user_roles(
  profile_id uuid NOT NULL REFERENCES public.profiles(id),
  role text NOT NULL
);
CREATE TABLE public.customers(
  id uuid PRIMARY KEY,
  organization_id uuid NOT NULL REFERENCES public.organizations(id),
  profile_id uuid NOT NULL REFERENCES public.profiles(id),
  status text NOT NULL DEFAULT 'approved',
  UNIQUE(organization_id,id)
);
CREATE TABLE public.branches(
  id uuid PRIMARY KEY,
  organization_id uuid NOT NULL REFERENCES public.organizations(id),
  name text NOT NULL,
  is_active boolean NOT NULL DEFAULT true
);
CREATE TABLE public.warehouses(
  id uuid PRIMARY KEY,
  organization_id uuid NOT NULL REFERENCES public.organizations(id),
  branch_id uuid REFERENCES public.branches(id),
  name text NOT NULL,
  is_active boolean NOT NULL DEFAULT true
);
CREATE TABLE public.products(
  id uuid PRIMARY KEY,
  organization_id uuid NOT NULL REFERENCES public.organizations(id),
  name text NOT NULL,
  item_code text NOT NULL,
  unit text NOT NULL,
  status text NOT NULL DEFAULT 'active',
  min_order_quantity integer NOT NULL DEFAULT 1,
  order_quantity_multiple integer NOT NULL DEFAULT 1
);
CREATE TABLE public.product_unit_conversions(
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id),
  product_id uuid NOT NULL REFERENCES public.products(id),
  unit_name text NOT NULL,
  base_units_per_unit integer NOT NULL CHECK(base_units_per_unit BETWEEN 2 AND 1000000),
  UNIQUE(organization_id,product_id,unit_name)
);
CREATE TABLE public.inventory_batches(
  id uuid PRIMARY KEY,
  organization_id uuid NOT NULL REFERENCES public.organizations(id),
  product_id uuid NOT NULL REFERENCES public.products(id),
  warehouse_id uuid NOT NULL REFERENCES public.warehouses(id),
  received_at timestamptz NOT NULL DEFAULT statement_timestamp(),
  expiry_date date,
  quantity_on_hand numeric(15,3) NOT NULL CHECK(quantity_on_hand>=0),
  quantity_reserved numeric(15,3) NOT NULL DEFAULT 0 CHECK(quantity_reserved>=0 AND quantity_reserved<=quantity_on_hand),
  quantity_available numeric(15,3) GENERATED ALWAYS AS (quantity_on_hand-quantity_reserved) STORED
);
CREATE TABLE public.inventory_balances(
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id),
  warehouse_id uuid NOT NULL REFERENCES public.warehouses(id),
  quantity_on_hand numeric(15,3) NOT NULL DEFAULT 0,
  quantity_reserved numeric(15,3) NOT NULL DEFAULT 0,
  quantity_available numeric(15,3) GENERATED ALWAYS AS (quantity_on_hand-quantity_reserved) STORED,
  last_movement_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT statement_timestamp(),
  updated_at timestamptz NOT NULL DEFAULT statement_timestamp(),
  UNIQUE(product_id,warehouse_id),
  CHECK(quantity_reserved>=0 AND quantity_reserved<=quantity_on_hand)
);
CREATE TABLE public.inventory_movements(
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id),
  warehouse_id uuid NOT NULL REFERENCES public.warehouses(id),
  movement_type text NOT NULL,
  quantity numeric(15,3) NOT NULL,
  balance_after numeric(15,3),
  reference_type text,
  reference_id uuid,
  reason text,
  created_by uuid REFERENCES public.profiles(id),
  inventory_batch_id uuid REFERENCES public.inventory_batches(id),
  created_at timestamptz NOT NULL DEFAULT statement_timestamp()
);
CREATE TABLE public.orders(
  id uuid PRIMARY KEY,
  organization_id uuid NOT NULL REFERENCES public.organizations(id),
  customer_id uuid NOT NULL REFERENCES public.customers(id),
  order_number text NOT NULL,
  status text NOT NULL DEFAULT 'draft'
);
CREATE TABLE public.order_items(
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id uuid REFERENCES public.products(id),
  quantity numeric(15,3) NOT NULL,
  unit_snapshot text
);
CREATE TABLE public.audit_logs(
  id bigint GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
  organization_id uuid NOT NULL REFERENCES public.organizations(id),
  actor_id uuid NOT NULL REFERENCES public.profiles(id),
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id uuid NOT NULL,
  old_value jsonb,
  new_value jsonb,
  created_at timestamptz NOT NULL DEFAULT statement_timestamp()
);

CREATE TABLE public.authorization_capabilities(
  capability_key text PRIMARY KEY,
  domain text NOT NULL,
  resource text NOT NULL,
  action text NOT NULL,
  sensitivity text NOT NULL,
  scope_kind text NOT NULL,
  approval_mode text NOT NULL,
  separation_of_duties boolean NOT NULL,
  state_requirements jsonb NOT NULL DEFAULT '{}'::jsonb,
  legacy_operation_id text UNIQUE,
  is_active boolean NOT NULL DEFAULT true
);
CREATE TABLE public.authorization_role_capabilities(
  role text NOT NULL,
  capability_key text NOT NULL REFERENCES public.authorization_capabilities(capability_key),
  grant_source text NOT NULL,
  valid_from timestamptz NOT NULL DEFAULT statement_timestamp(),
  expires_at timestamptz,
  PRIMARY KEY(role,capability_key)
);
CREATE TABLE public.authorization_profile_denials(
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id),
  profile_id uuid NOT NULL REFERENCES public.profiles(id),
  capability_key text NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  expires_at timestamptz
);

CREATE OR REPLACE FUNCTION public.current_profile_id()
RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path=''
AS $fn$ SELECT nullif(current_setting('app.profile_id',true),'')::uuid $fn$;
CREATE OR REPLACE FUNCTION public.current_organization_id()
RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path=''
AS $fn$ SELECT nullif(current_setting('app.organization_id',true),'')::uuid $fn$;
CREATE OR REPLACE FUNCTION public.current_customer_id()
RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path=''
AS $fn$
  SELECT c.id FROM public.customers c
   WHERE c.organization_id=public.current_organization_id()
     AND c.profile_id=public.current_profile_id()
     AND c.status='approved'
   LIMIT 1
$fn$;
CREATE OR REPLACE FUNCTION public.current_customer_can(p_capability text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=''
AS $fn$
  SELECT auth.uid() IS NOT NULL
     AND p_capability='orders.create'
     AND public.current_customer_id() IS NOT NULL
$fn$;
CREATE OR REPLACE FUNCTION public.current_actor_has_capability(p_capability text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=''
AS $fn$
  SELECT auth.uid() IS NOT NULL AND EXISTS(
    SELECT 1
      FROM public.profiles p
      JOIN public.user_roles ur ON ur.profile_id=p.id
      JOIN public.authorization_role_capabilities rc ON rc.role=ur.role AND rc.capability_key=p_capability
      JOIN public.authorization_capabilities c ON c.capability_key=rc.capability_key AND c.is_active
     WHERE p.id=public.current_profile_id()
       AND p.auth_user_id=auth.uid()
       AND p.organization_id=public.current_organization_id()
       AND p.is_active
       AND rc.valid_from<=statement_timestamp()
       AND (rc.expires_at IS NULL OR rc.expires_at>statement_timestamp())
       AND NOT EXISTS(
         SELECT 1 FROM public.authorization_profile_denials d
          WHERE d.organization_id=p.organization_id AND d.profile_id=p.id
            AND d.capability_key=p_capability AND d.is_active
            AND (d.expires_at IS NULL OR d.expires_at>statement_timestamp())
       )
  )
$fn$;

-- Mirror the production batch-ledger invariant: aggregate balances may move only
-- when the exact per-batch on-hand/reserved totals move in the same transaction.
CREATE OR REPLACE FUNCTION public.test_assert_inventory_batch_aggregate()
RETURNS trigger LANGUAGE plpgsql SET search_path=''
AS $fn$
DECLARE v_on_hand numeric(15,3); v_reserved numeric(15,3);
BEGIN
  SELECT COALESCE(sum(b.quantity_on_hand),0),COALESCE(sum(b.quantity_reserved),0)
    INTO v_on_hand,v_reserved
    FROM public.inventory_batches b
   WHERE b.product_id=NEW.product_id AND b.warehouse_id=NEW.warehouse_id;
  IF v_on_hand<>NEW.quantity_on_hand OR v_reserved<>NEW.quantity_reserved THEN
    RAISE EXCEPTION 'inventory batch subledger mismatch: batches (%,%) != aggregate (%,%)',
      v_on_hand,v_reserved,NEW.quantity_on_hand,NEW.quantity_reserved;
  END IF;
  RETURN NEW;
END;
$fn$;
CREATE TRIGGER test_inventory_batch_aggregate_guard
AFTER UPDATE OF quantity_on_hand,quantity_reserved ON public.inventory_balances
FOR EACH ROW EXECUTE FUNCTION public.test_assert_inventory_batch_aggregate();

INSERT INTO public.organizations(id) VALUES
 ('20000000-0000-4000-8000-000000000001'),
 ('20000000-0000-4000-8000-000000000002');

INSERT INTO public.profiles(id,auth_user_id,organization_id) VALUES
 ('30000000-0000-4000-8000-000000000001','40000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000001'),
 ('30000000-0000-4000-8000-000000000002','40000000-0000-4000-8000-000000000002','20000000-0000-4000-8000-000000000001'),
 ('30000000-0000-4000-8000-000000000003','40000000-0000-4000-8000-000000000003','20000000-0000-4000-8000-000000000002'),
 ('30000000-0000-4000-8000-000000000004','40000000-0000-4000-8000-000000000004','20000000-0000-4000-8000-000000000001');
INSERT INTO public.user_roles(profile_id,role) VALUES
 ('30000000-0000-4000-8000-000000000001','admin'),
 ('30000000-0000-4000-8000-000000000002','customer'),
 ('30000000-0000-4000-8000-000000000003','customer'),
 ('30000000-0000-4000-8000-000000000004','customer');
INSERT INTO public.customers(id,organization_id,profile_id,status) VALUES
 ('50000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000001','30000000-0000-4000-8000-000000000002','approved'),
 ('50000000-0000-4000-8000-000000000002','20000000-0000-4000-8000-000000000002','30000000-0000-4000-8000-000000000003','approved'),
 ('50000000-0000-4000-8000-000000000003','20000000-0000-4000-8000-000000000001','30000000-0000-4000-8000-000000000004','approved');

INSERT INTO public.branches(id,organization_id,name) VALUES
 ('60000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000001','فرع العميل المحدد'),
 ('60000000-0000-4000-8000-000000000002','20000000-0000-4000-8000-000000000001','فرع غير مسند'),
 ('60000000-0000-4000-8000-000000000003','20000000-0000-4000-8000-000000000002','فرع مؤسسة أخرى');
INSERT INTO public.warehouses(id,organization_id,branch_id,name) VALUES
 ('61000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000001','60000000-0000-4000-8000-000000000001','مستودع الفرع المحدد'),
 ('61000000-0000-4000-8000-000000000002','20000000-0000-4000-8000-000000000001','60000000-0000-4000-8000-000000000002','مستودع فرع غير مسند'),
 ('61000000-0000-4000-8000-000000000003','20000000-0000-4000-8000-000000000002','60000000-0000-4000-8000-000000000003','مستودع مؤسسة أخرى');

INSERT INTO public.products(id,organization_id,name,item_code,unit,status,min_order_quantity,order_quantity_multiple) VALUES
 ('70000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000001','منتج اختبار الحجز','RES-001','كرتون','active',2,2),
 ('70000000-0000-4000-8000-000000000002','20000000-0000-4000-8000-000000000002','منتج مؤسسة أخرى','RES-X','كرتون','active',1,1);
INSERT INTO public.product_unit_conversions(organization_id,product_id,unit_name,base_units_per_unit) VALUES
 ('20000000-0000-4000-8000-000000000001','70000000-0000-4000-8000-000000000001','حبة',2);

INSERT INTO public.inventory_batches(
  id,organization_id,product_id,warehouse_id,received_at,expiry_date,quantity_on_hand,quantity_reserved
) VALUES
 ('80000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000001','70000000-0000-4000-8000-000000000001','61000000-0000-4000-8000-000000000001',statement_timestamp()-interval '3 days',(statement_timestamp() AT TIME ZONE 'UTC')::date+1,2,0),
 ('80000000-0000-4000-8000-000000000002','20000000-0000-4000-8000-000000000001','70000000-0000-4000-8000-000000000001','61000000-0000-4000-8000-000000000001',statement_timestamp()-interval '1 day',(statement_timestamp() AT TIME ZONE 'UTC')::date+10,10,0),
 ('80000000-0000-4000-8000-000000000003','20000000-0000-4000-8000-000000000001','70000000-0000-4000-8000-000000000001','61000000-0000-4000-8000-000000000002',statement_timestamp(),(statement_timestamp() AT TIME ZONE 'UTC')::date+5,40,0),
 ('80000000-0000-4000-8000-000000000004','20000000-0000-4000-8000-000000000002','70000000-0000-4000-8000-000000000002','61000000-0000-4000-8000-000000000003',statement_timestamp(),(statement_timestamp() AT TIME ZONE 'UTC')::date+5,50,0);
INSERT INTO public.inventory_balances(product_id,warehouse_id,quantity_on_hand,quantity_reserved) VALUES
 ('70000000-0000-4000-8000-000000000001','61000000-0000-4000-8000-000000000001',12,0),
 ('70000000-0000-4000-8000-000000000001','61000000-0000-4000-8000-000000000002',40,0),
 ('70000000-0000-4000-8000-000000000002','61000000-0000-4000-8000-000000000003',50,0);

\ir ../migrations/20261211150000_customer_item_reservations.sql
\ir ../migrations/20261211170000_customer_item_reservation_admin_settings.sql
\ir ../migrations/20261211180000_customer_item_reservation_admin_history.sql

-- The migration creates no default branch access or enabled reservation policy.
BEGIN;
SELECT set_config('app.profile_id','30000000-0000-4000-8000-000000000002',true);
SELECT set_config('app.organization_id','20000000-0000-4000-8000-000000000001',true);
SELECT set_config('request.jwt.claim.sub','40000000-0000-4000-8000-000000000002',true);
DO $no_defaults$
DECLARE v_branches jsonb;
BEGIN
  v_branches:=public.get_my_customer_reservation_branches();
  IF jsonb_array_length(v_branches->'branches')<>0 THEN
    RAISE EXCEPTION 'reservation branches must remain disabled until explicitly assigned';
  END IF;
END
$no_defaults$;
COMMIT;

-- Admin sets an explicit branch policy and an explicit customer-to-branch assignment.
BEGIN;
SELECT set_config('app.profile_id','30000000-0000-4000-8000-000000000001',true);
SELECT set_config('app.organization_id','20000000-0000-4000-8000-000000000001',true);
SELECT set_config('request.jwt.claim.sub','40000000-0000-4000-8000-000000000001',true);
SELECT public.set_customer_item_reservation_policy(
 '60000000-0000-4000-8000-000000000001',true,30,'policy-configure-000001'
);
SELECT public.set_customer_item_reservation_branch_access(
 '50000000-0000-4000-8000-000000000001','60000000-0000-4000-8000-000000000001',
 true,'branch-access-assign-000001'
);
SELECT public.set_customer_item_reservation_branch_access(
 '50000000-0000-4000-8000-000000000003','60000000-0000-4000-8000-000000000001',
 true,'branch-access-assign-000002'
);
DO $admin_replay$
DECLARE v_before integer; v_after integer;
BEGIN
  SELECT count(*)::integer INTO v_before FROM public.customer_item_reservation_events
   WHERE event_type='policy_configured';
  PERFORM public.set_customer_item_reservation_policy(
   '60000000-0000-4000-8000-000000000001',true,30,'policy-configure-000001'
  );
  SELECT count(*)::integer INTO v_after FROM public.customer_item_reservation_events
   WHERE event_type='policy_configured';
  IF v_after<>v_before THEN RAISE EXCEPTION 'policy request replay wrote another event'; END IF;
END
$admin_replay$;

DO $admin_readback$
DECLARE
  v_settings jsonb;
  v_before integer;
  v_after integer;
  v_foreign_denied boolean:=false;
BEGIN
  SELECT count(*)::integer INTO v_before FROM public.customer_item_reservation_events;
  v_settings:=public.get_admin_customer_item_reservation_settings(
    '50000000-0000-4000-8000-000000000001'
  );
  SELECT count(*)::integer INTO v_after FROM public.customer_item_reservation_events;
  IF v_after<>v_before THEN
    RAISE EXCEPTION 'admin settings readback wrote reservation events';
  END IF;
  IF v_settings->>'customer_id'<>'50000000-0000-4000-8000-000000000001'
     OR jsonb_array_length(v_settings->'branches')<>2 THEN
    RAISE EXCEPTION 'admin settings readback omitted tenant-scoped branch settings: %',v_settings;
  END IF;
  IF NOT EXISTS (
    SELECT 1
      FROM jsonb_array_elements(v_settings->'branches') b
     WHERE b->>'branch_id'='60000000-0000-4000-8000-000000000001'
       AND (b->>'policy_enabled')::boolean
       AND (b->>'assigned_to_customer')::boolean
       AND (b->>'hold_duration_minutes')::integer=30
       AND (b->>'policy_revision')::integer=1
  ) THEN
    RAISE EXCEPTION 'admin settings readback omitted the enabled, assigned branch: %',v_settings;
  END IF;
  IF NOT EXISTS (
    SELECT 1
      FROM jsonb_array_elements(v_settings->'branches') b
     WHERE b->>'branch_id'='60000000-0000-4000-8000-000000000002'
       AND NOT (b->>'policy_enabled')::boolean
       AND NOT (b->>'assigned_to_customer')::boolean
       AND b->>'hold_duration_minutes' IS NULL
       AND b->>'policy_revision' IS NULL
  ) THEN
    RAISE EXCEPTION 'admin settings readback leaked or invented a disabled branch state: %',v_settings;
  END IF;
  IF EXISTS (
    SELECT 1 FROM jsonb_array_elements(v_settings->'branches') b
     WHERE b->>'branch_id'='60000000-0000-4000-8000-000000000003'
  ) THEN
    RAISE EXCEPTION 'admin settings readback exposed another organization branch';
  END IF;

  BEGIN
    PERFORM public.get_admin_customer_item_reservation_settings(
      '50000000-0000-4000-8000-000000000002'
    );
  EXCEPTION WHEN SQLSTATE '42501' THEN v_foreign_denied:=true;
  END;
  IF NOT v_foreign_denied THEN
    RAISE EXCEPTION 'admin settings readback accepted a foreign-tenant customer';
  END IF;

END
$admin_readback$;
COMMIT;

-- An assigned buyer sees only the enabled assigned branch, cannot reserve in another
-- branch, and receives only the server-backed reservation result (not lot balances).
BEGIN;
SELECT set_config('app.profile_id','30000000-0000-4000-8000-000000000002',true);
SELECT set_config('app.organization_id','20000000-0000-4000-8000-000000000001',true);
SELECT set_config('request.jwt.claim.sub','40000000-0000-4000-8000-000000000002',true);
DO $customer_branch_scope$
DECLARE
  v_branches jsonb;
  v_denied boolean:=false;
  v_admin_read_denied boolean:=false;
  v_admin_history_denied boolean:=false;
BEGIN
  BEGIN
    PERFORM public.get_admin_customer_item_reservation_settings(
      '50000000-0000-4000-8000-000000000001'
    );
  EXCEPTION WHEN SQLSTATE '42501' THEN v_admin_read_denied:=true;
  END;
  IF NOT v_admin_read_denied THEN
    RAISE EXCEPTION 'customer role accessed admin reservation settings';
  END IF;

  BEGIN
    PERFORM public.get_admin_customer_item_reservations(
      '50000000-0000-4000-8000-000000000001',25,NULL,NULL
    );
  EXCEPTION WHEN SQLSTATE '42501' THEN v_admin_history_denied:=true;
  END;
  IF NOT v_admin_history_denied THEN
    RAISE EXCEPTION 'customer role accessed admin reservation history';
  END IF;

  v_branches:=public.get_my_customer_reservation_branches();
  IF jsonb_array_length(v_branches->'branches')<>1
     OR v_branches->'branches'->0->>'branch_id'<>'60000000-0000-4000-8000-000000000001'
     OR v_branches->'branches'->0->>'hold_duration_minutes'<>'30' THEN
    RAISE EXCEPTION 'customer branch projection leaked or omitted assigned branch: %',v_branches;
  END IF;
  BEGIN
    PERFORM public.create_customer_item_reservation(
      '70000000-0000-4000-8000-000000000001','60000000-0000-4000-8000-000000000002',
      1,'كرتون','branch-denial-key-000001'
    );
  EXCEPTION WHEN SQLSTATE '42501' THEN v_denied:=true; END;
  IF NOT v_denied THEN RAISE EXCEPTION 'customer reserved an unassigned branch'; END IF;
END
$customer_branch_scope$;
COMMIT;

-- Reserve 3 sale units (2 base units each) across the two earliest-expiring lots.
-- The exact FEFO allocation and aggregate stock move together.
BEGIN;
SELECT set_config('app.profile_id','30000000-0000-4000-8000-000000000002',true);
SELECT set_config('app.organization_id','20000000-0000-4000-8000-000000000001',true);
SELECT set_config('request.jwt.claim.sub','40000000-0000-4000-8000-000000000002',true);
DO $create_reservation$
DECLARE
  v_result jsonb;
  v_replay jsonb;
  v_id uuid;
  v_total numeric(15,3);
  v_first numeric(15,3);
  v_second numeric(15,3);
  v_balance numeric(15,3);
  v_denied boolean:=false;
BEGIN
  v_result:=public.create_customer_item_reservation(
    '70000000-0000-4000-8000-000000000001','60000000-0000-4000-8000-000000000001',
    3,'حبة','customer-create-reservation-0001'
  );
  v_id:=(v_result->>'reservation_id')::uuid;
  IF v_result->>'status'<>'active' OR v_result->>'idempotent_replay'<>'false'
     OR (v_result->>'quantity')::numeric<>3 OR v_result->>'unit_name'<>'حبة' THEN
    RAISE EXCEPTION 'reservation response is incorrect: %',v_result;
  END IF;
  v_replay:=public.create_customer_item_reservation(
    '70000000-0000-4000-8000-000000000001','60000000-0000-4000-8000-000000000001',
    3,'حبة','customer-create-reservation-0001'
  );
  IF v_replay->>'reservation_id'<>v_id::text OR v_replay->>'idempotent_replay'<>'true' THEN
    RAISE EXCEPTION 'lost-ack retry did not return original reservation: %',v_replay;
  END IF;
  BEGIN
    PERFORM public.create_customer_item_reservation(
      '70000000-0000-4000-8000-000000000001','60000000-0000-4000-8000-000000000001',
      4,'حبة','customer-create-reservation-0001'
    );
  EXCEPTION WHEN SQLSTATE '23505' THEN v_denied:=true; END;
  IF NOT v_denied THEN RAISE EXCEPTION 'reservation idempotency key accepted changed payload'; END IF;

  v_denied:=false;
  BEGIN
    PERFORM public.create_customer_item_reservation(
      '70000000-0000-4000-8000-000000000001','60000000-0000-4000-8000-000000000001',
      100,'كرتون','customer-overstock-key-0001'
    );
  EXCEPTION WHEN SQLSTATE '22023' THEN v_denied:=true; END;
  IF NOT v_denied THEN RAISE EXCEPTION 'overstock request created a reservation'; END IF;
  IF EXISTS(SELECT 1 FROM public.customer_item_reservations WHERE idempotency_key='customer-overstock-key-0001') THEN
    RAISE EXCEPTION 'failed overstock request left a partial reservation record';
  END IF;

  v_denied:=false;
  BEGIN
    PERFORM public.create_customer_item_reservation(
      '70000000-0000-4000-8000-000000000001','60000000-0000-4000-8000-000000000001',
      1.5,'حبة','customer-multiple-key-0001'
    );
  EXCEPTION WHEN SQLSTATE '22023' THEN v_denied:=true; END;
  IF NOT v_denied THEN RAISE EXCEPTION 'converted base quantity bypassed product order multiple'; END IF;

  v_denied:=false;
  BEGIN
    PERFORM public.create_customer_item_reservation(
      '70000000-0000-4000-8000-000000000001','60000000-0000-4000-8000-000000000001',
      1.0004,'حبة','customer-precision-key-001'
    );
  EXCEPTION WHEN SQLSTATE '22023' THEN v_denied:=true; END;
  IF NOT v_denied THEN RAISE EXCEPTION 'inexact sale unit quantity was rounded and accepted'; END IF;

  SELECT sum(quantity) INTO v_total FROM public.customer_item_reservation_batches WHERE reservation_id=v_id;
  SELECT quantity INTO v_first FROM public.customer_item_reservation_batches
   WHERE reservation_id=v_id AND inventory_batch_id='80000000-0000-4000-8000-000000000001';
  SELECT quantity INTO v_second FROM public.customer_item_reservation_batches
   WHERE reservation_id=v_id AND inventory_batch_id='80000000-0000-4000-8000-000000000002';
  SELECT quantity_reserved INTO v_balance FROM public.inventory_balances
   WHERE product_id='70000000-0000-4000-8000-000000000001'
     AND warehouse_id='61000000-0000-4000-8000-000000000001';
  IF v_total<>6 OR v_first<>2 OR v_second<>4 OR v_balance<>6 THEN
    RAISE EXCEPTION 'FEFO/unit conversion allocation mismatch: total %, first %, second %, aggregate %',
      v_total,v_first,v_second,v_balance;
  END IF;
  IF (SELECT quantity_reserved FROM public.inventory_balances
       WHERE product_id='70000000-0000-4000-8000-000000000001'
         AND warehouse_id='61000000-0000-4000-8000-000000000002')<>0 THEN
    RAISE EXCEPTION 'unassigned branch stock was reserved';
  END IF;
END
$create_reservation$;
COMMIT;

-- A cancellation releases the same exact batch allocations and is replay-safe.
BEGIN;
SELECT set_config('app.profile_id','30000000-0000-4000-8000-000000000002',true);
SELECT set_config('app.organization_id','20000000-0000-4000-8000-000000000001',true);
SELECT set_config('request.jwt.claim.sub','40000000-0000-4000-8000-000000000002',true);
DO $cancel_reservation$
DECLARE
  v_id uuid;
  v_result jsonb;
  v_replay jsonb;
BEGIN
  SELECT id INTO v_id FROM public.customer_item_reservations
   WHERE idempotency_key='customer-create-reservation-0001';
  v_result:=public.cancel_my_customer_item_reservation(v_id,'customer-cancel-reservation-0001');
  v_replay:=public.cancel_my_customer_item_reservation(v_id,'customer-cancel-reservation-0001');
  IF v_result->>'status'<>'cancelled' OR v_result->>'cancelled'<>'true'
     OR v_replay->>'status'<>'cancelled' THEN
    RAISE EXCEPTION 'customer reservation cancellation/replay failed: %, %',v_result,v_replay;
  END IF;
  IF EXISTS(SELECT 1 FROM public.customer_item_reservation_batches l
    JOIN public.inventory_batches b ON b.id=l.inventory_batch_id
    WHERE l.reservation_id=v_id AND b.quantity_reserved<>0) THEN
    RAISE EXCEPTION 'cancel did not release the original FEFO batch reservations';
  END IF;
  IF (SELECT quantity_reserved FROM public.inventory_balances
       WHERE product_id='70000000-0000-4000-8000-000000000001'
         AND warehouse_id='61000000-0000-4000-8000-000000000001')<>0 THEN
    RAISE EXCEPTION 'cancel did not restore aggregate available stock';
  END IF;
END
$cancel_reservation$;
COMMIT;

-- Expiration can be run by the service role and releases exact batch reservations.
BEGIN;
SELECT set_config('app.profile_id','30000000-0000-4000-8000-000000000002',true);
SELECT set_config('app.organization_id','20000000-0000-4000-8000-000000000001',true);
SELECT set_config('request.jwt.claim.sub','40000000-0000-4000-8000-000000000002',true);
DO $create_expiring_reservation$
DECLARE v_id uuid;
BEGIN
  v_id:=(public.create_customer_item_reservation(
    '70000000-0000-4000-8000-000000000001','60000000-0000-4000-8000-000000000001',
    1,'حبة','customer-expiry-reservation-001'
  )->>'reservation_id')::uuid;
  UPDATE public.customer_item_reservations
     SET created_at=statement_timestamp()-interval '2 seconds',
         expires_at=statement_timestamp()-interval '1 second'
   WHERE id=v_id;
END
$create_expiring_reservation$;
SELECT set_config('request.jwt.claim.role','service_role',true);
DO $expire_reservation$
DECLARE v_result jsonb;
BEGIN
  v_result:=public.expire_customer_item_reservations(200);
  IF (v_result->>'expired')::integer<>1 THEN RAISE EXCEPTION 'service expiry did not expire one stale reservation: %',v_result; END IF;
  IF EXISTS(SELECT 1 FROM public.customer_item_reservations WHERE status='active' AND expires_at<=statement_timestamp()) THEN
    RAISE EXCEPTION 'expired reservations remain active';
  END IF;
  IF (SELECT quantity_reserved FROM public.inventory_balances
       WHERE product_id='70000000-0000-4000-8000-000000000001'
         AND warehouse_id='61000000-0000-4000-8000-000000000001')<>0 THEN
    RAISE EXCEPTION 'expiry did not release reserved inventory';
  END IF;
END
$expire_reservation$;
COMMIT;

-- A linked customer hold becomes the order's existing lot reservation, not a
-- second stock reservation. Replaying order reservation is also idempotent.
BEGIN;
SELECT set_config('app.profile_id','30000000-0000-4000-8000-000000000002',true);
SELECT set_config('app.organization_id','20000000-0000-4000-8000-000000000001',true);
SELECT set_config('request.jwt.claim.sub','40000000-0000-4000-8000-000000000002',true);
DO $link_reservation$
DECLARE
  v_res uuid;
  v_order uuid:='90000000-0000-4000-8000-000000000001';
  v_result jsonb;
BEGIN
  v_res:=(public.create_customer_item_reservation(
    '70000000-0000-4000-8000-000000000001','60000000-0000-4000-8000-000000000001',
    1,'حبة','customer-order-reservation-001'
  )->>'reservation_id')::uuid;
  INSERT INTO public.orders(id,organization_id,customer_id,order_number,status)
  VALUES(v_order,'20000000-0000-4000-8000-000000000001','50000000-0000-4000-8000-000000000001','RES-ORDER-1','pending');
  INSERT INTO public.order_items(order_id,product_id,quantity,unit_snapshot)
  VALUES(v_order,'70000000-0000-4000-8000-000000000001',2,'كرتون');
  v_result:=public.link_my_customer_item_reservation_to_order(
    v_res,v_order,'customer-link-reservation-001'
  );
  IF v_result->>'status'<>'linked' THEN RAISE EXCEPTION 'customer reservation was not linked: %',v_result; END IF;
END
$link_reservation$;
SELECT set_config('app.profile_id','30000000-0000-4000-8000-000000000001',true);
SELECT set_config('app.organization_id','20000000-0000-4000-8000-000000000001',true);
SELECT set_config('request.jwt.claim.sub','40000000-0000-4000-8000-000000000001',true);
DO $transfer_reservation$
DECLARE
  v_reserved_before numeric(15,3);
  v_reserved_after numeric(15,3);
  v_res uuid;
  v_count integer;
BEGIN
  SELECT quantity_reserved INTO v_reserved_before FROM public.inventory_balances
   WHERE product_id='70000000-0000-4000-8000-000000000001'
     AND warehouse_id='61000000-0000-4000-8000-000000000001';
  SELECT id INTO v_res FROM public.customer_item_reservations
   WHERE idempotency_key='customer-order-reservation-001';
  PERFORM public.reserve_order_inventory('90000000-0000-4000-8000-000000000001');
  SELECT quantity_reserved INTO v_reserved_after FROM public.inventory_balances
   WHERE product_id='70000000-0000-4000-8000-000000000001'
     AND warehouse_id='61000000-0000-4000-8000-000000000001';
  IF v_reserved_after<>v_reserved_before THEN
    RAISE EXCEPTION 'link conversion double-reserved stock: before %, after %',v_reserved_before,v_reserved_after;
  END IF;
  IF (SELECT status FROM public.customer_item_reservations WHERE id=v_res)<>'converted' THEN
    RAISE EXCEPTION 'customer hold did not enter converted status';
  END IF;
  SELECT count(*)::integer INTO v_count FROM public.inventory_movements
   WHERE reference_type='order' AND reference_id='90000000-0000-4000-8000-000000000001'
     AND movement_type='reserve' AND product_id='70000000-0000-4000-8000-000000000001';
  IF v_count<>1 OR (SELECT sum(quantity) FROM public.inventory_movements
   WHERE reference_type='order' AND reference_id='90000000-0000-4000-8000-000000000001'
     AND movement_type='reserve')<>2 THEN
    RAISE EXCEPTION 'order does not own exactly the original FEFO batch reservation';
  END IF;
  PERFORM public.reserve_order_inventory('90000000-0000-4000-8000-000000000001');
  IF (SELECT count(*) FROM public.inventory_movements
    WHERE reference_type='order' AND reference_id='90000000-0000-4000-8000-000000000001'
      AND movement_type='reserve')<>1 THEN
    RAISE EXCEPTION 'replaying order reservation duplicated the stock hold';
  END IF;
END
$transfer_reservation$;
COMMIT;

-- Admin history is read after a linked reservation exists and before the
-- explicit admin capability-denial scenario later in this acceptance run.
BEGIN;
SELECT set_config('app.profile_id','30000000-0000-4000-8000-000000000001',true);
SELECT set_config('app.organization_id','20000000-0000-4000-8000-000000000001',true);
SELECT set_config('request.jwt.claim.sub','40000000-0000-4000-8000-000000000001',true);
DO $admin_reservation_history$
DECLARE
  v_page jsonb;
  v_next jsonb;
  v_before integer;
  v_after integer;
  v_foreign_denied boolean:=false;
  v_limit_denied boolean:=false;
  v_cursor_denied boolean:=false;
  v_first_id text;
BEGIN
  SELECT count(*)::integer INTO v_before
    FROM public.customer_item_reservation_events
   WHERE organization_id='20000000-0000-4000-8000-000000000001'
     AND customer_id='50000000-0000-4000-8000-000000000001';

  v_page:=public.get_admin_customer_item_reservations(
    '50000000-0000-4000-8000-000000000001',1,NULL,NULL
  );
  IF v_page->>'customer_id'<>'50000000-0000-4000-8000-000000000001'
     OR jsonb_array_length(v_page->'reservations')<>1
     OR v_page->>'has_more'<>'true'
     OR jsonb_typeof(v_page->'next_cursor')<>'object' THEN
    RAISE EXCEPTION 'admin reservation history first page/cursor is invalid: %',v_page;
  END IF;

  v_first_id:=v_page->'reservations'->0->>'reservation_id';
  IF v_page->'reservations'->0->>'status'<>'converted'
     OR v_page->'reservations'->0->>'order_number'<>'RES-ORDER-1'
     OR v_page->'reservations'->0->>'product_name'<>'منتج اختبار الحجز'
     OR v_page->'reservations'->0->>'branch_name'<>'فرع العميل المحدد' THEN
    RAISE EXCEPTION 'admin reservation history omitted exact order/product/branch source: %',v_page;
  END IF;

  v_next:=public.get_admin_customer_item_reservations(
    '50000000-0000-4000-8000-000000000001',25,
    (v_page->'next_cursor'->>'created_at')::timestamptz,
    (v_page->'next_cursor'->>'id')::uuid
  );
  IF jsonb_array_length(v_next->'reservations')<1
     OR EXISTS (
       SELECT 1 FROM jsonb_array_elements(v_next->'reservations') x
        WHERE x->>'reservation_id'=v_first_id
     ) THEN
    RAISE EXCEPTION 'admin reservation history keyset paging duplicated or omitted rows: %',v_next;
  END IF;
  IF v_next->>'has_more'<>'false'
     OR v_next->'next_cursor'<>'null'::jsonb THEN
    RAISE EXCEPTION 'admin reservation history terminal page has an unexpected cursor: %',v_next;
  END IF;

  BEGIN
    PERFORM public.get_admin_customer_item_reservations(
      '50000000-0000-4000-8000-000000000001',101,NULL,NULL
    );
  EXCEPTION WHEN SQLSTATE '22023' THEN v_limit_denied:=true;
  END;
  IF NOT v_limit_denied THEN
    RAISE EXCEPTION 'admin reservation history accepted an oversized page';
  END IF;

  BEGIN
    PERFORM public.get_admin_customer_item_reservations(
      '50000000-0000-4000-8000-000000000001',25,NULL,
      '60000000-0000-4000-8000-000000000001'
    );
  EXCEPTION WHEN SQLSTATE '22023' THEN v_cursor_denied:=true;
  END;
  IF NOT v_cursor_denied THEN
    RAISE EXCEPTION 'admin reservation history accepted a partial cursor';
  END IF;

  BEGIN
    PERFORM public.get_admin_customer_item_reservations(
      '50000000-0000-4000-8000-000000000002',25,NULL,NULL
    );
  EXCEPTION WHEN SQLSTATE '42501' THEN v_foreign_denied:=true;
  END;
  IF NOT v_foreign_denied THEN
    RAISE EXCEPTION 'admin reservation history accepted a foreign-tenant customer';
  END IF;

  SELECT count(*)::integer INTO v_after
    FROM public.customer_item_reservation_events
   WHERE organization_id='20000000-0000-4000-8000-000000000001'
     AND customer_id='50000000-0000-4000-8000-000000000001';
  IF v_after<>v_before THEN
    RAISE EXCEPTION 'admin reservation history read changed the audit ledger';
  END IF;
END
$admin_reservation_history$;
COMMIT;

-- Cross-tenant callers cannot read or cancel another company's reservation.
BEGIN;
SELECT set_config('app.profile_id','30000000-0000-4000-8000-000000000003',true);
SELECT set_config('app.organization_id','20000000-0000-4000-8000-000000000002',true);
SELECT set_config('request.jwt.claim.sub','40000000-0000-4000-8000-000000000003',true);
DO $tenant_isolation$
DECLARE v_my jsonb; v_denied boolean:=false; v_foreign_reservation uuid;
BEGIN
  SELECT id INTO v_foreign_reservation FROM public.customer_item_reservations
   WHERE idempotency_key='customer-order-reservation-001';
  v_my:=public.get_my_customer_item_reservations();
  IF jsonb_array_length(v_my->'reservations')<>0 THEN
    RAISE EXCEPTION 'customer wallet leaked another organization reservation';
  END IF;
  BEGIN
    PERFORM public.cancel_my_customer_item_reservation(
      v_foreign_reservation,'cross-tenant-cancel-00001'
    );
  EXCEPTION WHEN SQLSTATE '42501' THEN v_denied:=true; END;
  IF NOT v_denied THEN RAISE EXCEPTION 'cross-tenant cancellation was not denied'; END IF;
  IF jsonb_array_length((public.get_my_customer_reservation_branches())->'branches')<>0 THEN
    RAISE EXCEPTION 'customer saw another tenant branch access';
  END IF;
END
$tenant_isolation$;
COMMIT;

-- Explicit profile denials override the admin role capability.
BEGIN;
SELECT set_config('app.profile_id','30000000-0000-4000-8000-000000000001',true);
SELECT set_config('app.organization_id','20000000-0000-4000-8000-000000000001',true);
SELECT set_config('request.jwt.claim.sub','40000000-0000-4000-8000-000000000001',true);
INSERT INTO public.authorization_profile_denials(organization_id,profile_id,capability_key,is_active)
VALUES('20000000-0000-4000-8000-000000000001','30000000-0000-4000-8000-000000000001','inventory.customer_reservation.manage',true);
DO $explicit_denial$
DECLARE v_denied boolean:=false;
BEGIN
  BEGIN
    PERFORM public.set_customer_item_reservation_policy(
      '60000000-0000-4000-8000-000000000001',false,NULL,'policy-denied-key-000001'
    );
  EXCEPTION WHEN SQLSTATE '42501' THEN v_denied:=true; END;
  IF NOT v_denied THEN RAISE EXCEPTION 'explicit Authorization V2 profile denial was ignored'; END IF;
END
$explicit_denial$;
COMMIT;

DO $acl$
BEGIN
  IF NOT (
    SELECT bool_and(c.relrowsecurity)
      FROM pg_class c
     WHERE c.oid IN (
       'public.customer_item_reservation_policies'::regclass,
       'public.customer_item_reservation_branch_access'::regclass,
       'public.customer_item_reservations'::regclass,
       'public.customer_item_reservation_batches'::regclass,
       'public.customer_item_reservation_events'::regclass
     )
  ) THEN
    RAISE EXCEPTION 'reservation tables must all have RLS enabled';
  END IF;
  IF has_table_privilege('authenticated','public.customer_item_reservations','SELECT')
     OR has_table_privilege('authenticated','public.customer_item_reservation_batches','SELECT')
     OR has_table_privilege('authenticated','public.customer_item_reservation_events','SELECT') THEN
    RAISE EXCEPTION 'authenticated users have direct reservation ledger access';
  END IF;
  IF has_table_privilege('authenticated','public.customer_item_reservation_policies','SELECT')
     OR has_table_privilege('authenticated','public.customer_item_reservation_branch_access','SELECT') THEN
    RAISE EXCEPTION 'authenticated users have direct policy or branch assignment table access';
  END IF;
  IF has_function_privilege('authenticated','public.expire_customer_item_reservations(integer)','EXECUTE') THEN
    RAISE EXCEPTION 'customer can invoke global reservation expiry';
  END IF;
  IF NOT has_function_privilege('authenticated',
       'public.get_admin_customer_item_reservations(uuid,integer,timestamp with time zone,uuid)','EXECUTE')
     OR has_function_privilege('anon',
       'public.get_admin_customer_item_reservations(uuid,integer,timestamp with time zone,uuid)','EXECUTE')
     OR has_function_privilege('service_role',
       'public.get_admin_customer_item_reservations(uuid,integer,timestamp with time zone,uuid)','EXECUTE') THEN
    RAISE EXCEPTION 'admin reservation history RPC ACL is not restricted to authenticated callers';
  END IF;
END
$acl$;



\echo 'PASS customer item reservations: explicit branch policy and assignment, admin Customer 360 keyset history, paging and tenant isolation, exact sale-unit conversion, FEFO allocation, idempotent retries, cancel/expiry release, order transfer, RLS and restricted RPC access.'
