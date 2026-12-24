-- Customer case replies: idempotent retries after uncertain/lost RPC responses.
-- The client key is scoped to tenant + author; the fingerprint binds it to case + customer + canonical message.
BEGIN;

ALTER TABLE public.customer_service_case_messages
  ADD COLUMN IF NOT EXISTS idempotency_key text,
  ADD COLUMN IF NOT EXISTS request_fingerprint text;

-- Preserve historical rows while prohibiting every new unkeyed customer reply.
ALTER TABLE public.customer_service_case_messages
  ADD CONSTRAINT customer_service_case_messages_customer_reply_key_required_check
  CHECK (
    author_side <> 'customer'
    OR (idempotency_key IS NOT NULL AND request_fingerprint IS NOT NULL)
  ) NOT VALID;

DO $constraints$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_catalog.pg_constraint
     WHERE conrelid='public.customer_service_case_messages'::regclass
       AND conname='customer_service_case_messages_idempotency_key_check'
  ) THEN
    ALTER TABLE public.customer_service_case_messages
      ADD CONSTRAINT customer_service_case_messages_idempotency_key_check
      CHECK (idempotency_key IS NULL OR idempotency_key ~ '^[A-Za-z0-9_-]{16,128}$');
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_catalog.pg_constraint
     WHERE conrelid='public.customer_service_case_messages'::regclass
       AND conname='customer_service_case_messages_request_fingerprint_check'
  ) THEN
    ALTER TABLE public.customer_service_case_messages
      ADD CONSTRAINT customer_service_case_messages_request_fingerprint_check
      CHECK (
        (idempotency_key IS NULL AND request_fingerprint IS NULL)
        OR (
          idempotency_key IS NOT NULL
          AND request_fingerprint IS NOT NULL
          AND request_fingerprint ~ '^[0-9a-f]{64}$'
        )
      );
  END IF;
END
$constraints$;

-- One idempotency key per author in a tenant, even when a caller mistakenly
-- reuses the key for a different case. Different tenants have independent key spaces.
CREATE UNIQUE INDEX IF NOT EXISTS customer_service_case_messages_reply_key_uidx
  ON public.customer_service_case_messages(organization_id,author_profile_id,idempotency_key)
  WHERE author_side='customer' AND idempotency_key IS NOT NULL;

-- Replace the two-argument implementation with a backward-compatible defaulted
-- third argument. Existing clients may omit it during rollout; updated clients
-- must send a fresh client-generated key for retry safety.
DROP FUNCTION IF EXISTS public.add_my_customer_service_case_message(uuid,text);

CREATE OR REPLACE FUNCTION public.add_my_customer_service_case_message(
  p_case_id uuid,
  p_message text,
  p_idempotency_key text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path=''
AS $function$
DECLARE
  v_actor uuid:=public.current_profile_id();
  v_org uuid:=public.current_organization_id();
  v_customer uuid:=public.current_customer_id();
  v_message text:=pg_catalog.btrim(coalesce(p_message,''));
  v_case public.customer_service_cases%ROWTYPE;
  v_existing public.customer_service_case_messages%ROWTYPE;
  v_message_id uuid;
  v_created_at timestamptz;
  v_new_status text;
  v_fingerprint text;
BEGIN
  IF auth.uid() IS NULL OR v_actor IS NULL OR v_org IS NULL OR v_customer IS NULL
     OR public.is_staff()
     OR NOT public.current_customer_can('service.cases.reply')
     OR NOT EXISTS (
       SELECT 1 FROM public.profiles p
        WHERE p.id=v_actor AND p.auth_user_id=auth.uid()
          AND p.organization_id=v_org AND p.is_active
     )
     OR NOT EXISTS (SELECT 1 FROM public.user_roles r WHERE r.profile_id=v_actor AND r.role='customer') THEN
    RAISE EXCEPTION USING ERRCODE='42501',
      MESSAGE='active customer buyer permission is required to reply to a case';
  END IF;

  IF p_case_id IS NULL OR v_message='' OR pg_catalog.length(v_message)>2000
     OR p_idempotency_key IS NULL
     OR p_idempotency_key !~ '^[A-Za-z0-9_-]{16,128}$' THEN
    RAISE EXCEPTION USING ERRCODE='22023',
      MESSAGE='case message or idempotency key is invalid';
  END IF;

  -- Preserve the customer lock and re-evaluation that serialize replies against
  -- customer/company membership changes. No tenant/customer identity is client supplied.
  PERFORM 1 FROM public.customers c
   WHERE c.id=v_customer AND c.organization_id=v_org AND c.status='approved'
   FOR KEY SHARE;
  IF NOT FOUND OR public.current_customer_id() IS DISTINCT FROM v_customer
     OR NOT public.current_customer_can('service.cases.reply') THEN
    RAISE EXCEPTION USING ERRCODE='42501',
      MESSAGE='customer company membership is no longer active';
  END IF;

  IF p_idempotency_key IS NOT NULL THEN
    -- Serialize the same key even when two concurrent attempts target different cases.
    PERFORM pg_catalog.pg_advisory_xact_lock(
      pg_catalog.hashtextextended(v_org::text||':'||v_actor::text||':'||p_idempotency_key,0)
    );

    v_fingerprint:=pg_catalog.encode(
      extensions.digest(
        pg_catalog.convert_to(
          pg_catalog.jsonb_build_object(
            'organization_id',v_org,
            'customer_id',v_customer,
            'case_id',p_case_id,
            'author_profile_id',v_actor,
            'message',v_message
          )::text,
          'UTF8'
        ),
        'sha256'
      ),
      'hex'
    );

    SELECT m.* INTO v_existing
      FROM public.customer_service_case_messages m
     WHERE m.organization_id=v_org
       AND m.author_profile_id=v_actor
       AND m.author_side='customer'
       AND m.idempotency_key=p_idempotency_key
     FOR UPDATE;

    IF FOUND THEN
      IF v_existing.customer_id IS DISTINCT FROM v_customer
         OR v_existing.case_id IS DISTINCT FROM p_case_id
         OR v_existing.request_fingerprint IS DISTINCT FROM v_fingerprint THEN
        RAISE EXCEPTION USING ERRCODE='23505',
          MESSAGE='customer case reply idempotency key was already used with different input';
      END IF;

      SELECT cs.* INTO v_case
        FROM public.customer_service_cases cs
       WHERE cs.id=v_existing.case_id
         AND cs.organization_id=v_org
         AND cs.customer_id=v_customer;
      IF NOT FOUND THEN
        RAISE EXCEPTION USING ERRCODE='42501',
          MESSAGE='case is unavailable for the active customer company';
      END IF;

      RETURN pg_catalog.jsonb_build_object(
        'id',v_existing.id,
        'case_id',v_case.id,
        'case_code',v_case.case_code,
        'status',v_case.status,
        'created_at',v_existing.created_at,
        'replayed',true
      );
    END IF;
  END IF;

  SELECT cs.* INTO v_case FROM public.customer_service_cases cs
   WHERE cs.id=p_case_id AND cs.organization_id=v_org AND cs.customer_id=v_customer
   FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION USING ERRCODE='42501',
      MESSAGE='case is unavailable for the active customer company';
  END IF;
  IF v_case.status IN ('resolved','closed') THEN
    RAISE EXCEPTION USING ERRCODE='22023',
      MESSAGE='completed case cannot receive replies; open a new service case';
  END IF;

  INSERT INTO public.customer_service_case_messages(
    organization_id,case_id,customer_id,author_profile_id,author_side,message,
    idempotency_key,request_fingerprint
  )
  VALUES(
    v_org,v_case.id,v_customer,v_actor,'customer',v_message,
    p_idempotency_key,v_fingerprint
  )
  RETURNING id,created_at INTO v_message_id,v_created_at;

  v_new_status:=CASE WHEN v_case.status='waiting_customer' THEN 'in_progress' ELSE v_case.status END;
  UPDATE public.customer_service_cases
     SET status=v_new_status,updated_at=now()
   WHERE id=v_case.id AND organization_id=v_org;

  INSERT INTO public.customer_service_case_events(
    organization_id,case_id,actor_id,event_type,old_value,new_value,note
  )
  VALUES(
    v_org,v_case.id,v_actor,'customer_message_received',
    pg_catalog.jsonb_build_object('status',v_case.status),
    pg_catalog.jsonb_build_object('status',v_new_status,'message_id',v_message_id),
    NULL
  );

  INSERT INTO public.audit_logs(organization_id,actor_id,action,entity_type,entity_id,old_value,new_value)
  VALUES(
    v_org,v_actor,'customer_service_case.customer_reply','customer_service_case',v_case.id,
    pg_catalog.jsonb_build_object('status',v_case.status),
    pg_catalog.jsonb_build_object('status',v_new_status,'message_id',v_message_id)
  );

  INSERT INTO public.notifications(organization_id,profile_id,title,body,type,is_read)
  SELECT DISTINCT v_org,p.id,
    'رد عميل على الحالة: '||v_case.case_code,
    'أضاف العميل ردًا جديدًا على الحالة "'||pg_catalog.left(v_case.subject,120)||'".',
    'info',false
  FROM public.profiles p
  JOIN public.user_roles r ON r.profile_id=p.id
  LEFT JOIN LATERAL (
    SELECT t.assigned_to FROM public.ai_tasks t
    WHERE t.organization_id=v_org AND t.source_event_key='customer-service-case:'||v_case.id::text
    ORDER BY t.created_at DESC,t.id DESC LIMIT 1
  ) task ON true
  WHERE p.organization_id=v_org AND p.is_active AND p.auth_user_id IS NOT NULL
    AND (p.id=task.assigned_to OR r.role IN ('admin','manager'));

  RETURN pg_catalog.jsonb_build_object(
    'id',v_message_id,
    'case_id',v_case.id,
    'case_code',v_case.case_code,
    'status',v_new_status,
    'created_at',v_created_at,
    'replayed',false
  );
END;
$function$;

REVOKE ALL ON FUNCTION public.add_my_customer_service_case_message(uuid,text,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.add_my_customer_service_case_message(uuid,text,text) TO authenticated;

COMMENT ON FUNCTION public.add_my_customer_service_case_message(uuid,text,text) IS
  'Tenant/customer-scoped customer reply. A mandatory client-generated idempotency key and SHA-256 payload fingerprint protect retries; unkeyed writes fail closed.';

COMMIT;
