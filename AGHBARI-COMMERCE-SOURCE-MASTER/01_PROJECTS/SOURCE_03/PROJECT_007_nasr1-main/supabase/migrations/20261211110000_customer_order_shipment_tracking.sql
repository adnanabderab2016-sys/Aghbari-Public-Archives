-- Customer order shipment tracking: tenant-owned shipments and append-only, replay-safe customer-visible events.
-- This contract is separate from order status, stock posting, finance and external carrier integrations.

BEGIN;

-- Shipment updates are a distinct business operation, not a generic staff privilege.
-- Add only the specific capability and preserve any deliberate per-profile denial.
INSERT INTO public.authorization_capabilities(
  capability_key,domain,resource,action,sensitivity,scope_kind,approval_mode,
  separation_of_duties,state_requirements,legacy_operation_id
)
VALUES(
  'orders.shipment.manage','orders','shipment','manage','commercial','organization',
  'none',false,'{"tenant_scoped":true,"append_only_timeline":true}',NULL
)
ON CONFLICT(capability_key) DO NOTHING;

INSERT INTO public.authorization_role_capabilities(role,capability_key,grant_source)
VALUES
  ('admin','orders.shipment.manage','server-boundary:customer-order-shipment'),
  ('manager','orders.shipment.manage','server-boundary:customer-order-shipment'),
  ('staff','orders.shipment.manage','server-boundary:customer-order-shipment')
ON CONFLICT(role,capability_key) DO NOTHING;

CREATE TABLE public.customer_order_shipments (
  id uuid PRIMARY KEY DEFAULT pg_catalog.gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE RESTRICT,
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE RESTRICT,
  customer_id uuid NOT NULL REFERENCES public.customers(id) ON DELETE RESTRICT,
  carrier_name text,
  tracking_reference text,
  estimated_delivery_at timestamptz,
  created_by_profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT pg_catalog.clock_timestamp(),
  updated_by_profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  updated_at timestamptz NOT NULL DEFAULT pg_catalog.clock_timestamp(),
  CONSTRAINT customer_order_shipments_scope_key UNIQUE (organization_id,id,order_id,customer_id),
  CONSTRAINT customer_order_shipments_carrier_length CHECK (
    carrier_name IS NULL OR pg_catalog.char_length(carrier_name) BETWEEN 1 AND 120
  ),
  CONSTRAINT customer_order_shipments_tracking_length CHECK (
    tracking_reference IS NULL OR pg_catalog.char_length(tracking_reference) BETWEEN 1 AND 160
  )
);

CREATE INDEX customer_order_shipments_order_created_idx
  ON public.customer_order_shipments(organization_id,order_id,created_at DESC,id DESC);

CREATE TABLE public.customer_order_shipment_events (
  id uuid PRIMARY KEY DEFAULT pg_catalog.gen_random_uuid(),
  organization_id uuid NOT NULL,
  shipment_id uuid NOT NULL,
  order_id uuid NOT NULL,
  customer_id uuid NOT NULL,
  event_type text NOT NULL CHECK (event_type IN (
    'prepared','dispatched','in_transit','out_for_delivery',
    'delivery_attempted','delivery_failed','delivered','returned_to_sender'
  )),
  customer_message text,
  occurred_at timestamptz NOT NULL,
  recorded_at timestamptz NOT NULL DEFAULT pg_catalog.clock_timestamp(),
  created_by_profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  idempotency_key text NOT NULL CHECK (idempotency_key ~ '^[A-Za-z0-9_-]{16,128}$'),
  request_fingerprint text NOT NULL CHECK (request_fingerprint ~ '^[0-9a-f]{64}$'),
  CONSTRAINT customer_order_shipment_events_scope_fk
    FOREIGN KEY (organization_id,shipment_id,order_id,customer_id)
    REFERENCES public.customer_order_shipments(organization_id,id,order_id,customer_id)
    ON DELETE RESTRICT,
  CONSTRAINT customer_order_shipment_events_key_uidx
    UNIQUE (organization_id,created_by_profile_id,idempotency_key),
  CONSTRAINT customer_order_shipment_events_message_length CHECK (
    customer_message IS NULL OR pg_catalog.char_length(customer_message) BETWEEN 1 AND 500
  )
);

CREATE INDEX customer_order_shipment_events_timeline_idx
  ON public.customer_order_shipment_events(organization_id,shipment_id,occurred_at,recorded_at,id);

ALTER TABLE public.customer_order_shipments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_order_shipment_events ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.customer_order_shipments,public.customer_order_shipment_events
  FROM PUBLIC,anon,authenticated;

CREATE OR REPLACE FUNCTION public.prevent_customer_order_shipment_event_mutation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path=''
AS $function$
BEGIN
  RAISE EXCEPTION USING ERRCODE='42501',
    MESSAGE='customer shipment timeline events are append-only';
END;
$function$;

REVOKE ALL ON FUNCTION public.prevent_customer_order_shipment_event_mutation() FROM PUBLIC,anon,authenticated;

CREATE TRIGGER customer_order_shipment_events_append_only
BEFORE UPDATE OR DELETE ON public.customer_order_shipment_events
FOR EACH ROW EXECUTE FUNCTION public.prevent_customer_order_shipment_event_mutation();

CREATE OR REPLACE FUNCTION public.record_customer_order_shipment_event(
  p_order_id uuid,
  p_event_type text,
  p_idempotency_key text,
  p_shipment_id uuid DEFAULT NULL,
  p_carrier_name text DEFAULT NULL,
  p_tracking_reference text DEFAULT NULL,
  p_estimated_delivery_at timestamptz DEFAULT NULL,
  p_customer_message text DEFAULT NULL,
  p_occurred_at timestamptz DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path=''
AS $function$
DECLARE
  v_actor uuid:=public.current_profile_id();
  v_org uuid:=public.current_organization_id();
  v_order public.orders%ROWTYPE;
  v_shipment public.customer_order_shipments%ROWTYPE;
  v_existing public.customer_order_shipment_events%ROWTYPE;
  v_last_event_type text;
  v_last_occurred_at timestamptz;
  v_event_type text:=pg_catalog.lower(pg_catalog.btrim(coalesce(p_event_type,'')));
  v_carrier text:=nullif(pg_catalog.btrim(coalesce(p_carrier_name,'')),'');
  v_tracking text:=nullif(pg_catalog.btrim(coalesce(p_tracking_reference,'')),'');
  v_message text:=nullif(pg_catalog.btrim(coalesce(p_customer_message,'')),'');
  v_occurred_at timestamptz:=coalesce(p_occurred_at,pg_catalog.clock_timestamp());
  v_fingerprint text;
  v_event_id uuid;
  v_replayed boolean:=false;
BEGIN
  IF auth.uid() IS NULL OR v_actor IS NULL OR v_org IS NULL
     OR NOT public.is_staff()
     OR NOT public.current_actor_has_capability('orders.shipment.manage')
     OR NOT EXISTS (
       SELECT 1 FROM public.profiles p
        WHERE p.id=v_actor AND p.auth_user_id=auth.uid()
          AND p.organization_id=v_org AND p.is_active
     ) THEN
    RAISE EXCEPTION USING ERRCODE='42501',
      MESSAGE='orders.shipment.manage capability in the active organization is required';
  END IF;

  IF p_order_id IS NULL
     OR v_event_type NOT IN (
       'prepared','dispatched','in_transit','out_for_delivery',
       'delivery_attempted','delivery_failed','delivered','returned_to_sender'
     )
     OR coalesce(p_idempotency_key,'') !~ '^[A-Za-z0-9_-]{16,128}$'
     OR (p_carrier_name IS NOT NULL AND (v_carrier IS NULL OR pg_catalog.char_length(v_carrier)>120))
     OR (p_tracking_reference IS NOT NULL AND (v_tracking IS NULL OR pg_catalog.char_length(v_tracking)>160))
     OR pg_catalog.char_length(coalesce(v_message,''))>500
     OR v_occurred_at>pg_catalog.clock_timestamp()+interval '5 minutes' THEN
    RAISE EXCEPTION USING ERRCODE='22023',
      MESSAGE='shipment event details, request key, or event timestamp are invalid';
  END IF;

  v_fingerprint:=pg_catalog.encode(
    extensions.digest(
      pg_catalog.convert_to(
        pg_catalog.jsonb_build_object(
          'order_id',p_order_id,
          'shipment_id',p_shipment_id,
          'event_type',v_event_type,
          'carrier_name',v_carrier,
          'tracking_reference',v_tracking,
          'estimated_delivery_at',p_estimated_delivery_at,
          'customer_message',v_message,
          'occurred_at',p_occurred_at
        )::text,
        'UTF8'
      ),
      'sha256'
    ),
    'hex'
  );

  PERFORM pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(v_org::text||':'||v_actor::text||':'||p_idempotency_key,0)
  );

  -- An uncertain client response can be retried safely, even after the order later changes state.
  SELECT e.* INTO v_existing
    FROM public.customer_order_shipment_events e
   WHERE e.organization_id=v_org
     AND e.created_by_profile_id=v_actor
     AND e.idempotency_key=p_idempotency_key
   FOR UPDATE;

  IF FOUND THEN
    IF v_existing.request_fingerprint IS DISTINCT FROM v_fingerprint THEN
      RAISE EXCEPTION USING ERRCODE='23505',
        MESSAGE='shipment event idempotency key was already used with different input';
    END IF;

    SELECT s.* INTO v_shipment
      FROM public.customer_order_shipments s
     WHERE s.organization_id=v_org
       AND s.id=v_existing.shipment_id
       AND s.order_id=v_existing.order_id
       AND s.customer_id=v_existing.customer_id;
    IF NOT FOUND THEN
      RAISE EXCEPTION USING ERRCODE='42501',
        MESSAGE='shipment is unavailable for the active organization';
    END IF;

    RETURN pg_catalog.jsonb_build_object(
      'order_id',v_existing.order_id,
      'shipment_id',v_existing.shipment_id,
      'event_id',v_existing.id,
      'event_type',v_existing.event_type,
      'carrier_name',v_shipment.carrier_name,
      'tracking_reference',v_shipment.tracking_reference,
      'estimated_delivery_at',v_shipment.estimated_delivery_at,
      'customer_message',v_existing.customer_message,
      'occurred_at',v_existing.occurred_at,
      'replayed',true
    );
  END IF;

  SELECT o.* INTO v_order
    FROM public.orders o
   WHERE o.id=p_order_id
     AND o.organization_id=v_org
     AND o.status IN (
       'confirmed','approved','processing','preparing','prepared',
       'shipped','dispatched','delivered','invoiced'
     )
   FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION USING ERRCODE='42501',
      MESSAGE='order is unavailable for shipment operations in the active organization';
  END IF;

  IF p_shipment_id IS NULL THEN
    INSERT INTO public.customer_order_shipments(
      organization_id,order_id,customer_id,carrier_name,tracking_reference,
      estimated_delivery_at,created_by_profile_id,updated_by_profile_id
    )
    VALUES(
      v_org,v_order.id,v_order.customer_id,v_carrier,v_tracking,
      p_estimated_delivery_at,v_actor,v_actor
    )
    RETURNING * INTO v_shipment;
  ELSE
    SELECT s.* INTO v_shipment
      FROM public.customer_order_shipments s
     WHERE s.id=p_shipment_id
       AND s.organization_id=v_org
       AND s.order_id=v_order.id
       AND s.customer_id=v_order.customer_id
     FOR UPDATE;
    IF NOT FOUND THEN
      RAISE EXCEPTION USING ERRCODE='42501',
        MESSAGE='shipment does not belong to the requested order and organization';
    END IF;

    UPDATE public.customer_order_shipments s
       SET carrier_name=coalesce(v_carrier,s.carrier_name),
           tracking_reference=coalesce(v_tracking,s.tracking_reference),
           estimated_delivery_at=coalesce(p_estimated_delivery_at,s.estimated_delivery_at),
           updated_by_profile_id=v_actor,
           updated_at=pg_catalog.clock_timestamp()
     WHERE s.id=v_shipment.id
     RETURNING * INTO v_shipment;
  END IF;

  SELECT e.event_type,e.occurred_at
    INTO v_last_event_type,v_last_occurred_at
    FROM public.customer_order_shipment_events e
   WHERE e.organization_id=v_org
     AND e.shipment_id=v_shipment.id
   ORDER BY e.occurred_at DESC,e.recorded_at DESC,e.id DESC
   LIMIT 1
   FOR UPDATE;

  IF v_last_event_type IS NULL THEN
    IF v_event_type NOT IN ('prepared','dispatched') THEN
      RAISE EXCEPTION USING ERRCODE='22023',
        MESSAGE='the first shipment event must be prepared or dispatched';
    END IF;
  ELSE
    IF v_occurred_at<v_last_occurred_at THEN
      RAISE EXCEPTION USING ERRCODE='22023',
        MESSAGE='shipment event time cannot move backwards';
    END IF;

    IF NOT (
      (v_last_event_type='prepared' AND v_event_type='dispatched')
      OR (v_last_event_type='dispatched' AND v_event_type IN ('in_transit','out_for_delivery','delivered','delivery_failed'))
      OR (v_last_event_type='in_transit' AND v_event_type IN ('in_transit','out_for_delivery','delivered','delivery_failed','returned_to_sender'))
      OR (v_last_event_type='out_for_delivery' AND v_event_type IN ('delivery_attempted','delivered','delivery_failed'))
      OR (v_last_event_type='delivery_attempted' AND v_event_type IN ('out_for_delivery','delivered','delivery_failed','returned_to_sender'))
      OR (v_last_event_type='delivery_failed' AND v_event_type IN ('out_for_delivery','returned_to_sender'))
    ) THEN
      RAISE EXCEPTION USING ERRCODE='22023',
        MESSAGE='shipment event transition is not allowed from the current carrier state';
    END IF;
  END IF;

  INSERT INTO public.customer_order_shipment_events(
    organization_id,shipment_id,order_id,customer_id,event_type,customer_message,
    occurred_at,created_by_profile_id,idempotency_key,request_fingerprint
  )
  VALUES(
    v_org,v_shipment.id,v_order.id,v_order.customer_id,v_event_type,v_message,
    v_occurred_at,v_actor,p_idempotency_key,v_fingerprint
  )
  RETURNING id INTO v_event_id;

  INSERT INTO public.audit_logs(
    organization_id,actor_id,action,entity_type,entity_id,old_value,new_value,created_at
  )
  VALUES(
    v_org,v_actor,'customer_order.shipment_event_recorded',
    'customer_order_shipment_event',v_event_id,
    CASE WHEN v_last_event_type IS NULL THEN NULL
      ELSE pg_catalog.jsonb_build_object('event_type',v_last_event_type,'occurred_at',v_last_occurred_at) END,
    pg_catalog.jsonb_build_object(
      'order_id',v_order.id,
      'shipment_id',v_shipment.id,
      'event_type',v_event_type,
      'carrier_name',v_shipment.carrier_name,
      'tracking_reference',v_shipment.tracking_reference,
      'estimated_delivery_at',v_shipment.estimated_delivery_at,
      'occurred_at',v_occurred_at
    ),
    pg_catalog.clock_timestamp()
  );

  RETURN pg_catalog.jsonb_build_object(
    'order_id',v_order.id,
    'shipment_id',v_shipment.id,
    'event_id',v_event_id,
    'event_type',v_event_type,
    'carrier_name',v_shipment.carrier_name,
    'tracking_reference',v_shipment.tracking_reference,
    'estimated_delivery_at',v_shipment.estimated_delivery_at,
    'customer_message',v_message,
    'occurred_at',v_occurred_at,
    'replayed',false
  );
END;
$function$;

REVOKE ALL ON FUNCTION public.record_customer_order_shipment_event(
  uuid,text,text,uuid,text,text,timestamptz,text,timestamptz
) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.record_customer_order_shipment_event(
  uuid,text,text,uuid,text,text,timestamptz,text,timestamptz
) TO authenticated;

CREATE OR REPLACE FUNCTION public.get_customer_order_shipments(p_order_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path=''
AS $function$
DECLARE
  v_actor uuid:=public.current_profile_id();
  v_org uuid:=public.current_organization_id();
  v_customer uuid:=public.current_customer_id();
  v_order public.orders%ROWTYPE;
  v_shipments jsonb:='[]'::jsonb;
BEGIN
  IF auth.uid() IS NULL OR v_actor IS NULL OR v_org IS NULL OR p_order_id IS NULL THEN
    RAISE EXCEPTION USING ERRCODE='42501',
      MESSAGE='authenticated order access is required';
  END IF;

  IF public.is_staff() THEN
    IF NOT EXISTS (
      SELECT 1 FROM public.profiles p
       WHERE p.id=v_actor AND p.auth_user_id=auth.uid()
         AND p.organization_id=v_org AND p.is_active
    ) THEN
      RAISE EXCEPTION USING ERRCODE='42501',
        MESSAGE='active staff membership is required';
    END IF;

    SELECT o.* INTO v_order
      FROM public.orders o
     WHERE o.id=p_order_id AND o.organization_id=v_org;
  ELSE
    IF v_customer IS NULL
       OR NOT public.current_customer_can('orders.read')
       OR NOT EXISTS (
         SELECT 1 FROM public.profiles p
         JOIN public.user_roles r ON r.profile_id=p.id AND r.role='customer'
          WHERE p.id=v_actor AND p.auth_user_id=auth.uid()
            AND p.organization_id=v_org AND p.is_active
       ) THEN
      RAISE EXCEPTION USING ERRCODE='42501',
        MESSAGE='active customer order-read permission is required';
    END IF;

    PERFORM 1 FROM public.customers c
     WHERE c.id=v_customer AND c.organization_id=v_org AND c.status='approved'
     FOR KEY SHARE;
    IF NOT FOUND OR public.current_customer_id() IS DISTINCT FROM v_customer THEN
      RAISE EXCEPTION USING ERRCODE='42501',
        MESSAGE='customer company membership is no longer active';
    END IF;

    SELECT o.* INTO v_order
      FROM public.orders o
     WHERE o.id=p_order_id
       AND o.organization_id=v_org
       AND o.customer_id=v_customer;
  END IF;

  IF NOT FOUND THEN
    RAISE EXCEPTION USING ERRCODE='42501',
      MESSAGE='order is unavailable for the active account';
  END IF;

  SELECT coalesce(pg_catalog.jsonb_agg(
    pg_catalog.jsonb_build_object(
      'id',shipment_row.id,
      'carrier_name',shipment_row.carrier_name,
      'tracking_reference',shipment_row.tracking_reference,
      'estimated_delivery_at',shipment_row.estimated_delivery_at,
      'created_at',shipment_row.created_at,
      'events',shipment_row.events
    ) ORDER BY shipment_row.created_at DESC,shipment_row.id DESC
  ),'[]'::jsonb)
  INTO v_shipments
  FROM (
    SELECT s.id,s.carrier_name,s.tracking_reference,s.estimated_delivery_at,s.created_at,
      coalesce((
        SELECT pg_catalog.jsonb_agg(
          pg_catalog.jsonb_build_object(
            'id',event_row.id,
            'event_type',event_row.event_type,
            'customer_message',event_row.customer_message,
            'occurred_at',event_row.occurred_at
          ) ORDER BY event_row.occurred_at,event_row.recorded_at,event_row.id
        )
        FROM (
          SELECT e.id,e.event_type,e.customer_message,e.occurred_at,e.recorded_at
            FROM public.customer_order_shipment_events e
           WHERE e.organization_id=v_org
             AND e.shipment_id=s.id
             AND e.order_id=v_order.id
             AND e.customer_id=v_order.customer_id
           ORDER BY e.occurred_at DESC,e.recorded_at DESC,e.id DESC
           LIMIT 100
        ) event_row
      ),'[]'::jsonb) AS events
    FROM (
      SELECT sh.*
        FROM public.customer_order_shipments sh
       WHERE sh.organization_id=v_org
         AND sh.order_id=v_order.id
         AND sh.customer_id=v_order.customer_id
       ORDER BY sh.created_at DESC,sh.id DESC
       LIMIT 20
    ) s
  ) shipment_row;

  RETURN pg_catalog.jsonb_build_object(
    'order_id',v_order.id,
    'order_number',v_order.order_number,
    'shipments',v_shipments
  );
END;
$function$;

REVOKE ALL ON FUNCTION public.get_customer_order_shipments(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.get_customer_order_shipments(uuid) TO authenticated;

COMMENT ON TABLE public.customer_order_shipments IS
  'Tenant/customer/order-owned shipment metadata. Carrier and delivery estimates are null unless an authorized staff operator supplies verified values.';
COMMENT ON TABLE public.customer_order_shipment_events IS
  'Append-only customer-visible carrier/fulfillment events. Separate from order status, inventory movements, financial posting and live carrier integrations.';
COMMENT ON FUNCTION public.record_customer_order_shipment_event(uuid,text,text,uuid,text,text,timestamptz,text,timestamptz) IS
  'Staff-only tenant-scoped shipment event command with locked order/shipment scope, monotonic event transitions, SHA-256 payload fingerprint and exactly-once replay. Does not change order status, stock or finance.';
COMMENT ON FUNCTION public.get_customer_order_shipments(uuid) IS
  'Customer-owned or same-tenant staff read of a customer-safe shipment projection. Excludes internal creator, tenant, warehouse and operational notes.';

COMMIT;
