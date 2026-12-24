-- PostgreSQL 17 acceptance for tenant-scoped customer order shipment tracking.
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
CREATE SCHEMA IF NOT EXISTS extensions;

DO $roles$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='anon') THEN
    CREATE ROLE anon NOLOGIN;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='authenticated') THEN
    CREATE ROLE authenticated NOLOGIN;
  END IF;
END
$roles$;

CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

DO $auth_uid$
BEGIN
  IF pg_catalog.to_regprocedure('auth.uid()') IS NULL THEN
    EXECUTE $ddl$
      CREATE FUNCTION auth.uid()
      RETURNS uuid
      LANGUAGE sql
      STABLE
      SECURITY DEFINER
      SET search_path=''
      AS $function$
        SELECT nullif(pg_catalog.current_setting('request.jwt.claim.sub',true),'')::uuid
      $function$
    $ddl$;
  END IF;
END
$auth_uid$;

CREATE TABLE public.organizations(id uuid PRIMARY KEY);
CREATE TABLE public.profiles(
  id uuid PRIMARY KEY,
  auth_user_id uuid NOT NULL UNIQUE,
  organization_id uuid NOT NULL REFERENCES public.organizations(id),
  is_active boolean NOT NULL DEFAULT true
);
CREATE TABLE public.user_roles(
  profile_id uuid NOT NULL REFERENCES public.profiles(id),
  role text NOT NULL,
  UNIQUE(profile_id,role)
);
CREATE TABLE public.authorization_capabilities(
  capability_key text PRIMARY KEY,
  domain text NOT NULL,
  resource text NOT NULL,
  action text NOT NULL,
  sensitivity text NOT NULL,
  scope_kind text NOT NULL,
  approval_mode text NOT NULL DEFAULT 'none',
  separation_of_duties boolean NOT NULL DEFAULT false,
  state_requirements jsonb NOT NULL DEFAULT '{}'::jsonb,
  legacy_operation_id text UNIQUE,
  is_active boolean NOT NULL DEFAULT true
);
CREATE TABLE public.authorization_role_capabilities(
  role text NOT NULL,
  capability_key text NOT NULL REFERENCES public.authorization_capabilities(capability_key),
  grant_source text NOT NULL,
  PRIMARY KEY(role,capability_key)
);
CREATE TABLE public.authorization_profile_denials(
  organization_id uuid NOT NULL,
  profile_id uuid NOT NULL,
  capability_key text NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  PRIMARY KEY(organization_id,profile_id,capability_key)
);
CREATE TABLE public.customers(
  id uuid PRIMARY KEY,
  organization_id uuid NOT NULL REFERENCES public.organizations(id),
  profile_id uuid NOT NULL REFERENCES public.profiles(id),
  status text NOT NULL DEFAULT 'approved'
);
CREATE TABLE public.orders(
  id uuid PRIMARY KEY,
  organization_id uuid NOT NULL REFERENCES public.organizations(id),
  customer_id uuid NOT NULL REFERENCES public.customers(id),
  order_number text NOT NULL,
  status text NOT NULL
);
CREATE TABLE public.audit_logs(
  id uuid PRIMARY KEY DEFAULT pg_catalog.gen_random_uuid(),
  organization_id uuid NOT NULL,
  actor_id uuid NOT NULL,
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id uuid NOT NULL,
  old_value jsonb,
  new_value jsonb,
  created_at timestamptz NOT NULL DEFAULT pg_catalog.clock_timestamp()
);

CREATE OR REPLACE FUNCTION public.current_profile_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path=''
AS $function$
  SELECT nullif(pg_catalog.current_setting('app.profile_id',true),'')::uuid
$function$;

CREATE OR REPLACE FUNCTION public.current_organization_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path=''
AS $function$
  SELECT nullif(pg_catalog.current_setting('app.organization_id',true),'')::uuid
$function$;

CREATE OR REPLACE FUNCTION public.current_customer_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path=''
AS $function$
  SELECT c.id
    FROM public.customers c
   WHERE c.profile_id=public.current_profile_id()
     AND c.organization_id=public.current_organization_id()
     AND c.status='approved'
$function$;

CREATE OR REPLACE FUNCTION public.current_customer_can(p_capability text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path=''
AS $function$
  SELECT auth.uid() IS NOT NULL
     AND p_capability='orders.read'
     AND public.current_customer_id() IS NOT NULL
$function$;

CREATE OR REPLACE FUNCTION public.current_actor_has_capability(p_capability_key text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path=''
AS $function$
  SELECT auth.uid() IS NOT NULL
     AND EXISTS (
       SELECT 1
         FROM public.profiles p
         JOIN public.user_roles r ON r.profile_id=p.id
         JOIN public.authorization_role_capabilities rc
           ON rc.role=r.role AND rc.capability_key=p_capability_key
         JOIN public.authorization_capabilities c
           ON c.capability_key=rc.capability_key AND c.is_active
        WHERE p.id=public.current_profile_id()
          AND p.auth_user_id=auth.uid()
          AND p.organization_id=public.current_organization_id()
          AND p.is_active
          AND NOT EXISTS (
            SELECT 1 FROM public.authorization_profile_denials d
             WHERE d.organization_id=p.organization_id
               AND d.profile_id=p.id
               AND d.capability_key=p_capability_key
               AND d.is_active
          )
     )
$function$;
GRANT EXECUTE ON FUNCTION public.current_actor_has_capability(text) TO authenticated;

CREATE OR REPLACE FUNCTION public.is_staff()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path=''
AS $function$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles r
     WHERE r.profile_id=public.current_profile_id()
       AND r.role IN ('admin','manager','staff')
  )
$function$;

GRANT USAGE ON SCHEMA public,auth,extensions TO authenticated;
GRANT EXECUTE ON FUNCTION auth.uid() TO authenticated;

INSERT INTO public.organizations(id) VALUES
 ('20000000-0000-4000-8000-000000000001'),
 ('20000000-0000-4000-8000-000000000002');

INSERT INTO public.profiles(id,auth_user_id,organization_id,is_active) VALUES
 ('30000000-0000-4000-8000-000000000001','40000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000001',true),
 ('30000000-0000-4000-8000-000000000002','40000000-0000-4000-8000-000000000002','20000000-0000-4000-8000-000000000002',true),
 ('30000000-0000-4000-8000-000000000003','40000000-0000-4000-8000-000000000003','20000000-0000-4000-8000-000000000001',true),
 ('30000000-0000-4000-8000-000000000004','40000000-0000-4000-8000-000000000004','20000000-0000-4000-8000-000000000002',true),
 ('30000000-0000-4000-8000-000000000005','40000000-0000-4000-8000-000000000005','20000000-0000-4000-8000-000000000001',true),
 ('30000000-0000-4000-8000-000000000006','40000000-0000-4000-8000-000000000006','20000000-0000-4000-8000-000000000001',true),
 ('30000000-0000-4000-8000-000000000007','40000000-0000-4000-8000-000000000007','20000000-0000-4000-8000-000000000001',true);

INSERT INTO public.user_roles(profile_id,role) VALUES
 ('30000000-0000-4000-8000-000000000001','admin'),
 ('30000000-0000-4000-8000-000000000002','admin'),
 ('30000000-0000-4000-8000-000000000003','customer'),
 ('30000000-0000-4000-8000-000000000004','customer'),
 ('30000000-0000-4000-8000-000000000005','manager'),
 ('30000000-0000-4000-8000-000000000006','staff'),
 ('30000000-0000-4000-8000-000000000007','accountant');

INSERT INTO public.customers(id,organization_id,profile_id,status) VALUES
 ('50000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000001','30000000-0000-4000-8000-000000000003','approved'),
 ('50000000-0000-4000-8000-000000000002','20000000-0000-4000-8000-000000000002','30000000-0000-4000-8000-000000000004','approved');

INSERT INTO public.orders(id,organization_id,customer_id,order_number,status) VALUES
 ('60000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000001','50000000-0000-4000-8000-000000000001','ORD-A-001','confirmed'),
 ('60000000-0000-4000-8000-000000000002','20000000-0000-4000-8000-000000000001','50000000-0000-4000-8000-000000000001','ORD-A-002','confirmed'),
 ('60000000-0000-4000-8000-000000000003','20000000-0000-4000-8000-000000000002','50000000-0000-4000-8000-000000000002','ORD-B-001','confirmed');

\ir ../migrations/20261211110000_customer_order_shipment_tracking.sql

DO $capability_catalog$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.authorization_capabilities
     WHERE capability_key='orders.shipment.manage' AND is_active
  ) THEN
    RAISE EXCEPTION 'Shipment management capability must be active.';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.authorization_role_capabilities WHERE role='admin' AND capability_key='orders.shipment.manage')
     OR NOT EXISTS (SELECT 1 FROM public.authorization_role_capabilities WHERE role='manager' AND capability_key='orders.shipment.manage')
     OR NOT EXISTS (SELECT 1 FROM public.authorization_role_capabilities WHERE role='staff' AND capability_key='orders.shipment.manage') THEN
    RAISE EXCEPTION 'Admin, manager and staff must receive the shipment capability.';
  END IF;
  IF EXISTS (
    SELECT 1 FROM public.authorization_role_capabilities
     WHERE capability_key='orders.shipment.manage'
       AND role NOT IN ('admin','manager','staff')
  ) THEN
    RAISE EXCEPTION 'Customer, customer-manager and accountant must not receive shipment capability.';
  END IF;
END
$capability_catalog$;

INSERT INTO public.authorization_profile_denials(organization_id,profile_id,capability_key,is_active)
VALUES('20000000-0000-4000-8000-000000000001',
       '30000000-0000-4000-8000-000000000005',
       'orders.shipment.manage',true);

SET ROLE authenticated;
DO $staff_contract$
DECLARE
  v_now timestamptz:=pg_catalog.clock_timestamp();
  v_eta timestamptz:=pg_catalog.clock_timestamp()+interval '1 day';
  v_first jsonb;
  v_replay jsonb;
  v_dispatched jsonb;
  v_transit jsonb;
  v_delivered jsonb;
  v_second_shipment jsonb;
  v_shipment_id uuid;
  v_rejected boolean;
  v_count integer;
BEGIN
  PERFORM pg_catalog.set_config('app.profile_id','30000000-0000-4000-8000-000000000001',false);
  PERFORM pg_catalog.set_config('app.organization_id','20000000-0000-4000-8000-000000000001',false);
  PERFORM pg_catalog.set_config('request.jwt.claim.sub','40000000-0000-4000-8000-000000000001',false);

  IF NOT has_function_privilege('authenticated',
       'public.record_customer_order_shipment_event(uuid,text,text,uuid,text,text,timestamptz,text,timestamptz)','EXECUTE')
     OR has_function_privilege('anon',
       'public.record_customer_order_shipment_event(uuid,text,text,uuid,text,text,timestamptz,text,timestamptz)','EXECUTE')
     OR has_table_privilege('authenticated','public.customer_order_shipments','SELECT')
     OR has_table_privilege('authenticated','public.customer_order_shipment_events','SELECT')
     OR has_table_privilege('authenticated','public.customer_order_shipment_events','INSERT') THEN
    RAISE EXCEPTION 'Shipment commands must be authenticated RPC-only; direct table access is forbidden.';
  END IF;

  v_first:=public.record_customer_order_shipment_event(
    '60000000-0000-4000-8000-000000000001',
    'prepared',
    'staff-ship-event-key-0001',
    NULL,
    'ناقِل الأغبري',
    'TRK-1001',
    v_eta,
    'تم تجهيز الشحنة',
    v_now
  );
  v_shipment_id:=(v_first->>'shipment_id')::uuid;

  IF (v_first->>'replayed')::boolean IS DISTINCT FROM false
     OR v_first->>'event_type'<>'prepared'
     OR v_first->>'tracking_reference'<>'TRK-1001'
     OR (v_first->>'estimated_delivery_at')::timestamptz IS DISTINCT FROM v_eta THEN
    RAISE EXCEPTION 'Initial shipment registration did not return its persisted server result: %',v_first;
  END IF;

  v_replay:=public.record_customer_order_shipment_event(
    '60000000-0000-4000-8000-000000000001',
    'prepared',
    'staff-ship-event-key-0001',
    NULL,
    'ناقِل الأغبري',
    'TRK-1001',
    v_eta,
    'تم تجهيز الشحنة',
    v_now
  );
  IF v_replay->>'event_id' IS DISTINCT FROM v_first->>'event_id'
     OR v_replay->>'shipment_id' IS DISTINCT FROM v_first->>'shipment_id'
     OR (v_replay->>'replayed')::boolean IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'Exact shipment retry must return the same persisted shipment and event: %',v_replay;
  END IF;

  v_rejected:=false;
  BEGIN
    PERFORM public.record_customer_order_shipment_event(
      '60000000-0000-4000-8000-000000000001',
      'prepared',
      'staff-ship-event-key-0001',
      NULL,
      'ناقِل الأغبري',
      'TRK-1001',
      v_eta,
      'رسالة مختلفة للمفتاح نفسه',
      v_now
    );
  EXCEPTION WHEN SQLSTATE '23505' THEN v_rejected:=true;
  END;
  IF NOT v_rejected THEN
    RAISE EXCEPTION 'Same shipment key with changed customer message must be rejected.';
  END IF;

  v_rejected:=false;
  BEGIN
    PERFORM public.record_customer_order_shipment_event(
      '60000000-0000-4000-8000-000000000001',
      'delivered',
      'staff-ship-event-key-0002',
      v_shipment_id,
      NULL,NULL,NULL,'تم التسليم',v_now+interval '30 seconds'
    );
  EXCEPTION WHEN SQLSTATE '22023' THEN v_rejected:=true;
  END;
  IF NOT v_rejected THEN
    RAISE EXCEPTION 'A shipment cannot jump from prepared directly to delivered.';
  END IF;

  v_dispatched:=public.record_customer_order_shipment_event(
    '60000000-0000-4000-8000-000000000001',
    'dispatched',
    'staff-ship-event-key-0003',
    v_shipment_id,
    NULL,NULL,NULL,
    'غادرت الشحنة نقطة الإرسال',
    v_now+interval '1 minute'
  );
  IF v_dispatched->>'tracking_reference'<>'TRK-1001'
     OR (v_dispatched->>'estimated_delivery_at')::timestamptz IS DISTINCT FROM v_eta THEN
    RAISE EXCEPTION 'Omitted tracking or ETA updates must preserve the known shipment facts.';
  END IF;

  v_rejected:=false;
  BEGIN
    PERFORM public.record_customer_order_shipment_event(
      '60000000-0000-4000-8000-000000000001',
      'in_transit',
      'staff-ship-event-key-0004',
      v_shipment_id,
      NULL,NULL,NULL,NULL,
      v_now+interval '30 seconds'
    );
  EXCEPTION WHEN SQLSTATE '22023' THEN v_rejected:=true;
  END;
  IF NOT v_rejected THEN
    RAISE EXCEPTION 'Shipment event chronology must not move backwards.';
  END IF;

  v_transit:=public.record_customer_order_shipment_event(
    '60000000-0000-4000-8000-000000000001',
    'in_transit',
    'staff-ship-event-key-0005',
    v_shipment_id,
    NULL,NULL,NULL,
    'الشحنة في الطريق',
    v_now+interval '2 minutes'
  );

  v_delivered:=public.record_customer_order_shipment_event(
    '60000000-0000-4000-8000-000000000001',
    'delivered',
    'staff-ship-event-key-0006',
    v_shipment_id,
    NULL,NULL,NULL,
    'تم التسليم للعميل',
    v_now+interval '3 minutes'
  );

  v_rejected:=false;
  BEGIN
    PERFORM public.record_customer_order_shipment_event(
      '60000000-0000-4000-8000-000000000001',
      'in_transit',
      'staff-ship-event-key-0007',
      v_shipment_id,
      NULL,NULL,NULL,NULL,
      v_now+interval '4 minutes'
    );
  EXCEPTION WHEN SQLSTATE '22023' THEN v_rejected:=true;
  END;
  IF NOT v_rejected THEN
    RAISE EXCEPTION 'Delivered shipment must be terminal.';
  END IF;

  -- A single order can be split into separately tracked shipments.
  v_second_shipment:=public.record_customer_order_shipment_event(
    '60000000-0000-4000-8000-000000000001',
    'dispatched',
    'staff-ship-event-key-0008',
    NULL,
    NULL,
    'TRK-1002',
    NULL,
    'شحنة ثانية من الطلب',
    v_now+interval '1 minute'
  );
  IF v_second_shipment->>'shipment_id' IS NOT DISTINCT FROM v_shipment_id::text THEN
    RAISE EXCEPTION 'A second shipment for the same order must receive a distinct shipment ID.';
  END IF;

  -- A shipment ID cannot be rebound to another order, even within the same tenant.
  v_rejected:=false;
  BEGIN
    PERFORM public.record_customer_order_shipment_event(
      '60000000-0000-4000-8000-000000000002',
      'dispatched',
      'staff-ship-event-key-0009',
      v_shipment_id,
      NULL,NULL,NULL,NULL,v_now+interval '4 minutes'
    );
  EXCEPTION WHEN SQLSTATE '42501' THEN v_rejected:=true;
  END;
  IF NOT v_rejected THEN
    RAISE EXCEPTION 'A shipment must remain bound to its original order and customer.';
  END IF;

  -- A different organization cannot operate this order.
  PERFORM pg_catalog.set_config('app.profile_id','30000000-0000-4000-8000-000000000002',false);
  PERFORM pg_catalog.set_config('app.organization_id','20000000-0000-4000-8000-000000000002',false);
  PERFORM pg_catalog.set_config('request.jwt.claim.sub','40000000-0000-4000-8000-000000000002',false);
  v_rejected:=false;
  BEGIN
    PERFORM public.record_customer_order_shipment_event(
      '60000000-0000-4000-8000-000000000001',
      'dispatched',
      'foreign-staff-ship-key-001',
      NULL,NULL,'FOREIGN-TRK',NULL,NULL,v_now+interval '4 minutes'
    );
  EXCEPTION WHEN SQLSTATE '42501' THEN v_rejected:=true;
  END;
  IF NOT v_rejected THEN
    RAISE EXCEPTION 'Cross-tenant staff shipment mutation must be denied.';
  END IF;

END
$staff_contract$;
RESET ROLE;

DO $side_effect_integrity$
DECLARE
  v_count integer;
BEGIN
  SELECT count(*) INTO v_count
    FROM public.customer_order_shipment_events
   WHERE order_id='60000000-0000-4000-8000-000000000001';
  IF v_count<>5 THEN
    RAISE EXCEPTION 'Failed transitions and exact replays must not append events; expected 5, found %',v_count;
  END IF;

  SELECT count(*) INTO v_count
    FROM public.audit_logs
   WHERE action='customer_order.shipment_event_recorded'
     AND entity_type='customer_order_shipment_event';
  IF v_count<>5 THEN
    RAISE EXCEPTION 'Only successful distinct events may be audited; expected 5, found %',v_count;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.orders
     WHERE id='60000000-0000-4000-8000-000000000001' AND status='confirmed'
  ) THEN
    RAISE EXCEPTION 'Shipment event recording must not mutate order status or trigger inventory/finance transitions.';
  END IF;
END
$side_effect_integrity$;

-- An explicit profile-level denial overrides the default manager role grant.
SET ROLE authenticated;
DO $profile_capability_deny$
DECLARE
  v_rejected boolean:=false;
BEGIN
  PERFORM pg_catalog.set_config('app.profile_id','30000000-0000-4000-8000-000000000005',false);
  PERFORM pg_catalog.set_config('app.organization_id','20000000-0000-4000-8000-000000000001',false);
  PERFORM pg_catalog.set_config('request.jwt.claim.sub','40000000-0000-4000-8000-000000000005',false);
  BEGIN
    PERFORM public.record_customer_order_shipment_event(
      '60000000-0000-4000-8000-000000000002',
      'prepared',
      'manager-shipment-denied-key-001',
      NULL,NULL,NULL,NULL,NULL,NULL
    );
  EXCEPTION WHEN SQLSTATE '42501' THEN v_rejected:=true;
  END;
  IF NOT v_rejected THEN
    RAISE EXCEPTION 'Explicit profile denial must override the manager shipment grant.';
  END IF;

  PERFORM pg_catalog.set_config('app.profile_id','30000000-0000-4000-8000-000000000007',false);
  PERFORM pg_catalog.set_config('request.jwt.claim.sub','40000000-0000-4000-8000-000000000007',false);
  v_rejected:=false;
  BEGIN
    PERFORM public.record_customer_order_shipment_event(
      '60000000-0000-4000-8000-000000000002',
      'prepared',
      'accountant-shipment-no-grant-01',
      NULL,NULL,NULL,NULL,NULL,NULL
    );
  EXCEPTION WHEN SQLSTATE '42501' THEN v_rejected:=true;
  END;
  IF NOT v_rejected THEN
    RAISE EXCEPTION 'Accountant role must not inherit shipment management.';
  END IF;

  PERFORM pg_catalog.set_config('app.profile_id','30000000-0000-4000-8000-000000000006',false);
  PERFORM pg_catalog.set_config('request.jwt.claim.sub','40000000-0000-4000-8000-000000000006',false);
  IF (public.record_customer_order_shipment_event(
    '60000000-0000-4000-8000-000000000002',
    'prepared',
    'staff-shipment-role-grant-key-001',
    NULL,NULL,NULL,NULL,'تم تجهيز شحنة الطلب الثاني',NULL
  )->>'replayed')::boolean IS DISTINCT FROM false THEN
    RAISE EXCEPTION 'A staff profile with the shipment capability must be allowed to record the shipment event.';
  END IF;
END
$profile_capability_deny$;
RESET ROLE;

-- The timeline cannot be edited or deleted, including by an elevated SQL caller.
DO $append_only$
DECLARE
  v_rejected boolean:=false;
BEGIN
  BEGIN
    UPDATE public.customer_order_shipment_events
       SET customer_message='tampered'
     WHERE id=(SELECT id FROM public.customer_order_shipment_events ORDER BY recorded_at LIMIT 1);
  EXCEPTION WHEN SQLSTATE '42501' THEN v_rejected:=true;
  END;
  IF NOT v_rejected THEN RAISE EXCEPTION 'Shipment timeline UPDATE must be rejected.'; END IF;

  v_rejected:=false;
  BEGIN
    DELETE FROM public.customer_order_shipment_events
     WHERE id=(SELECT id FROM public.customer_order_shipment_events ORDER BY recorded_at LIMIT 1);
  EXCEPTION WHEN SQLSTATE '42501' THEN v_rejected:=true;
  END;
  IF NOT v_rejected THEN RAISE EXCEPTION 'Shipment timeline DELETE must be rejected.'; END IF;
END
$append_only$;

SET ROLE authenticated;
DO $customer_projection$
DECLARE
  v_projection jsonb;
  v_rejected boolean:=false;
BEGIN
  PERFORM pg_catalog.set_config('app.profile_id','30000000-0000-4000-8000-000000000003',false);
  PERFORM pg_catalog.set_config('app.organization_id','20000000-0000-4000-8000-000000000001',false);
  PERFORM pg_catalog.set_config('app.customer_id','50000000-0000-4000-8000-000000000001',false);
  PERFORM pg_catalog.set_config('request.jwt.claim.sub','40000000-0000-4000-8000-000000000003',false);

  v_projection:=public.get_customer_order_shipments('60000000-0000-4000-8000-000000000001');
  IF v_projection->>'order_number'<>'ORD-A-001'
     OR pg_catalog.jsonb_array_length(v_projection->'shipments')<>2
     OR v_projection::text NOT LIKE '%TRK-1001%'
     OR v_projection::text NOT LIKE '%TRK-1002%'
     OR v_projection::text NOT LIKE '%الشحنة في الطريق%' THEN
    RAISE EXCEPTION 'Customer projection must read the persisted same-customer shipments and public events: %',v_projection;
  END IF;

  IF v_projection::text ~ '(organization_id|customer_id|created_by_profile_id|idempotency_key|request_fingerprint|recorded_at|warehouse_id|internal_note)' THEN
    RAISE EXCEPTION 'Customer shipment projection leaked a protected/internal field: %',v_projection;
  END IF;

  v_rejected:=false;
  BEGIN
    PERFORM public.get_customer_order_shipments('60000000-0000-4000-8000-000000000003');
  EXCEPTION WHEN SQLSTATE '42501' THEN v_rejected:=true;
  END;
  IF NOT v_rejected THEN
    RAISE EXCEPTION 'Customer A must not read an order outside the customer-owned order set.';
  END IF;

  -- Customer credentials cannot invoke the staff mutation command.
  v_rejected:=false;
  BEGIN
    PERFORM public.record_customer_order_shipment_event(
      '60000000-0000-4000-8000-000000000001',
      'dispatched',
      'customer-must-not-write-01',
      NULL,NULL,NULL,NULL,NULL,NULL
    );
  EXCEPTION WHEN SQLSTATE '42501' THEN v_rejected:=true;
  END;
  IF NOT v_rejected THEN
    RAISE EXCEPTION 'Customer role must not write staff shipment events.';
  END IF;
END
$customer_projection$;

DO $foreign_customer$
DECLARE
  v_rejected boolean:=false;
  v_projection jsonb;
BEGIN
  PERFORM pg_catalog.set_config('app.profile_id','30000000-0000-4000-8000-000000000004',false);
  PERFORM pg_catalog.set_config('app.organization_id','20000000-0000-4000-8000-000000000002',false);
  PERFORM pg_catalog.set_config('app.customer_id','50000000-0000-4000-8000-000000000002',false);
  PERFORM pg_catalog.set_config('request.jwt.claim.sub','40000000-0000-4000-8000-000000000004',false);

  v_projection:=public.get_customer_order_shipments('60000000-0000-4000-8000-000000000003');
  IF v_projection->>'order_number'<>'ORD-B-001'
     OR pg_catalog.jsonb_array_length(v_projection->'shipments')<>0 THEN
    RAISE EXCEPTION 'A customer with no shipments should receive a truthful empty shipment list: %',v_projection;
  END IF;

  BEGIN
    PERFORM public.get_customer_order_shipments('60000000-0000-4000-8000-000000000001');
  EXCEPTION WHEN SQLSTATE '42501' THEN v_rejected:=true;
  END;
  IF NOT v_rejected THEN
    RAISE EXCEPTION 'Customer B must not read Customer A shipment history.';
  END IF;
END
$foreign_customer$;
RESET ROLE;

SELECT 'PASS: PostgreSQL 17 customer shipment tracking, tenant/customer/order scope, replay, monotonic append-only events, privacy-safe reads and no order/stock/finance side effects.' AS result;
