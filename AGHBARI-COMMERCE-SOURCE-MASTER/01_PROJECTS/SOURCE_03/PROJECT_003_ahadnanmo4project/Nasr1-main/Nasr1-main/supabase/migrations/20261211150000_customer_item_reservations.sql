BEGIN;

INSERT INTO public.authorization_capabilities(
  capability_key,domain,resource,action,sensitivity,scope_kind,approval_mode,
  separation_of_duties,state_requirements,legacy_operation_id,is_active
) VALUES (
  'inventory.customer_reservation.manage','inventory','customer_item_reservation_policy','manage',
  'inventory','organization','none',false,
  '{"requires_active_branch":true,"requires_customer_same_organization":true}'::jsonb,
  NULL,true
)
ON CONFLICT (capability_key) DO NOTHING;

INSERT INTO public.authorization_role_capabilities(role,capability_key,grant_source,valid_from,expires_at)
VALUES
 ('admin','inventory.customer_reservation.manage','RBAC-V2:CUSTOMER-ITEM-RESERVATION:ADMIN',statement_timestamp(),NULL),
 ('manager','inventory.customer_reservation.manage','RBAC-V2:CUSTOMER-ITEM-RESERVATION:MANAGER',statement_timestamp(),NULL)
ON CONFLICT (role,capability_key) DO NOTHING;

CREATE TABLE public.customer_item_reservation_policies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE RESTRICT,
  branch_id uuid NOT NULL REFERENCES public.branches(id) ON DELETE RESTRICT,
  is_enabled boolean NOT NULL DEFAULT false,
  hold_duration_minutes integer,
  policy_revision integer NOT NULL DEFAULT 1 CHECK(policy_revision>0),
  updated_by_profile_id uuid REFERENCES public.profiles(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT statement_timestamp(),
  updated_at timestamptz NOT NULL DEFAULT statement_timestamp(),
  UNIQUE(organization_id,branch_id),
  CHECK((is_enabled=false) OR (hold_duration_minutes IS NOT NULL AND hold_duration_minutes>0))
);

CREATE TABLE public.customer_item_reservation_branch_access (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE RESTRICT,
  customer_id uuid NOT NULL REFERENCES public.customers(id) ON DELETE RESTRICT,
  branch_id uuid NOT NULL REFERENCES public.branches(id) ON DELETE RESTRICT,
  is_enabled boolean NOT NULL DEFAULT true,
  assigned_by_profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT statement_timestamp(),
  updated_at timestamptz NOT NULL DEFAULT statement_timestamp(),
  UNIQUE(organization_id,customer_id,branch_id)
);

CREATE TABLE public.customer_item_reservations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE RESTRICT,
  customer_id uuid NOT NULL REFERENCES public.customers(id) ON DELETE RESTRICT,
  created_by_profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  branch_id uuid NOT NULL REFERENCES public.branches(id) ON DELETE RESTRICT,
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
  requested_quantity numeric(15,3) NOT NULL CHECK(requested_quantity>0),
  unit_name text NOT NULL CHECK(unit_name=pg_catalog.btrim(unit_name) AND pg_catalog.char_length(unit_name) BETWEEN 1 AND 40),
  base_units_per_unit integer NOT NULL CHECK(base_units_per_unit>=1),
  base_quantity numeric(15,3) NOT NULL CHECK(base_quantity>0),
  policy_revision integer NOT NULL CHECK(policy_revision>0),
  status text NOT NULL DEFAULT 'active'
    CHECK(status IN ('active','cancelled','expired','converted')),
  idempotency_key text NOT NULL CHECK(idempotency_key ~ '^[A-Za-z0-9_-]{16,128}$'),
  request_fingerprint text NOT NULL CHECK(request_fingerprint ~ '^[0-9a-f]{64}$'),
  linked_order_id uuid REFERENCES public.orders(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT statement_timestamp(),
  expires_at timestamptz NOT NULL,
  finished_at timestamptz,
  UNIQUE(organization_id,customer_id,created_by_profile_id,idempotency_key),
  CHECK(expires_at>created_at)
);
CREATE INDEX customer_item_reservations_expiry_idx
  ON public.customer_item_reservations(organization_id,expires_at,id)
  WHERE status='active';
CREATE INDEX customer_item_reservations_customer_idx
  ON public.customer_item_reservations(organization_id,customer_id,created_at DESC,id DESC);
CREATE INDEX customer_item_reservations_linked_order_idx
  ON public.customer_item_reservations(linked_order_id)
  WHERE linked_order_id IS NOT NULL;

CREATE TABLE public.customer_item_reservation_batches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE RESTRICT,
  reservation_id uuid NOT NULL REFERENCES public.customer_item_reservations(id) ON DELETE RESTRICT,
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
  warehouse_id uuid NOT NULL REFERENCES public.warehouses(id) ON DELETE RESTRICT,
  inventory_batch_id uuid NOT NULL REFERENCES public.inventory_batches(id) ON DELETE RESTRICT,
  quantity numeric(15,3) NOT NULL CHECK(quantity>0),
  created_at timestamptz NOT NULL DEFAULT statement_timestamp(),
  UNIQUE(reservation_id,inventory_batch_id)
);
CREATE INDEX customer_item_reservation_batches_reservation_idx
  ON public.customer_item_reservation_batches(reservation_id,warehouse_id,inventory_batch_id);

CREATE TABLE public.customer_item_reservation_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE RESTRICT,
  reservation_id uuid REFERENCES public.customer_item_reservations(id) ON DELETE RESTRICT,
  customer_id uuid REFERENCES public.customers(id) ON DELETE RESTRICT,
  branch_id uuid REFERENCES public.branches(id) ON DELETE RESTRICT,
  order_id uuid REFERENCES public.orders(id) ON DELETE RESTRICT,
  actor_profile_id uuid REFERENCES public.profiles(id) ON DELETE RESTRICT,
  event_type text NOT NULL CHECK(event_type IN (
    'created','cancelled','expired','linked_to_order','converted_to_order',
    'policy_configured','branch_access_granted','branch_access_revoked'
  )),
  idempotency_key text,
  request_fingerprint text,
  result jsonb NOT NULL DEFAULT '{}'::jsonb CHECK(pg_catalog.jsonb_typeof(result)='object'),
  details jsonb NOT NULL DEFAULT '{}'::jsonb CHECK(pg_catalog.jsonb_typeof(details)='object'),
  created_at timestamptz NOT NULL DEFAULT statement_timestamp(),
  CHECK((idempotency_key IS NULL AND request_fingerprint IS NULL)
     OR (idempotency_key ~ '^[A-Za-z0-9_-]{16,128}$' AND request_fingerprint ~ '^[0-9a-f]{64}$')),
  UNIQUE(organization_id,actor_profile_id,idempotency_key)
);
CREATE INDEX customer_item_reservation_events_reservation_idx
  ON public.customer_item_reservation_events(reservation_id,created_at,id);

ALTER TABLE public.customer_item_reservation_policies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_item_reservation_branch_access ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_item_reservations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_item_reservation_batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_item_reservation_events ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.customer_item_reservation_policies,
  public.customer_item_reservation_branch_access,
  public.customer_item_reservations,
  public.customer_item_reservation_batches,
  public.customer_item_reservation_events
FROM PUBLIC,anon,authenticated,service_role;

CREATE OR REPLACE FUNCTION public.guard_customer_item_reservation_immutable()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=''
AS $function$
BEGIN
  RAISE EXCEPTION USING ERRCODE='55000',MESSAGE='customer item reservation history is append-only';
END;
$function$;
REVOKE ALL ON FUNCTION public.guard_customer_item_reservation_immutable() FROM PUBLIC,anon,authenticated,service_role;

CREATE TRIGGER customer_item_reservation_batches_immutable
  BEFORE UPDATE OR DELETE ON public.customer_item_reservation_batches
  FOR EACH ROW EXECUTE FUNCTION public.guard_customer_item_reservation_immutable();
CREATE TRIGGER customer_item_reservation_events_immutable
  BEFORE UPDATE OR DELETE ON public.customer_item_reservation_events
  FOR EACH ROW EXECUTE FUNCTION public.guard_customer_item_reservation_immutable();

-- The existing inventory-balance AFTER trigger performs its normal FEFO sync.
-- This BEFORE trigger only overrides which exact FEFO batches are reserved/released
-- for customer holds; after the row update, the existing AFTER trigger verifies
-- the batch subledger totals equal the new aggregate balance and returns unchanged.
CREATE OR REPLACE FUNCTION public.apply_customer_item_reservation_batch_override()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=''
AS $function$
DECLARE
  v_override text:=nullif(current_setting('app.customer_item_reservation_batch_override',true),'');
  v_rows integer;
  v_delta numeric(15,3):=NEW.quantity_reserved-OLD.quantity_reserved;
  v_total numeric(15,3);
  v_item record;
  v_org uuid;
BEGIN
  IF v_override IS NULL OR v_delta=0 THEN RETURN NEW; END IF;
  IF NEW.quantity_on_hand IS DISTINCT FROM OLD.quantity_on_hand THEN
    RAISE EXCEPTION USING ERRCODE='55000',MESSAGE='customer reservation override cannot change on-hand stock';
  END IF;

  SELECT p.organization_id INTO v_org
    FROM public.products p
    JOIN public.warehouses w ON w.id=NEW.warehouse_id AND w.organization_id=p.organization_id
   WHERE p.id=NEW.product_id;
  IF v_org IS NULL THEN
    RAISE EXCEPTION USING ERRCODE='23514',MESSAGE='reservation batch allocation crosses product/warehouse organization';
  END IF;

  IF pg_catalog.jsonb_typeof(v_override::jsonb)<>'array' THEN
    RAISE EXCEPTION USING ERRCODE='22023',MESSAGE='customer reservation batch override must be an array';
  END IF;
  SELECT COALESCE(pg_catalog.sum((x.value->>'quantity')::numeric),0)::numeric(15,3)
    INTO v_total
    FROM pg_catalog.jsonb_array_elements(v_override::jsonb) x(value);
  IF v_total<>pg_catalog.abs(v_delta) THEN
    RAISE EXCEPTION USING ERRCODE='23514',MESSAGE='reservation batch allocation does not match aggregate reservation delta';
  END IF;

  FOR v_item IN
    SELECT x.batch_id,x.quantity
      FROM pg_catalog.jsonb_to_recordset(v_override::jsonb) AS x(batch_id uuid,quantity numeric)
     ORDER BY x.batch_id
  LOOP
    IF v_item.batch_id IS NULL OR v_item.quantity IS NULL OR v_item.quantity<=0
       OR v_item.quantity::text IN ('NaN','Infinity','-Infinity') THEN
      RAISE EXCEPTION USING ERRCODE='22023',MESSAGE='invalid reservation batch allocation row';
    END IF;

    UPDATE public.inventory_batches b
       SET quantity_reserved=b.quantity_reserved+CASE WHEN v_delta>0 THEN v_item.quantity ELSE -v_item.quantity END
      FROM public.products p,public.warehouses w
     WHERE b.id=v_item.batch_id
       AND b.product_id=NEW.product_id
       AND b.warehouse_id=NEW.warehouse_id
       AND b.organization_id=v_org
       AND p.id=b.product_id AND p.organization_id=b.organization_id
       AND w.id=b.warehouse_id AND w.organization_id=b.organization_id
       AND (
         (v_delta>0 AND b.quantity_on_hand-b.quantity_reserved>=v_item.quantity
           AND (b.expiry_date IS NULL OR b.expiry_date>=(statement_timestamp() AT TIME ZONE 'UTC')::date))
         OR
         (v_delta<0 AND b.quantity_reserved>=v_item.quantity)
       );
    GET DIAGNOSTICS v_rows=ROW_COUNT;
    IF v_rows<>1 THEN
      RAISE EXCEPTION USING ERRCODE='23514',MESSAGE='selected batch is no longer eligible for this reservation change';
    END IF;
  END LOOP;
  RETURN NEW;
END;
$function$;
REVOKE ALL ON FUNCTION public.apply_customer_item_reservation_batch_override() FROM PUBLIC,anon,authenticated,service_role;

CREATE TRIGGER customer_item_reservation_batch_override
  BEFORE UPDATE OF quantity_reserved ON public.inventory_balances
  FOR EACH ROW EXECUTE FUNCTION public.apply_customer_item_reservation_batch_override();

CREATE OR REPLACE FUNCTION public.customer_item_reservation_release_internal(
  p_reservation_id uuid,
  p_terminal_status text,
  p_actor_profile_id uuid
)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=''
AS $function$
DECLARE
  v_res public.customer_item_reservations%ROWTYPE;
  v_wh record;
  v_after numeric(15,3);
  v_override jsonb;
  v_updated boolean;
BEGIN
  IF p_terminal_status NOT IN ('cancelled','expired') THEN
    RAISE EXCEPTION USING ERRCODE='22023',MESSAGE='unsupported reservation release status';
  END IF;

  SELECT * INTO v_res FROM public.customer_item_reservations
   WHERE id=p_reservation_id FOR UPDATE;
  IF NOT FOUND OR v_res.status<>'active' THEN RETURN false; END IF;

  FOR v_wh IN
    SELECT l.warehouse_id,pg_catalog.sum(l.quantity)::numeric(15,3) quantity
      FROM public.customer_item_reservation_batches l
     WHERE l.reservation_id=v_res.id
     GROUP BY l.warehouse_id
     ORDER BY l.warehouse_id
  LOOP
    SELECT pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
      'batch_id',l.inventory_batch_id,'quantity',l.quantity
    ) ORDER BY l.inventory_batch_id)
      INTO v_override
      FROM public.customer_item_reservation_batches l
     WHERE l.reservation_id=v_res.id AND l.warehouse_id=v_wh.warehouse_id;

    PERFORM pg_catalog.set_config('app.customer_item_reservation_batch_override',v_override::text,true);
    UPDATE public.inventory_balances ib
       SET quantity_reserved=ib.quantity_reserved-v_wh.quantity,
           last_movement_at=statement_timestamp(),updated_at=statement_timestamp()
     WHERE ib.product_id=v_res.product_id AND ib.warehouse_id=v_wh.warehouse_id
       AND ib.quantity_reserved>=v_wh.quantity
     RETURNING ib.quantity_available INTO v_after;
    v_updated:=FOUND;
    PERFORM pg_catalog.set_config('app.customer_item_reservation_batch_override','',true);
    IF NOT v_updated THEN
      RAISE EXCEPTION USING ERRCODE='22023',MESSAGE='customer reservation release no longer matches aggregate stock';
    END IF;

    INSERT INTO public.inventory_movements(
      product_id,warehouse_id,movement_type,quantity,balance_after,reference_type,reference_id,
      reason,created_by,inventory_batch_id
    )
    SELECT l.product_id,l.warehouse_id,'release_reservation',l.quantity,v_after,
      'customer_item_reservation',v_res.id,
      CASE WHEN p_terminal_status='expired' THEN 'تحرير حجز العميل بعد انتهاء المدة'
           ELSE 'تحرير حجز العميل بطلب الإلغاء' END,
      p_actor_profile_id,l.inventory_batch_id
    FROM public.customer_item_reservation_batches l
    WHERE l.reservation_id=v_res.id AND l.warehouse_id=v_wh.warehouse_id;
  END LOOP;

  UPDATE public.customer_item_reservations
     SET status=p_terminal_status,finished_at=statement_timestamp()
   WHERE id=v_res.id AND status='active';

  INSERT INTO public.customer_item_reservation_events(
    organization_id,reservation_id,customer_id,branch_id,actor_profile_id,event_type,result
  ) VALUES (
    v_res.organization_id,v_res.id,v_res.customer_id,v_res.branch_id,p_actor_profile_id,
    p_terminal_status,pg_catalog.jsonb_build_object('reservation_id',v_res.id,'status',p_terminal_status)
  );
  RETURN true;
END;
$function$;
REVOKE ALL ON FUNCTION public.customer_item_reservation_release_internal(uuid,text,uuid) FROM PUBLIC,anon,authenticated,service_role;

CREATE OR REPLACE FUNCTION public.expire_customer_item_reservations_internal(
  p_limit integer DEFAULT 200,
  p_organization_id uuid DEFAULT NULL
)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path=''
AS $function$
DECLARE
  v_res record;
  v_count integer:=0;
BEGIN
  IF p_limit IS NULL OR p_limit NOT BETWEEN 1 AND 2000 THEN
    RAISE EXCEPTION USING ERRCODE='22023',MESSAGE='reservation expiry batch size must be between 1 and 2000';
  END IF;
  FOR v_res IN
    SELECT r.id
      FROM public.customer_item_reservations r
     WHERE r.status='active'
       AND r.expires_at<=statement_timestamp()
       AND (p_organization_id IS NULL OR r.organization_id=p_organization_id)
     ORDER BY r.expires_at,r.id
     LIMIT p_limit
     FOR UPDATE SKIP LOCKED
  LOOP
    IF public.customer_item_reservation_release_internal(v_res.id,'expired',NULL) THEN
      v_count:=v_count+1;
    END IF;
  END LOOP;
  RETURN v_count;
END;
$function$;
REVOKE ALL ON FUNCTION public.expire_customer_item_reservations_internal(integer,uuid) FROM PUBLIC,anon,authenticated,service_role;

CREATE OR REPLACE FUNCTION public.expire_customer_item_reservations(p_limit integer DEFAULT 200)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=''
AS $function$
DECLARE v_count integer;
BEGIN
  IF coalesce(current_setting('request.jwt.claim.role',true),'')<>'service_role' THEN
    RAISE EXCEPTION USING ERRCODE='42501',MESSAGE='service role is required for global customer reservation expiry';
  END IF;
  v_count:=public.expire_customer_item_reservations_internal(p_limit,NULL);
  RETURN pg_catalog.jsonb_build_object('expired',v_count,'as_of',statement_timestamp());
END;
$function$;
REVOKE ALL ON FUNCTION public.expire_customer_item_reservations(integer) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.expire_customer_item_reservations(integer) TO service_role;

CREATE OR REPLACE FUNCTION public.set_customer_item_reservation_policy(
  p_branch_id uuid,
  p_enabled boolean,
  p_hold_duration_minutes integer,
  p_idempotency_key text
)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=''
AS $function$
DECLARE
  v_profile uuid:=public.current_profile_id();
  v_org uuid:=public.current_organization_id();
  v_old public.customer_item_reservation_policies%ROWTYPE;
  v_fingerprint text;
  v_event public.customer_item_reservation_events%ROWTYPE;
  v_policy public.customer_item_reservation_policies%ROWTYPE;
  v_result jsonb;
BEGIN
  IF auth.uid() IS NULL OR v_profile IS NULL OR v_org IS NULL
     OR NOT public.current_actor_has_capability('inventory.customer_reservation.manage') THEN
    RAISE EXCEPTION USING ERRCODE='42501',MESSAGE='customer reservation policy management capability is required';
  END IF;
  IF p_branch_id IS NULL OR p_enabled IS NULL OR p_idempotency_key IS NULL OR p_idempotency_key !~ '^[A-Za-z0-9_-]{16,128}$'
     OR (p_enabled AND (p_hold_duration_minutes IS NULL OR p_hold_duration_minutes<=0)) THEN
    RAISE EXCEPTION USING ERRCODE='22023',MESSAGE='branch, enabled state, explicit positive hold duration and idempotency key are required';
  END IF;
  IF NOT EXISTS(SELECT 1 FROM public.branches b WHERE b.id=p_branch_id AND b.organization_id=v_org AND b.is_active) THEN
    RAISE EXCEPTION USING ERRCODE='42501',MESSAGE='active branch must belong to the current organization';
  END IF;

  v_fingerprint:=pg_catalog.encode(extensions.digest(pg_catalog.jsonb_build_object(
    'branch_id',p_branch_id,'enabled',p_enabled,'hold_duration_minutes',p_hold_duration_minutes
  )::text,'sha256'),'hex');
  PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(
    v_org::text||':customer-item-reservation-idempotency:'||v_profile::text||':'||p_idempotency_key,0
  ));
  SELECT * INTO v_event FROM public.customer_item_reservation_events
   WHERE organization_id=v_org AND actor_profile_id=v_profile AND idempotency_key=p_idempotency_key;
  IF FOUND THEN
    IF v_event.request_fingerprint IS DISTINCT FROM v_fingerprint THEN
      RAISE EXCEPTION USING ERRCODE='23505',MESSAGE='idempotency key was already used for a different reservation policy change';
    END IF;
    RETURN v_event.result;
  END IF;

  SELECT * INTO v_old FROM public.customer_item_reservation_policies
   WHERE organization_id=v_org AND branch_id=p_branch_id FOR UPDATE;
  INSERT INTO public.customer_item_reservation_policies(
    organization_id,branch_id,is_enabled,hold_duration_minutes,policy_revision,updated_by_profile_id
  ) VALUES (
    v_org,p_branch_id,p_enabled,p_hold_duration_minutes,1,v_profile
  )
  ON CONFLICT(organization_id,branch_id) DO UPDATE
    SET is_enabled=EXCLUDED.is_enabled,
        hold_duration_minutes=CASE WHEN EXCLUDED.hold_duration_minutes IS NULL
                                     THEN public.customer_item_reservation_policies.hold_duration_minutes
                                     ELSE EXCLUDED.hold_duration_minutes END,
        policy_revision=public.customer_item_reservation_policies.policy_revision+
          CASE WHEN public.customer_item_reservation_policies.is_enabled IS DISTINCT FROM EXCLUDED.is_enabled
                 OR (EXCLUDED.hold_duration_minutes IS NOT NULL AND public.customer_item_reservation_policies.hold_duration_minutes IS DISTINCT FROM EXCLUDED.hold_duration_minutes)
               THEN 1 ELSE 0 END,
        updated_by_profile_id=EXCLUDED.updated_by_profile_id,
        updated_at=statement_timestamp()
  RETURNING * INTO v_policy;

  v_result:=pg_catalog.jsonb_build_object(
    'branch_id',v_policy.branch_id,'enabled',v_policy.is_enabled,
    'hold_duration_minutes',v_policy.hold_duration_minutes,
    'policy_revision',v_policy.policy_revision,'updated_at',v_policy.updated_at
  );
  INSERT INTO public.customer_item_reservation_events(
    organization_id,branch_id,actor_profile_id,event_type,idempotency_key,request_fingerprint,result
  ) VALUES(v_org,p_branch_id,v_profile,'policy_configured',p_idempotency_key,v_fingerprint,v_result);
  INSERT INTO public.audit_logs(organization_id,actor_id,action,entity_type,entity_id,old_value,new_value)
  VALUES(v_org,v_profile,'customer_item_reservation.policy_configured','branch',p_branch_id,
    CASE WHEN v_old.id IS NULL THEN NULL ELSE pg_catalog.jsonb_build_object('enabled',v_old.is_enabled,'hold_duration_minutes',v_old.hold_duration_minutes,'revision',v_old.policy_revision) END,
    pg_catalog.jsonb_build_object('enabled',v_policy.is_enabled,'hold_duration_minutes',v_policy.hold_duration_minutes,'revision',v_policy.policy_revision));
  RETURN v_result;
END;
$function$;

CREATE OR REPLACE FUNCTION public.set_customer_item_reservation_branch_access(
  p_customer_id uuid,
  p_branch_id uuid,
  p_enabled boolean,
  p_idempotency_key text
)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=''
AS $function$
DECLARE
  v_profile uuid:=public.current_profile_id();
  v_org uuid:=public.current_organization_id();
  v_fingerprint text;
  v_event public.customer_item_reservation_events%ROWTYPE;
  v_access public.customer_item_reservation_branch_access%ROWTYPE;
  v_result jsonb;
BEGIN
  IF auth.uid() IS NULL OR v_profile IS NULL OR v_org IS NULL
     OR NOT public.current_actor_has_capability('inventory.customer_reservation.manage') THEN
    RAISE EXCEPTION USING ERRCODE='42501',MESSAGE='customer reservation branch assignment capability is required';
  END IF;
  IF p_customer_id IS NULL OR p_branch_id IS NULL OR p_enabled IS NULL OR p_idempotency_key IS NULL
     OR p_idempotency_key !~ '^[A-Za-z0-9_-]{16,128}$' THEN
    RAISE EXCEPTION USING ERRCODE='22023',MESSAGE='customer, branch, enabled state and idempotency key are required';
  END IF;
  IF NOT EXISTS(SELECT 1 FROM public.customers c WHERE c.id=p_customer_id AND c.organization_id=v_org)
     OR NOT EXISTS(SELECT 1 FROM public.branches b WHERE b.id=p_branch_id AND b.organization_id=v_org AND b.is_active) THEN
    RAISE EXCEPTION USING ERRCODE='42501',MESSAGE='customer and active branch must belong to current organization';
  END IF;
  v_fingerprint:=pg_catalog.encode(extensions.digest(pg_catalog.jsonb_build_object(
    'customer_id',p_customer_id,'branch_id',p_branch_id,'enabled',p_enabled
  )::text,'sha256'),'hex');
  PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(
    v_org::text||':customer-item-reservation-idempotency:'||v_profile::text||':'||p_idempotency_key,0
  ));
  SELECT * INTO v_event FROM public.customer_item_reservation_events
   WHERE organization_id=v_org AND actor_profile_id=v_profile AND idempotency_key=p_idempotency_key;
  IF FOUND THEN
    IF v_event.request_fingerprint IS DISTINCT FROM v_fingerprint THEN
      RAISE EXCEPTION USING ERRCODE='23505',MESSAGE='idempotency key was already used for a different branch assignment';
    END IF;
    RETURN v_event.result;
  END IF;

  INSERT INTO public.customer_item_reservation_branch_access(
    organization_id,customer_id,branch_id,is_enabled,assigned_by_profile_id
  ) VALUES(v_org,p_customer_id,p_branch_id,p_enabled,v_profile)
  ON CONFLICT(organization_id,customer_id,branch_id) DO UPDATE
    SET is_enabled=EXCLUDED.is_enabled,
        assigned_by_profile_id=EXCLUDED.assigned_by_profile_id,
        updated_at=statement_timestamp()
  RETURNING * INTO v_access;

  v_result:=pg_catalog.jsonb_build_object(
    'customer_id',p_customer_id,'branch_id',p_branch_id,'enabled',v_access.is_enabled,
    'updated_at',v_access.updated_at
  );
  INSERT INTO public.customer_item_reservation_events(
    organization_id,customer_id,branch_id,actor_profile_id,event_type,
    idempotency_key,request_fingerprint,result
  ) VALUES(v_org,p_customer_id,p_branch_id,v_profile,
    CASE WHEN p_enabled THEN 'branch_access_granted' ELSE 'branch_access_revoked' END,
    p_idempotency_key,v_fingerprint,v_result);
  INSERT INTO public.audit_logs(organization_id,actor_id,action,entity_type,entity_id,old_value,new_value)
  VALUES(v_org,v_profile,'customer_item_reservation.branch_access_changed','customer',p_customer_id,
    NULL,pg_catalog.jsonb_build_object('branch_id',p_branch_id,'enabled',p_enabled));
  RETURN v_result;
END;
$function$;

CREATE OR REPLACE FUNCTION public.get_my_customer_reservation_branches()
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=''
AS $function$
DECLARE
  v_org uuid:=public.current_organization_id();
  v_customer uuid:=public.current_customer_id();
  v_result jsonb;
BEGIN
  IF auth.uid() IS NULL OR v_org IS NULL OR v_customer IS NULL OR NOT public.current_customer_can('orders.create') THEN
    RAISE EXCEPTION USING ERRCODE='42501',MESSAGE='an approved customer buyer account is required';
  END IF;
  PERFORM public.expire_customer_item_reservations_internal(500,v_org);
  SELECT COALESCE(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
    'branch_id',b.id,'branch_name',b.name,
    'hold_duration_minutes',p.hold_duration_minutes,
    'policy_revision',p.policy_revision
  ) ORDER BY b.name,b.id),'[]'::jsonb)
    INTO v_result
    FROM public.customer_item_reservation_branch_access a
    JOIN public.branches b ON b.id=a.branch_id AND b.organization_id=a.organization_id AND b.is_active
    JOIN public.customer_item_reservation_policies p ON p.organization_id=a.organization_id
      AND p.branch_id=a.branch_id AND p.is_enabled=true AND p.hold_duration_minutes>0
   WHERE a.organization_id=v_org AND a.customer_id=v_customer AND a.is_enabled=true;
  RETURN pg_catalog.jsonb_build_object('branches',v_result,'as_of',statement_timestamp());
END;
$function$;

CREATE OR REPLACE FUNCTION public.create_customer_item_reservation(
  p_product_id uuid,
  p_branch_id uuid,
  p_quantity numeric,
  p_unit_name text,
  p_idempotency_key text
)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=''
AS $function$
DECLARE
  v_profile uuid:=public.current_profile_id();
  v_org uuid:=public.current_organization_id();
  v_customer uuid:=public.current_customer_id();
  v_policy public.customer_item_reservation_policies%ROWTYPE;
  v_product public.products%ROWTYPE;
  v_res public.customer_item_reservations%ROWTYPE;
  v_event public.customer_item_reservation_events%ROWTYPE;
  v_fingerprint text;
  v_unit text;
  v_factor integer;
  v_base_quantity numeric(15,3);
  v_left numeric(15,3);
  v_take numeric(15,3);
  v_lot record;
  v_wh record;
  v_allocations jsonb;
  v_after numeric(15,3);
  v_updated boolean;
  v_result jsonb;
BEGIN
  IF auth.uid() IS NULL OR v_profile IS NULL OR v_org IS NULL OR v_customer IS NULL
     OR NOT public.current_customer_can('orders.create') THEN
    RAISE EXCEPTION USING ERRCODE='42501',MESSAGE='approved customer order capability is required for item reservations';
  END IF;
  IF p_product_id IS NULL OR p_branch_id IS NULL OR p_quantity IS NULL
     OR p_quantity::text IN ('NaN','Infinity','-Infinity') OR p_quantity<=0 OR p_quantity>10000
     OR p_unit_name IS NULL OR p_unit_name<>pg_catalog.btrim(p_unit_name)
     OR pg_catalog.char_length(p_unit_name) NOT BETWEEN 1 AND 40
     OR p_idempotency_key IS NULL OR p_idempotency_key !~ '^[A-Za-z0-9_-]{16,128}$' THEN
    RAISE EXCEPTION USING ERRCODE='22023',MESSAGE='valid product, branch, sale quantity, sale unit and idempotency key are required';
  END IF;
  v_unit:=p_unit_name;
  v_fingerprint:=pg_catalog.encode(extensions.digest(pg_catalog.jsonb_build_object(
    'product_id',p_product_id,'branch_id',p_branch_id,'quantity',p_quantity::text,'unit_name',v_unit
  )::text,'sha256'),'hex');

  PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(
    v_org::text||':customer-item-reservation-idempotency:'||v_profile::text||':'||p_idempotency_key,0
  ));
  SELECT * INTO v_res FROM public.customer_item_reservations
   WHERE organization_id=v_org AND customer_id=v_customer
     AND created_by_profile_id=v_profile AND idempotency_key=p_idempotency_key;
  IF FOUND THEN
    IF v_res.request_fingerprint IS DISTINCT FROM v_fingerprint THEN
      RAISE EXCEPTION USING ERRCODE='23505',MESSAGE='idempotency key was already used for different reservation content';
    END IF;
    RETURN pg_catalog.jsonb_build_object(
      'reservation_id',v_res.id,'status',v_res.status,'quantity',v_res.requested_quantity,
      'unit_name',v_res.unit_name,'expires_at',v_res.expires_at,'linked_order_id',v_res.linked_order_id,
      'idempotent_replay',true
    );
  END IF;

  PERFORM public.expire_customer_item_reservations_internal(500,v_org);
  SELECT * INTO v_policy FROM public.customer_item_reservation_policies p
   WHERE p.organization_id=v_org AND p.branch_id=p_branch_id AND p.is_enabled=true
     AND p.hold_duration_minutes IS NOT NULL AND p.hold_duration_minutes>0;
  IF NOT FOUND OR NOT EXISTS(
    SELECT 1 FROM public.customer_item_reservation_branch_access a
    WHERE a.organization_id=v_org AND a.customer_id=v_customer
      AND a.branch_id=p_branch_id AND a.is_enabled=true
  ) OR NOT EXISTS(
    SELECT 1 FROM public.branches b
    WHERE b.id=p_branch_id AND b.organization_id=v_org AND b.is_active=true
  ) THEN
    RAISE EXCEPTION USING ERRCODE='42501',MESSAGE='reservation is not enabled or the customer is not assigned to this branch';
  END IF;

  SELECT * INTO v_product FROM public.products p
   WHERE p.id=p_product_id AND p.organization_id=v_org AND p.status='active'
   FOR SHARE;
  IF NOT FOUND THEN
    RAISE EXCEPTION USING ERRCODE='42501',MESSAGE='active product is not available in the current organization';
  END IF;
  IF v_unit=v_product.unit THEN
    v_factor:=1;
  ELSE
    SELECT c.base_units_per_unit INTO v_factor
      FROM public.product_unit_conversions c
     WHERE c.organization_id=v_org AND c.product_id=p_product_id AND c.unit_name=v_unit;
    IF NOT FOUND THEN
      RAISE EXCEPTION USING ERRCODE='22023',MESSAGE='sale unit has no verified product conversion';
    END IF;
  END IF;
  v_base_quantity:=(p_quantity*v_factor)::numeric(15,3);
  IF p_quantity*v_factor<>v_base_quantity THEN
    RAISE EXCEPTION USING ERRCODE='22023',MESSAGE='sale quantity cannot be represented exactly in the inventory base unit';
  END IF;
  IF v_base_quantity<=0 OR v_base_quantity::text IN ('NaN','Infinity','-Infinity') THEN
    RAISE EXCEPTION USING ERRCODE='22023',MESSAGE='converted base quantity is invalid';
  END IF;
  IF v_base_quantity<v_product.min_order_quantity
     OR mod(v_base_quantity,v_product.order_quantity_multiple)<>0 THEN
    RAISE EXCEPTION USING ERRCODE='22023',MESSAGE='converted base quantity does not satisfy the product minimum or order multiple';
  END IF;

  PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(
    v_org::text||':inventory-batch-reservation:'||p_product_id::text,0
  ));
  PERFORM 1
    FROM public.inventory_balances ib
    JOIN public.warehouses w ON w.id=ib.warehouse_id
   WHERE ib.product_id=p_product_id AND w.organization_id=v_org
     AND w.branch_id=p_branch_id AND w.is_active
   ORDER BY ib.warehouse_id
   FOR UPDATE OF ib;

  INSERT INTO public.customer_item_reservations(
    organization_id,customer_id,created_by_profile_id,branch_id,product_id,
    requested_quantity,unit_name,base_units_per_unit,base_quantity,policy_revision,
    idempotency_key,request_fingerprint,expires_at
  ) VALUES(
    v_org,v_customer,v_profile,p_branch_id,p_product_id,p_quantity,v_unit,v_factor,v_base_quantity,
    v_policy.policy_revision,p_idempotency_key,v_fingerprint,
    statement_timestamp()+pg_catalog.make_interval(mins=>v_policy.hold_duration_minutes)
  ) RETURNING * INTO v_res;

  v_left:=v_base_quantity;
  FOR v_lot IN
    SELECT b.id AS batch_id,b.product_id,b.warehouse_id,b.quantity_on_hand,b.quantity_reserved,
      ib.id AS balance_id,(b.quantity_on_hand-b.quantity_reserved)::numeric(15,3) AS quantity_available
    FROM public.inventory_batches b
    JOIN public.inventory_balances ib ON ib.product_id=b.product_id AND ib.warehouse_id=b.warehouse_id
    JOIN public.warehouses w ON w.id=b.warehouse_id AND w.organization_id=v_org
      AND w.branch_id=p_branch_id AND w.is_active
    WHERE b.organization_id=v_org AND b.product_id=p_product_id
      AND b.quantity_on_hand>b.quantity_reserved
      AND (b.expiry_date IS NULL OR b.expiry_date>=(statement_timestamp() AT TIME ZONE 'UTC')::date)
    ORDER BY b.expiry_date ASC NULLS LAST,b.received_at,b.warehouse_id,b.id
    FOR UPDATE OF b
  LOOP
    EXIT WHEN v_left<=0;
    v_take:=LEAST(v_left,v_lot.quantity_available);
    IF v_take<=0 THEN CONTINUE; END IF;
    INSERT INTO public.customer_item_reservation_batches(
      organization_id,reservation_id,product_id,warehouse_id,inventory_batch_id,quantity
    ) VALUES(v_org,v_res.id,p_product_id,v_lot.warehouse_id,v_lot.batch_id,v_take);
    v_left:=v_left-v_take;
  END LOOP;
  IF v_left>0 THEN
    RAISE EXCEPTION USING ERRCODE='22023',MESSAGE='insufficient non-expired stock in the assigned branch; no reservation was created';
  END IF;

  FOR v_wh IN
    SELECT l.warehouse_id,pg_catalog.sum(l.quantity)::numeric(15,3) AS quantity
    FROM public.customer_item_reservation_batches l
    WHERE l.reservation_id=v_res.id
    GROUP BY l.warehouse_id ORDER BY l.warehouse_id
  LOOP
    SELECT pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
      'batch_id',l.inventory_batch_id,'quantity',l.quantity
    ) ORDER BY l.inventory_batch_id)
      INTO v_allocations
      FROM public.customer_item_reservation_batches l
     WHERE l.reservation_id=v_res.id AND l.warehouse_id=v_wh.warehouse_id;
    PERFORM pg_catalog.set_config('app.customer_item_reservation_batch_override',v_allocations::text,true);
    UPDATE public.inventory_balances ib
       SET quantity_reserved=ib.quantity_reserved+v_wh.quantity,
           last_movement_at=statement_timestamp(),updated_at=statement_timestamp()
     WHERE ib.product_id=p_product_id AND ib.warehouse_id=v_wh.warehouse_id
       AND ib.quantity_available>=v_wh.quantity
     RETURNING ib.quantity_available INTO v_after;
    PERFORM pg_catalog.set_config('app.customer_item_reservation_batch_override','',true);
    IF NOT FOUND THEN
      RAISE EXCEPTION USING ERRCODE='22023',MESSAGE='aggregate stock changed while reserving; retry the same request key';
    END IF;
    INSERT INTO public.inventory_movements(
      product_id,warehouse_id,movement_type,quantity,balance_after,reference_type,reference_id,
      reason,created_by,inventory_batch_id
    )
    SELECT l.product_id,l.warehouse_id,'reserve',l.quantity,v_after,
      'customer_item_reservation',v_res.id,'حجز صنف عميل حسب FEFO',v_profile,l.inventory_batch_id
    FROM public.customer_item_reservation_batches l
    WHERE l.reservation_id=v_res.id AND l.warehouse_id=v_wh.warehouse_id;
  END LOOP;

  v_result:=pg_catalog.jsonb_build_object(
    'reservation_id',v_res.id,'status','active','quantity',v_res.requested_quantity,
    'unit_name',v_res.unit_name,'expires_at',v_res.expires_at,'linked_order_id',NULL,
    'idempotent_replay',false
  );
  INSERT INTO public.customer_item_reservation_events(
    organization_id,reservation_id,customer_id,branch_id,actor_profile_id,event_type,
    idempotency_key,request_fingerprint,result
  ) VALUES(v_org,v_res.id,v_customer,p_branch_id,v_profile,'created',
    p_idempotency_key,v_fingerprint,v_result);
  RETURN v_result;
END;
$function$;

CREATE OR REPLACE FUNCTION public.cancel_my_customer_item_reservation(
  p_reservation_id uuid,
  p_idempotency_key text
)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=''
AS $function$
DECLARE
  v_profile uuid:=public.current_profile_id();
  v_org uuid:=public.current_organization_id();
  v_customer uuid:=public.current_customer_id();
  v_res public.customer_item_reservations%ROWTYPE;
  v_event public.customer_item_reservation_events%ROWTYPE;
  v_fingerprint text;
  v_result jsonb;
BEGIN
  IF auth.uid() IS NULL OR v_profile IS NULL OR v_org IS NULL OR v_customer IS NULL
     OR p_reservation_id IS NULL OR p_idempotency_key IS NULL OR p_idempotency_key !~ '^[A-Za-z0-9_-]{16,128}$' THEN
    RAISE EXCEPTION USING ERRCODE='42501',MESSAGE='an authenticated customer and valid cancellation key are required';
  END IF;
  v_fingerprint:=pg_catalog.encode(extensions.digest(pg_catalog.jsonb_build_object(
    'reservation_id',p_reservation_id,'operation','cancel'
  )::text,'sha256'),'hex');
  PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(
    v_org::text||':customer-item-reservation-idempotency:'||v_profile::text||':'||p_idempotency_key,0
  ));
  SELECT * INTO v_event FROM public.customer_item_reservation_events
   WHERE organization_id=v_org AND actor_profile_id=v_profile AND idempotency_key=p_idempotency_key;
  IF FOUND THEN
    IF v_event.request_fingerprint IS DISTINCT FROM v_fingerprint THEN
      RAISE EXCEPTION USING ERRCODE='23505',MESSAGE='idempotency key was already used for a different reservation operation';
    END IF;
    RETURN v_event.result;
  END IF;

  PERFORM public.expire_customer_item_reservations_internal(500,v_org);
  SELECT * INTO v_res FROM public.customer_item_reservations r
   WHERE r.id=p_reservation_id AND r.organization_id=v_org AND r.customer_id=v_customer
   FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION USING ERRCODE='42501',MESSAGE='reservation is not available to this customer';
  END IF;
  IF v_res.status='active' THEN
    PERFORM public.customer_item_reservation_release_internal(v_res.id,'cancelled',v_profile);
    SELECT * INTO v_res FROM public.customer_item_reservations WHERE id=p_reservation_id;
  END IF;
  v_result:=pg_catalog.jsonb_build_object(
    'reservation_id',v_res.id,'status',v_res.status,'cancelled',v_res.status='cancelled'
  );
  INSERT INTO public.customer_item_reservation_events(
    organization_id,reservation_id,customer_id,branch_id,actor_profile_id,event_type,
    idempotency_key,request_fingerprint,result
  ) VALUES(v_org,v_res.id,v_customer,v_res.branch_id,v_profile,'cancelled',
    p_idempotency_key,v_fingerprint,v_result);
  RETURN v_result;
END;
$function$;

CREATE OR REPLACE FUNCTION public.link_my_customer_item_reservation_to_order(
  p_reservation_id uuid,
  p_order_id uuid,
  p_idempotency_key text
)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=''
AS $function$
DECLARE
  v_profile uuid:=public.current_profile_id();
  v_org uuid:=public.current_organization_id();
  v_customer uuid:=public.current_customer_id();
  v_res public.customer_item_reservations%ROWTYPE;
  v_order public.orders%ROWTYPE;
  v_event public.customer_item_reservation_events%ROWTYPE;
  v_fingerprint text;
  v_order_quantity numeric(15,3);
  v_result jsonb;
BEGIN
  IF auth.uid() IS NULL OR v_profile IS NULL OR v_org IS NULL OR v_customer IS NULL
     OR NOT public.current_customer_can('orders.create')
     OR p_reservation_id IS NULL OR p_order_id IS NULL OR p_idempotency_key IS NULL
     OR p_idempotency_key !~ '^[A-Za-z0-9_-]{16,128}$' THEN
    RAISE EXCEPTION USING ERRCODE='42501',MESSAGE='an approved customer and valid order-link request are required';
  END IF;
  v_fingerprint:=pg_catalog.encode(extensions.digest(pg_catalog.jsonb_build_object(
    'reservation_id',p_reservation_id,'order_id',p_order_id,'operation','link'
  )::text,'sha256'),'hex');
  PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(
    v_org::text||':customer-item-reservation-idempotency:'||v_profile::text||':'||p_idempotency_key,0
  ));
  SELECT * INTO v_event FROM public.customer_item_reservation_events
   WHERE organization_id=v_org AND actor_profile_id=v_profile AND idempotency_key=p_idempotency_key;
  IF FOUND THEN
    IF v_event.request_fingerprint IS DISTINCT FROM v_fingerprint THEN
      RAISE EXCEPTION USING ERRCODE='23505',MESSAGE='idempotency key was already used for a different reservation link';
    END IF;
    RETURN v_event.result;
  END IF;

  PERFORM public.expire_customer_item_reservations_internal(500,v_org);
  SELECT * INTO v_order FROM public.orders o
   WHERE o.id=p_order_id AND o.organization_id=v_org AND o.customer_id=v_customer
   FOR UPDATE;
  IF NOT FOUND OR v_order.status NOT IN ('draft','pending') THEN
    RAISE EXCEPTION USING ERRCODE='42501',MESSAGE='only this customer''s unconfirmed draft or pending order can be linked';
  END IF;
  SELECT * INTO v_res FROM public.customer_item_reservations r
   WHERE r.id=p_reservation_id AND r.organization_id=v_org AND r.customer_id=v_customer
   FOR UPDATE;
  IF NOT FOUND OR v_res.status<>'active' OR v_res.expires_at<=statement_timestamp() THEN
    RAISE EXCEPTION USING ERRCODE='55000',MESSAGE='only an active, unexpired customer reservation can be linked';
  END IF;
  IF v_res.linked_order_id IS NOT NULL AND v_res.linked_order_id<>p_order_id THEN
    RAISE EXCEPTION USING ERRCODE='23505',MESSAGE='reservation is already linked to another order';
  END IF;

  SELECT COALESCE(pg_catalog.sum(oi.quantity),0)::numeric(15,3)
    INTO v_order_quantity
    FROM public.order_items oi
   WHERE oi.order_id=v_order.id AND oi.product_id=v_res.product_id
     AND COALESCE(oi.unit_snapshot,'')=(SELECT p.unit FROM public.products p WHERE p.id=v_res.product_id);
  IF v_order_quantity<v_res.base_quantity THEN
    RAISE EXCEPTION USING ERRCODE='22023',MESSAGE='order must contain the reserved product in its verified base unit and at least the reserved base quantity';
  END IF;
  IF EXISTS(
    SELECT 1 FROM public.customer_item_reservations r
    WHERE r.linked_order_id=v_order.id AND r.id<>v_res.id AND r.status='active'
    GROUP BY r.product_id
    HAVING pg_catalog.sum(r.base_quantity)+v_res.base_quantity>
      (SELECT COALESCE(pg_catalog.sum(oi.quantity),0)
         FROM public.order_items oi WHERE oi.order_id=v_order.id AND oi.product_id=r.product_id
           AND COALESCE(oi.unit_snapshot,'')=(SELECT p.unit FROM public.products p WHERE p.id=r.product_id))
  ) THEN
    RAISE EXCEPTION USING ERRCODE='22023',MESSAGE='linked reservations exceed the order line quantity';
  END IF;

  UPDATE public.customer_item_reservations SET linked_order_id=p_order_id
   WHERE id=v_res.id AND (linked_order_id IS NULL OR linked_order_id=p_order_id);
  v_result:=pg_catalog.jsonb_build_object(
    'reservation_id',v_res.id,'order_id',p_order_id,'status','linked',
    'expires_at',v_res.expires_at
  );
  INSERT INTO public.customer_item_reservation_events(
    organization_id,reservation_id,customer_id,branch_id,order_id,actor_profile_id,
    event_type,idempotency_key,request_fingerprint,result
  ) VALUES(v_org,v_res.id,v_customer,v_res.branch_id,p_order_id,v_profile,'linked_to_order',
    p_idempotency_key,v_fingerprint,v_result);
  RETURN v_result;
END;
$function$;

CREATE OR REPLACE FUNCTION public.get_my_customer_item_reservations()
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=''
AS $function$
DECLARE
  v_org uuid:=public.current_organization_id();
  v_customer uuid:=public.current_customer_id();
  v_result jsonb;
BEGIN
  IF auth.uid() IS NULL OR v_org IS NULL OR v_customer IS NULL OR NOT public.current_customer_can('orders.create') THEN
    RAISE EXCEPTION USING ERRCODE='42501',MESSAGE='approved customer order capability is required';
  END IF;
  PERFORM public.expire_customer_item_reservations_internal(500,v_org);
  SELECT COALESCE(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
    'reservation_id',r.id,'product_id',r.product_id,'product_name',p.name,'item_code',p.item_code,
    'branch_id',r.branch_id,'branch_name',b.name,
    'quantity',r.requested_quantity,'unit_name',r.unit_name,
    'status',r.status,'created_at',r.created_at,'expires_at',r.expires_at,
    'linked_order_id',r.linked_order_id,'order_number',o.order_number
  ) ORDER BY r.created_at DESC,r.id DESC),'[]'::jsonb)
   INTO v_result
   FROM public.customer_item_reservations r
   JOIN public.products p ON p.id=r.product_id AND p.organization_id=r.organization_id
   JOIN public.branches b ON b.id=r.branch_id AND b.organization_id=r.organization_id
   LEFT JOIN public.orders o ON o.id=r.linked_order_id AND o.organization_id=r.organization_id
  WHERE r.organization_id=v_org AND r.customer_id=v_customer;
  RETURN pg_catalog.jsonb_build_object('reservations',v_result,'as_of',statement_timestamp());
END;
$function$;

-- This replaces the order reservation function with a replay-safe partial allocator.
-- Linked customer holds are transferred to the order using their exact batch IDs;
-- only the remaining order quantity is reserved from available FEFO batches.
CREATE OR REPLACE FUNCTION public.reserve_order_inventory(p_order_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=''
AS $function$
DECLARE
  v_order public.orders%ROWTYPE;
  v_actor uuid:=public.current_profile_id();
  v_res public.customer_item_reservations%ROWTYPE;
  v_line record;
  v_lot record;
  v_alloc record;
  v_left numeric(15,3);
  v_take numeric(15,3);
  v_existing numeric(15,3);
  v_after numeric(15,3);
BEGIN
  SELECT o.* INTO v_order FROM public.orders o WHERE o.id=p_order_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION USING ERRCODE='P0002',MESSAGE='order not found'; END IF;
  PERFORM public.expire_customer_item_reservations_internal(500,v_order.organization_id);

  IF NOT EXISTS(SELECT 1 FROM public.order_items oi WHERE oi.order_id=v_order.id) THEN
    RAISE EXCEPTION USING ERRCODE='22023',MESSAGE='cannot confirm an order without item rows';
  END IF;
  IF EXISTS(SELECT 1 FROM public.order_items oi WHERE oi.order_id=v_order.id AND oi.product_id IS NULL) THEN
    RAISE EXCEPTION USING ERRCODE='22023',MESSAGE='an order line no longer maps to a product; resolve it before confirmation';
  END IF;

  FOR v_res IN
    SELECT r.* FROM public.customer_item_reservations r
     WHERE r.linked_order_id=v_order.id AND r.status='active'
       AND r.organization_id=v_order.organization_id AND r.customer_id=v_order.customer_id
       AND r.expires_at>statement_timestamp()
     ORDER BY r.product_id,r.id
     FOR UPDATE
  LOOP
    SELECT COALESCE(pg_catalog.sum(oi.quantity),0)::numeric(15,3)
      INTO v_existing
      FROM public.order_items oi
     WHERE oi.order_id=v_order.id AND oi.product_id=v_res.product_id
       AND COALESCE(oi.unit_snapshot,'')=(SELECT p.unit FROM public.products p WHERE p.id=v_res.product_id);
    IF v_existing<v_res.base_quantity THEN
      RAISE EXCEPTION USING ERRCODE='22023',MESSAGE='linked customer reservation no longer matches the order item quantity';
    END IF;

    FOR v_alloc IN
      SELECT l.* FROM public.customer_item_reservation_batches l
       WHERE l.reservation_id=v_res.id
       ORDER BY l.product_id,l.warehouse_id,l.inventory_batch_id
    LOOP
      SELECT ib.quantity_available INTO v_after
        FROM public.inventory_balances ib
       WHERE ib.product_id=v_alloc.product_id AND ib.warehouse_id=v_alloc.warehouse_id
       FOR UPDATE;
      IF NOT FOUND THEN RAISE EXCEPTION USING ERRCODE='55000',MESSAGE='linked reservation aggregate stock balance is missing'; END IF;
      INSERT INTO public.inventory_movements(
        product_id,warehouse_id,movement_type,quantity,balance_after,reference_type,reference_id,
        reason,created_by,inventory_batch_id
      ) VALUES(
        v_alloc.product_id,v_alloc.warehouse_id,'reserve',v_alloc.quantity,v_after,
        'order',v_order.id,'تحويل حجز العميل إلى حجز الطلب دون مضاعفة المخزون',v_actor,v_alloc.inventory_batch_id
      );
      INSERT INTO public.inventory_movements(
        product_id,warehouse_id,movement_type,quantity,balance_after,reference_type,reference_id,
        reason,created_by,inventory_batch_id
      ) VALUES(
        v_alloc.product_id,v_alloc.warehouse_id,'release_reservation',v_alloc.quantity,v_after,
        'customer_item_reservation',v_res.id,'نقل الحجز إلى الطلب المعتمد',v_actor,v_alloc.inventory_batch_id
      );
    END LOOP;

    UPDATE public.customer_item_reservations
       SET status='converted',finished_at=statement_timestamp()
     WHERE id=v_res.id AND status='active';
    INSERT INTO public.customer_item_reservation_events(
      organization_id,reservation_id,customer_id,branch_id,order_id,actor_profile_id,event_type,result
    ) VALUES(
      v_res.organization_id,v_res.id,v_res.customer_id,v_res.branch_id,v_order.id,v_actor,
      'converted_to_order',pg_catalog.jsonb_build_object('reservation_id',v_res.id,'order_id',v_order.id,'status','converted')
    );
  END LOOP;

  FOR v_line IN
    SELECT oi.product_id,pg_catalog.sum(oi.quantity)::numeric(15,3) AS quantity
      FROM public.order_items oi
     WHERE oi.order_id=v_order.id
     GROUP BY oi.product_id
     ORDER BY oi.product_id
  LOOP
    PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(
      v_order.organization_id::text||':inventory-batch-reservation:'||v_line.product_id::text,0
    ));
    PERFORM 1 FROM public.inventory_balances ib
      JOIN public.warehouses w ON w.id=ib.warehouse_id
     WHERE ib.product_id=v_line.product_id
       AND w.organization_id=v_order.organization_id AND w.is_active
     ORDER BY ib.warehouse_id FOR UPDATE OF ib;

    SELECT COALESCE(pg_catalog.sum(im.quantity),0)::numeric(15,3)
      INTO v_existing
      FROM public.inventory_movements im
     WHERE im.reference_type='order' AND im.reference_id=v_order.id
       AND im.movement_type='reserve' AND im.product_id=v_line.product_id;
    IF v_existing>v_line.quantity THEN
      RAISE EXCEPTION USING ERRCODE='23514',MESSAGE='existing order reservations exceed the order line quantity';
    END IF;
    v_left:=v_line.quantity-v_existing;

    FOR v_lot IN
      SELECT b.id AS batch_id,b.product_id,b.warehouse_id,b.quantity_on_hand AS on_hand,
        b.quantity_reserved AS reserved,ib.id AS balance_id,
        (b.quantity_on_hand-b.quantity_reserved)::numeric(15,3) AS quantity_available
      FROM public.inventory_batches b
      JOIN public.inventory_balances ib ON ib.product_id=b.product_id AND ib.warehouse_id=b.warehouse_id
      JOIN public.warehouses w ON w.id=b.warehouse_id
     WHERE b.organization_id=v_order.organization_id AND b.product_id=v_line.product_id
       AND w.organization_id=v_order.organization_id AND w.is_active
       AND b.quantity_on_hand>b.quantity_reserved
       AND (b.expiry_date IS NULL OR b.expiry_date>=(statement_timestamp() AT TIME ZONE 'UTC')::date)
     ORDER BY b.expiry_date ASC NULLS LAST,b.received_at,b.warehouse_id,b.id
     FOR UPDATE OF b
    LOOP
      EXIT WHEN v_left<=0;
      v_take:=LEAST(v_left,v_lot.quantity_available);
      IF v_take<=0 THEN CONTINUE; END IF;
      UPDATE public.inventory_batches SET quantity_reserved=quantity_reserved+v_take
       WHERE id=v_lot.batch_id;
      UPDATE public.inventory_balances SET quantity_reserved=quantity_reserved+v_take,
        last_movement_at=statement_timestamp(),updated_at=statement_timestamp()
       WHERE id=v_lot.balance_id RETURNING quantity_available INTO v_after;
      IF NOT FOUND THEN
        RAISE EXCEPTION USING ERRCODE='22023',MESSAGE='aggregate reservation balance disappeared';
      END IF;
      INSERT INTO public.inventory_movements(
        product_id,warehouse_id,movement_type,quantity,balance_after,reference_type,reference_id,
        reason,created_by,inventory_batch_id
      ) VALUES(v_line.product_id,v_lot.warehouse_id,'reserve',v_take,v_after,'order',v_order.id,
        'حجز المخزون حسب الأقدم انتهاءً (FEFO)',v_actor,v_lot.batch_id);
      v_left:=v_left-v_take;
    END LOOP;
    IF v_left>0 THEN
      RAISE EXCEPTION USING ERRCODE='22023',MESSAGE='insufficient non-expired lots under FEFO; reservation rolled back';
    END IF;
  END LOOP;
END;
$function$;

REVOKE ALL ON FUNCTION public.reserve_order_inventory(uuid) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.reserve_order_inventory(uuid) TO service_role;

REVOKE ALL ON FUNCTION public.set_customer_item_reservation_policy(uuid,boolean,integer,text) FROM PUBLIC,anon;
REVOKE ALL ON FUNCTION public.set_customer_item_reservation_branch_access(uuid,uuid,boolean,text) FROM PUBLIC,anon;
REVOKE ALL ON FUNCTION public.get_my_customer_reservation_branches() FROM PUBLIC,anon;
REVOKE ALL ON FUNCTION public.create_customer_item_reservation(uuid,uuid,numeric,text,text) FROM PUBLIC,anon;
REVOKE ALL ON FUNCTION public.cancel_my_customer_item_reservation(uuid,text) FROM PUBLIC,anon;
REVOKE ALL ON FUNCTION public.link_my_customer_item_reservation_to_order(uuid,uuid,text) FROM PUBLIC,anon;
REVOKE ALL ON FUNCTION public.get_my_customer_item_reservations() FROM PUBLIC,anon;

GRANT EXECUTE ON FUNCTION public.set_customer_item_reservation_policy(uuid,boolean,integer,text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.set_customer_item_reservation_branch_access(uuid,uuid,boolean,text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_my_customer_reservation_branches() TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_customer_item_reservation(uuid,uuid,numeric,text,text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.cancel_my_customer_item_reservation(uuid,text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.link_my_customer_item_reservation_to_order(uuid,uuid,text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_my_customer_item_reservations() TO authenticated;

COMMENT ON TABLE public.customer_item_reservations IS
  'Customer-owned temporary stock holds with explicit branch policy, verified sale-unit conversion, FEFO batch allocations, cancellation/expiry and order conversion. No enabled branch policy is seeded by this migration.';
COMMENT ON TABLE public.customer_item_reservation_batches IS
  'Immutable exact FEFO lot allocation for a customer hold; the reserved quantity is transferred to order movements when the linked order is confirmed.';
COMMENT ON FUNCTION public.create_customer_item_reservation(uuid,uuid,numeric,text,text) IS
  'Creates or replays a tenant/customer/branch-scoped FEFO stock hold using an explicit enabled branch policy; never returns internal stock or batch details.';
COMMENT ON FUNCTION public.link_my_customer_item_reservation_to_order(uuid,uuid,text) IS
  'Links a customer-owned active hold to that customer''s own unconfirmed order; reserve_order_inventory transfers the existing lot allocation on confirmation.';
COMMIT;
