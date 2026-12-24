-- Admin projection for branch reservation policy and per-customer access.
-- The tenant is always derived from the authenticated server context.
CREATE OR REPLACE FUNCTION public.get_admin_customer_item_reservation_settings(
  p_customer_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path=''
AS $function$
DECLARE
  v_profile uuid:=public.current_profile_id();
  v_org uuid:=public.current_organization_id();
  v_branches jsonb;
BEGIN
  IF auth.uid() IS NULL OR v_profile IS NULL OR v_org IS NULL
     OR NOT public.current_actor_has_capability('inventory.customer_reservation.manage') THEN
    RAISE EXCEPTION USING ERRCODE='42501',
      MESSAGE='customer reservation settings read capability is required';
  END IF;

  IF p_customer_id IS NULL THEN
    RAISE EXCEPTION USING ERRCODE='22023',
      MESSAGE='a customer in the current organization is required';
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

  SELECT COALESCE(
    pg_catalog.jsonb_agg(
      pg_catalog.jsonb_build_object(
        'branch_id',b.id,
        'branch_name',b.name,
        'policy_enabled',COALESCE(p.is_enabled,false),
        'hold_duration_minutes',p.hold_duration_minutes,
        'policy_revision',p.policy_revision,
        'assigned_to_customer',COALESCE(a.is_enabled,false)
      ) ORDER BY b.name,b.id
    ),
    '[]'::jsonb
  )
    INTO v_branches
    FROM public.branches b
    LEFT JOIN public.customer_item_reservation_policies p
      ON p.organization_id=b.organization_id
     AND p.branch_id=b.id
    LEFT JOIN public.customer_item_reservation_branch_access a
      ON a.organization_id=b.organization_id
     AND a.branch_id=b.id
     AND a.customer_id=p_customer_id
   WHERE b.organization_id=v_org
     AND b.is_active=true;

  RETURN pg_catalog.jsonb_build_object(
    'customer_id',p_customer_id,
    'branches',v_branches,
    'as_of',statement_timestamp()
  );
END;
$function$;

REVOKE ALL ON FUNCTION public.get_admin_customer_item_reservation_settings(uuid)
  FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.get_admin_customer_item_reservation_settings(uuid)
  TO authenticated;
