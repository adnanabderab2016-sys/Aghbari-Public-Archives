-- Read-only, tenant-scoped reservation activity for the existing Admin Customer 360.
-- The cursor is keyset-based so recent activity can be paged without count/offset drift.
CREATE OR REPLACE FUNCTION public.get_admin_customer_item_reservations(
  p_customer_id uuid,
  p_limit integer DEFAULT 25,
  p_before_created_at timestamptz DEFAULT NULL,
  p_before_id uuid DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path=''
AS $function$
DECLARE
  v_profile uuid:=public.current_profile_id();
  v_org uuid:=public.current_organization_id();
  v_reservations jsonb;
  v_has_more boolean;
  v_next_cursor jsonb;
BEGIN
  IF auth.uid() IS NULL OR v_profile IS NULL OR v_org IS NULL
     OR NOT public.current_actor_has_capability('inventory.customer_reservation.manage') THEN
    RAISE EXCEPTION USING ERRCODE='42501',
      MESSAGE='customer reservation history read capability is required';
  END IF;

  IF p_customer_id IS NULL THEN
    RAISE EXCEPTION USING ERRCODE='22023',
      MESSAGE='a customer in the current organization is required';
  END IF;

  IF p_limit IS NULL OR p_limit<1 OR p_limit>100
     OR ((p_before_created_at IS NULL)<>(p_before_id IS NULL)) THEN
    RAISE EXCEPTION USING ERRCODE='22023',
      MESSAGE='reservation history pagination parameters are invalid';
  END IF;

  IF NOT EXISTS (
    SELECT 1
      FROM public.customers c
     WHERE c.id=p_customer_id
       AND c.organization_id=v_org
  ) THEN
    RAISE EXCEPTION USING ERRCODE='42501',
      MESSAGE='customer is outside the current organization';
  END IF;

  WITH candidates AS MATERIALIZED (
    SELECT
      r.id,
      r.product_id,
      p.name AS product_name,
      p.item_code,
      r.branch_id,
      b.name AS branch_name,
      r.requested_quantity,
      r.unit_name,
      r.status,
      r.created_at,
      r.expires_at,
      r.finished_at,
      r.linked_order_id,
      o.order_number
    FROM public.customer_item_reservations r
    JOIN public.products p
      ON p.id=r.product_id AND p.organization_id=r.organization_id
    JOIN public.branches b
      ON b.id=r.branch_id AND b.organization_id=r.organization_id
    LEFT JOIN public.orders o
      ON o.id=r.linked_order_id AND o.organization_id=r.organization_id
    WHERE r.organization_id=v_org
      AND r.customer_id=p_customer_id
      AND (
        p_before_created_at IS NULL
        OR (r.created_at,r.id)<(p_before_created_at,p_before_id)
      )
    ORDER BY r.created_at DESC,r.id DESC
    LIMIT p_limit+1
  ),
  visible AS MATERIALIZED (
    SELECT *
      FROM candidates
     ORDER BY created_at DESC,id DESC
     LIMIT p_limit
  )
  SELECT
    COALESCE(
      (
        SELECT pg_catalog.jsonb_agg(
          pg_catalog.jsonb_build_object(
            'reservation_id',id,
            'product_id',product_id,
            'product_name',product_name,
            'item_code',item_code,
            'branch_id',branch_id,
            'branch_name',branch_name,
            'quantity',requested_quantity,
            'unit_name',unit_name,
            'status',status,
            'created_at',created_at,
            'expires_at',expires_at,
            'finished_at',finished_at,
            'linked_order_id',linked_order_id,
            'order_number',order_number
          ) ORDER BY created_at DESC,id DESC
        )
          FROM visible
      ),
      '[]'::jsonb
    ),
    (SELECT count(*)>p_limit FROM candidates),
    (
      SELECT pg_catalog.jsonb_build_object('created_at',created_at,'id',id)
        FROM visible
       ORDER BY created_at ASC,id ASC
       LIMIT 1
    )
    INTO v_reservations,v_has_more,v_next_cursor;

  RETURN pg_catalog.jsonb_build_object(
    'customer_id',p_customer_id,
    'reservations',v_reservations,
    'has_more',COALESCE(v_has_more,false),
    'next_cursor',CASE WHEN v_has_more THEN v_next_cursor ELSE NULL END,
    'as_of',statement_timestamp()
  );
END;
$function$;

REVOKE ALL ON FUNCTION public.get_admin_customer_item_reservations(uuid,integer,timestamptz,uuid)
  FROM PUBLIC,anon,service_role;
GRANT EXECUTE ON FUNCTION public.get_admin_customer_item_reservations(uuid,integer,timestamptz,uuid)
  TO authenticated;
