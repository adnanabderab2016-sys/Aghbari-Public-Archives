-- Idempotent conversion from an existing customer order into one shopping list.
-- A lost RPC response followed by retry must return the same list instead of duplicating it.
BEGIN;

ALTER TABLE public.customer_shopping_lists
  ADD COLUMN IF NOT EXISTS source_order_id uuid,
  ADD COLUMN IF NOT EXISTS source_order_fingerprint text;

DO $constraint$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_catalog.pg_constraint
     WHERE conrelid='public.customer_shopping_lists'::regclass
       AND conname='customer_shopping_lists_source_order_id_fkey'
  ) THEN
    ALTER TABLE public.customer_shopping_lists
      ADD CONSTRAINT customer_shopping_lists_source_order_id_fkey
      FOREIGN KEY (source_order_id) REFERENCES public.orders(id) ON DELETE RESTRICT;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_catalog.pg_constraint
     WHERE conrelid='public.customer_shopping_lists'::regclass
       AND conname='customer_shopping_lists_source_order_fingerprint_check'
  ) THEN
    ALTER TABLE public.customer_shopping_lists
      ADD CONSTRAINT customer_shopping_lists_source_order_fingerprint_check
      CHECK (source_order_fingerprint IS NULL OR source_order_fingerprint ~ '^[0-9a-f]{32}$');
  END IF;
END
$constraint$;

CREATE UNIQUE INDEX IF NOT EXISTS customer_shopping_lists_source_order_once_uidx
  ON public.customer_shopping_lists(organization_id,customer_id,source_order_id)
  WHERE source_order_id IS NOT NULL;

CREATE OR REPLACE FUNCTION public.save_customer_order_shopping_list(
  p_source_order_id uuid,
  p_name text,
  p_items jsonb
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_profile uuid := public.current_profile_id();
  v_org uuid := public.current_organization_id();
  v_customer uuid := public.current_customer_id();
  v_order_id uuid;
  v_existing_id uuid;
  v_existing_fingerprint text;
  v_list_id uuid;
  v_name text := pg_catalog.btrim(coalesce(p_name,''));
  v_fingerprint text;
BEGIN
  IF auth.uid() IS NULL OR v_profile IS NULL OR v_org IS NULL OR v_customer IS NULL
     OR NOT public.current_customer_can('reorder.manage')
     OR p_source_order_id IS NULL THEN
    RAISE EXCEPTION USING ERRCODE='42501',
      MESSAGE='active customer buyer or owner permission and a source order are required';
  END IF;
  IF pg_catalog.char_length(v_name) < 2 OR pg_catalog.char_length(v_name) > 100
     OR p_items IS NULL OR pg_catalog.jsonb_typeof(p_items) IS DISTINCT FROM 'array' THEN
    RAISE EXCEPTION USING ERRCODE='22023',
      MESSAGE='shopping-list name and item payload are invalid';
  END IF;

  -- The source order must belong to this exact customer and tenant. Do not
  -- accept a client-supplied customer, organization or owner identifier.
  SELECT o.id INTO v_order_id
    FROM public.orders AS o
    JOIN public.customers AS c
      ON c.id=o.customer_id
     AND c.organization_id=v_org
   WHERE o.id=p_source_order_id
     AND o.customer_id=v_customer
   FOR SHARE OF o;
  IF v_order_id IS NULL THEN
    RAISE EXCEPTION USING ERRCODE='42501',
      MESSAGE='source order is not available to the active customer';
  END IF;

  -- Serialize first-create and retry requests for the same tenant/customer/order.
  PERFORM pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(v_org::text || ':' || v_customer::text || ':' || p_source_order_id::text,0)
  );

  v_fingerprint := pg_catalog.md5(v_name || E'\n' || p_items::text);
  SELECT l.id,l.source_order_fingerprint
    INTO v_existing_id,v_existing_fingerprint
    FROM public.customer_shopping_lists AS l
   WHERE l.organization_id=v_org
     AND l.customer_id=v_customer
     AND l.source_order_id=p_source_order_id
   FOR UPDATE;

  IF v_existing_id IS NOT NULL THEN
    IF NOT public.customer_shopping_list_can_access(v_existing_id,true) THEN
      RAISE EXCEPTION USING ERRCODE='42501',
        MESSAGE='shopping-list access is no longer available to this profile';
    END IF;
    IF v_existing_fingerprint IS DISTINCT FROM v_fingerprint THEN
      RAISE EXCEPTION USING ERRCODE='23505',
        MESSAGE='this order already has a shopping list saved from a different request';
    END IF;
    RETURN v_existing_id;
  END IF;

  -- Reuse the existing validator for active products, exact units, quantity
  -- policy, membership, list creation, item writes and the normal create audit.
  v_list_id := public.save_customer_shopping_list(
    NULL,v_name,'custom',false,'none',NULL,p_items
  );

  UPDATE public.customer_shopping_lists
     SET source_order_id=p_source_order_id,
         source_order_fingerprint=v_fingerprint
   WHERE id=v_list_id
     AND organization_id=v_org
     AND customer_id=v_customer;
  IF NOT FOUND THEN
    RAISE EXCEPTION USING ERRCODE='40001',
      MESSAGE='shopping list source link could not be committed';
  END IF;

  INSERT INTO public.audit_logs(
    organization_id,actor_id,action,entity_type,entity_id,new_value
  ) VALUES (
    v_org,v_profile,'customer.shopping_list.source_order_linked',
    'customer_shopping_list',v_list_id,
    pg_catalog.jsonb_build_object('source_order_id',p_source_order_id,'request_fingerprint',v_fingerprint)
  );
  RETURN v_list_id;
END
$function$;

REVOKE ALL ON FUNCTION public.save_customer_order_shopping_list(uuid,text,jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.save_customer_order_shopping_list(uuid,text,jsonb) TO authenticated;

COMMENT ON FUNCTION public.save_customer_order_shopping_list(uuid,text,jsonb) IS
  'Tenant/customer-scoped idempotent creation of one shopping list per source order. Same payload replays the same list; conflicting payloads fail closed.';

COMMIT;
