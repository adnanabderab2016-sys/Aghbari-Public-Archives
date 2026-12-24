-- Complete staff-facing Customer 360 order history with stable keyset pagination.
-- This is a read-only commercial order projection; it does not perform finance or stock posting.

BEGIN;

CREATE INDEX IF NOT EXISTS orders_customer_360_history_keyset_idx
  ON public.orders(organization_id,customer_id,created_at DESC,id DESC);

CREATE OR REPLACE FUNCTION public.get_staff_customer_order_history_page(
  p_customer_id uuid,
  p_limit integer DEFAULT 20,
  p_before_created_at timestamptz DEFAULT NULL,
  p_before_id uuid DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path=''
AS $function$
DECLARE
  v_actor uuid:=public.current_profile_id();
  v_org uuid;
  v_limit integer:=greatest(1,least(coalesce(p_limit,20),100));
  v_cursor_is_empty boolean;
  v_cursor_is_complete boolean;
  v_customer_id uuid;
  v_result jsonb;
BEGIN
  IF auth.uid() IS NULL OR v_actor IS NULL OR NOT COALESCE(public.can_manage_finance(), false)
     OR NOT EXISTS (
       SELECT 1
         FROM public.profiles p
        WHERE p.id=v_actor
          AND p.auth_user_id=auth.uid()
          AND p.is_active
     ) THEN
    RAISE EXCEPTION USING ERRCODE='42501',
      MESSAGE='finance-authorized staff permission is required for Customer 360 order history';
  END IF;

  SELECT p.organization_id
    INTO v_org
    FROM public.profiles p
   WHERE p.id=v_actor
     AND p.auth_user_id=auth.uid()
     AND p.is_active;

  IF v_org IS NULL THEN
    RAISE EXCEPTION USING ERRCODE='42501',
      MESSAGE='active organization is unavailable for customer order history';
  END IF;

  v_cursor_is_empty:=p_before_created_at IS NULL AND p_before_id IS NULL;
  v_cursor_is_complete:=p_before_created_at IS NOT NULL AND p_before_id IS NOT NULL;
  IF NOT v_cursor_is_empty AND NOT v_cursor_is_complete THEN
    RAISE EXCEPTION USING ERRCODE='22023',
      MESSAGE='customer order history cursor must include both ordering fields';
  END IF;

  SELECT c.id
    INTO v_customer_id
    FROM public.customers c
   WHERE c.id=p_customer_id
     AND c.organization_id=v_org;

  IF v_customer_id IS NULL THEN
    RAISE EXCEPTION USING ERRCODE='42501',
      MESSAGE='customer is unavailable for the active organization';
  END IF;

  WITH selected AS MATERIALIZED (
    SELECT o.id,o.order_number,o.status,o.total_amount,o.total_items,o.created_at
      FROM public.orders o
     WHERE o.organization_id=v_org
       AND o.customer_id=v_customer_id
       AND (
         v_cursor_is_empty
         OR (o.created_at,o.id)<(p_before_created_at,p_before_id)
       )
     ORDER BY o.created_at DESC,o.id DESC
     LIMIT v_limit+1
  ),
  page AS MATERIALIZED (
    SELECT *
      FROM selected
     ORDER BY created_at DESC,id DESC
     LIMIT v_limit
  ),
  page_meta AS (
    SELECT pg_catalog.count(*)>v_limit AS has_more
      FROM selected
  ),
  last_record AS (
    SELECT created_at,id
      FROM page
     ORDER BY created_at ASC,id ASC
     LIMIT 1
  )
  SELECT pg_catalog.jsonb_build_object(
    'items',
      coalesce((
        SELECT pg_catalog.jsonb_agg(
          pg_catalog.jsonb_build_object(
            'id',p.id,
            'order_number',p.order_number,
            'status',p.status,
            'total_amount',p.total_amount,
            'total_items',p.total_items,
            'created_at',p.created_at
          )
          ORDER BY p.created_at DESC,p.id DESC
        )
        FROM page p
      ),'[]'::jsonb),
    'has_more',meta.has_more,
    'next_cursor',
      CASE WHEN meta.has_more THEN pg_catalog.jsonb_build_object(
        'created_at',last_row.created_at,
        'id',last_row.id
      ) ELSE NULL END
  )
    INTO v_result
    FROM page_meta meta
    LEFT JOIN last_record last_row ON true;

  RETURN v_result;
END;
$function$;

REVOKE ALL ON FUNCTION public.get_staff_customer_order_history_page(uuid,integer,timestamptz,uuid)
  FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.get_staff_customer_order_history_page(uuid,integer,timestamptz,uuid)
  TO authenticated;

COMMENT ON FUNCTION public.get_staff_customer_order_history_page(uuid,integer,timestamptz,uuid) IS
  'Returns complete read-only Customer 360 order history in stable keyset pages, scoped to active staff and the current organization. Includes no private operational notes or finance postings.';

COMMIT;
