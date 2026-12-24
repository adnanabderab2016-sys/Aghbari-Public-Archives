-- Customer support tickets (بلاغات العملاء) with server-derived identity, ownership-scoped reads,
-- and audited SECURITY DEFINER command writes. No direct client writes.
CREATE TABLE IF NOT EXISTS public.customer_support_tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  customer_id uuid NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  ticket_number text NOT NULL,
  subject text NOT NULL CHECK (char_length(btrim(subject)) BETWEEN 3 AND 160),
  category text NOT NULL DEFAULT 'other' CHECK (category = ANY (ARRAY['complaint'::text, 'order_issue'::text, 'shortage_damage'::text, 'return_request'::text, 'payment_review'::text, 'other'::text])),
  body text NOT NULL CHECK (char_length(btrim(body)) BETWEEN 5 AND 3000),
  status text NOT NULL DEFAULT 'open' CHECK (status = ANY (ARRAY['open'::text, 'in_review'::text, 'resolved'::text, 'rejected'::text])),
  resolution_note text CHECK (resolution_note IS NULL OR char_length(resolution_note) <= 2000),
  order_id uuid REFERENCES public.orders(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS customer_support_tickets_number_per_org_idx
  ON public.customer_support_tickets(organization_id, ticket_number);
CREATE INDEX IF NOT EXISTS customer_support_tickets_customer_updated_idx
  ON public.customer_support_tickets(customer_id, updated_at DESC, created_at DESC);

ALTER TABLE public.customer_support_tickets ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.customer_support_tickets FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.customer_support_tickets TO authenticated;

DROP POLICY IF EXISTS customer_support_tickets_own_read ON public.customer_support_tickets;
CREATE POLICY customer_support_tickets_own_read ON public.customer_support_tickets
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.customers c
      JOIN public.profiles p ON p.id = c.profile_id
      WHERE c.id = customer_support_tickets.customer_id
        AND c.organization_id = customer_support_tickets.organization_id
        AND p.id = public.current_profile_id()
        AND p.auth_user_id = auth.uid()
        AND p.is_active = true
        AND p.organization_id = c.organization_id
    )
  );

CREATE OR REPLACE FUNCTION public.create_customer_support_ticket(
  p_subject text,
  p_category text,
  p_body text,
  p_order_number text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_profile uuid := public.current_profile_id();
  v_customer_id uuid;
  v_organization_id uuid;
  v_ticket_id uuid;
  v_seq bigint;
  v_subject text := pg_catalog.btrim(coalesce(p_subject, ''));
  v_category text := pg_catalog.btrim(coalesce(p_category, 'other'));
  v_body text := pg_catalog.btrim(coalesce(p_body, ''));
  v_order_id uuid;
BEGIN
  IF auth.uid() IS NULL OR v_profile IS NULL THEN
    RAISE EXCEPTION USING ERRCODE = '42501', MESSAGE = 'authenticated customer required';
  END IF;

  SELECT c.id, c.organization_id INTO v_customer_id, v_organization_id
  FROM public.customers c
  JOIN public.profiles p ON p.id = c.profile_id
  WHERE p.id = v_profile
    AND p.auth_user_id = auth.uid()
    AND p.is_active = true
    AND p.organization_id = c.organization_id
  ORDER BY c.created_at, c.id
  LIMIT 1
  FOR UPDATE OF c;

  IF v_customer_id IS NULL OR v_organization_id IS NULL THEN
    RAISE EXCEPTION USING ERRCODE = '42501', MESSAGE = 'an active customer account is required';
  END IF;

  IF pg_catalog.length(v_subject) NOT BETWEEN 3 AND 160
     OR pg_catalog.length(v_body) NOT BETWEEN 5 AND 3000
     OR v_category NOT IN ('complaint','order_issue','shortage_damage','return_request','payment_review','other') THEN
    RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'ticket fields are invalid or exceed their allowed lengths';
  END IF;

  IF p_order_number IS NOT NULL AND pg_catalog.btrim(p_order_number) <> '' THEN
    SELECT o.id INTO v_order_id
    FROM public.orders o
    WHERE o.organization_id = v_organization_id
      AND o.customer_id = v_customer_id
      AND o.order_number = pg_catalog.btrim(p_order_number)
    LIMIT 1;
  END IF;

  -- Ticket number: serial per organization via advisory-locked counter on the tickets table.
  SELECT pg_catalog.coalesce(pg_catalog.max(NULLIF(t.ticket_number, '')::bigint), 0) + 1 INTO v_seq
  FROM public.customer_support_tickets t
  WHERE t.organization_id = v_organization_id
    AND t.ticket_number ~ '^[0-9]+$';

  INSERT INTO public.customer_support_tickets (
    organization_id, customer_id, ticket_number, subject, category, body, order_id
  ) VALUES (
    v_organization_id, v_customer_id, v_seq::text, v_subject, v_category, v_body, v_order_id
  )
  RETURNING id INTO v_ticket_id;

  INSERT INTO public.audit_logs (
    organization_id, actor_id, action, entity_type, entity_id, new_value, created_at
  ) VALUES (
    v_organization_id, v_profile, 'customer_support_ticket.created', 'customer_support_ticket',
    v_ticket_id, pg_catalog.jsonb_build_object('category', v_category), pg_catalog.now()
  );
  RETURN v_ticket_id;
END;
$function$;

REVOKE ALL ON FUNCTION public.create_customer_support_ticket(text,text,text,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_customer_support_ticket(text,text,text,text) TO authenticated;

DO $block$
DECLARE v_column text;
BEGIN
  FOR v_column IN
    SELECT column_name FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'customer_support_tickets'
  LOOP
    IF has_column_privilege('authenticated', 'public.customer_support_tickets', v_column, 'INSERT')
       OR has_column_privilege('authenticated', 'public.customer_support_tickets', v_column, 'UPDATE') THEN
      RAISE EXCEPTION 'authenticated must not receive direct write privileges on customer_support_tickets.%', v_column;
    END IF;
  END LOOP;
  IF has_table_privilege('authenticated', 'public.customer_support_tickets', 'INSERT')
     OR has_table_privilege('authenticated', 'public.customer_support_tickets', 'UPDATE')
     OR has_table_privilege('authenticated', 'public.customer_support_tickets', 'DELETE') THEN
    RAISE EXCEPTION 'authenticated must not receive direct table write privileges on customer_support_tickets';
  END IF;
END
$block$;
