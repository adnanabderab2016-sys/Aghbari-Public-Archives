-- Staff replies on customer-service cases must be replay-safe after uncertain RPC responses.
-- The customer-reply lane uses the same columns but a separate author_side key space.
BEGIN;

CREATE UNIQUE INDEX IF NOT EXISTS customer_service_case_messages_staff_reply_key_uidx
  ON public.customer_service_case_messages(organization_id,author_profile_id,idempotency_key)
  WHERE author_side='staff' AND idempotency_key IS NOT NULL;

DROP FUNCTION IF EXISTS public.add_customer_service_case_staff_message(uuid,text);

CREATE FUNCTION public.add_customer_service_case_staff_message(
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
  v_message text:=pg_catalog.btrim(coalesce(p_message,''));
  v_case public.customer_service_cases%ROWTYPE;
  v_existing public.customer_service_case_messages%ROWTYPE;
  v_message_id uuid;
  v_created_at timestamptz;
  v_fingerprint text;
BEGIN
  IF auth.uid() IS NULL OR v_actor IS NULL OR v_org IS NULL OR NOT public.is_staff()
     OR NOT EXISTS (
       SELECT 1 FROM public.profiles p
        WHERE p.id=v_actor AND p.auth_user_id=auth.uid()
          AND p.organization_id=v_org AND p.is_active
     ) THEN
    RAISE EXCEPTION USING ERRCODE='42501',
      MESSAGE='active same-organization staff permission is required to reply to a customer';
  END IF;

  IF p_case_id IS NULL OR v_message='' OR pg_catalog.length(v_message)>2000
     OR (
       p_idempotency_key IS NOT NULL
       AND p_idempotency_key !~ '^[A-Za-z0-9_-]{16,128}$'
     ) THEN
    RAISE EXCEPTION USING ERRCODE='22023',
      MESSAGE='customer reply or idempotency key is invalid';
  END IF;

  IF p_idempotency_key IS NOT NULL THEN
    -- Lock the tenant + author + key tuple before inspecting the persisted request.
    PERFORM pg_catalog.pg_advisory_xact_lock(
      pg_catalog.hashtextextended(v_org::text||':'||v_actor::text||':'||p_idempotency_key,0)
    );

    v_fingerprint:=pg_catalog.encode(
      extensions.digest(
        pg_catalog.convert_to(
          pg_catalog.jsonb_build_object(
            'organization_id',v_org,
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
       AND m.author_side='staff'
       AND m.idempotency_key=p_idempotency_key
     FOR UPDATE;

    IF FOUND THEN
      IF v_existing.case_id IS DISTINCT FROM p_case_id
         OR v_existing.request_fingerprint IS DISTINCT FROM v_fingerprint THEN
        RAISE EXCEPTION USING ERRCODE='23505',
          MESSAGE='staff case reply idempotency key was already used with different input';
      END IF;

      SELECT cs.* INTO v_case
        FROM public.customer_service_cases cs
       WHERE cs.id=v_existing.case_id
         AND cs.organization_id=v_org;
      IF NOT FOUND THEN
        RAISE EXCEPTION USING ERRCODE='42501',
          MESSAGE='customer case is unavailable for the active organization';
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

  SELECT cs.* INTO v_case
    FROM public.customer_service_cases cs
   WHERE cs.id=p_case_id AND cs.organization_id=v_org
   FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION USING ERRCODE='42501',
      MESSAGE='customer case is unavailable for the active organization';
  END IF;
  IF v_case.status IN ('resolved','closed') THEN
    RAISE EXCEPTION USING ERRCODE='22023',
      MESSAGE='completed case cannot receive a staff reply';
  END IF;

  INSERT INTO public.customer_service_case_messages(
    organization_id,case_id,customer_id,author_profile_id,author_side,message,
    idempotency_key,request_fingerprint
  )
  VALUES(
    v_org,v_case.id,v_case.customer_id,v_actor,'staff',v_message,
    p_idempotency_key,v_fingerprint
  )
  RETURNING id,created_at INTO v_message_id,v_created_at;

  UPDATE public.customer_service_cases
     SET status='waiting_customer',updated_at=pg_catalog.now()
   WHERE id=v_case.id AND organization_id=v_org;

  INSERT INTO public.customer_service_case_events(
    organization_id,case_id,actor_id,event_type,old_value,new_value,note
  )
  VALUES(
    v_org,v_case.id,v_actor,'staff_reply_sent',
    pg_catalog.jsonb_build_object('status',v_case.status),
    pg_catalog.jsonb_build_object('status','waiting_customer','message_id',v_message_id),
    NULL
  );

  INSERT INTO public.audit_logs(organization_id,actor_id,action,entity_type,entity_id,old_value,new_value)
  VALUES(
    v_org,v_actor,'customer_service_case.staff_reply','customer_service_case',v_case.id,
    pg_catalog.jsonb_build_object('status',v_case.status),
    pg_catalog.jsonb_build_object('status','waiting_customer','message_id',v_message_id)
  );

  INSERT INTO public.notifications(organization_id,profile_id,title,body,type,is_read)
  SELECT DISTINCT v_org,p.id,
    'رد فريق الأغبري على الحالة: '||v_case.case_code,
    'أضاف فريق الأغبري ردًا جديدًا على الحالة "'||pg_catalog.left(v_case.subject,120)||'". افتح مركز خدمة العملاء لقراءة الرد.',
    'info',false
  FROM public.profiles p
  JOIN public.user_roles r ON r.profile_id=p.id
  LEFT JOIN public.customer_company_memberships m
    ON m.profile_id=p.id AND m.customer_id=v_case.customer_id
   AND m.organization_id=v_org AND m.status='active'
  WHERE p.organization_id=v_org AND p.is_active AND p.auth_user_id IS NOT NULL
    AND r.role='customer'
    AND (p.id=(SELECT c.profile_id FROM public.customers c WHERE c.id=v_case.customer_id AND c.organization_id=v_org)
         OR m.id IS NOT NULL);

  RETURN pg_catalog.jsonb_build_object(
    'id',v_message_id,'case_id',v_case.id,'case_code',v_case.case_code,
    'status','waiting_customer','created_at',v_created_at,'replayed',false
  );
END;
$function$;

REVOKE ALL ON FUNCTION public.add_customer_service_case_staff_message(uuid,text,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.add_customer_service_case_staff_message(uuid,text,text) TO authenticated;

COMMENT ON FUNCTION public.add_customer_service_case_staff_message(uuid,text,text) IS
  'Tenant-scoped staff reply. Client-generated key plus SHA-256 payload fingerprint makes retries exactly-once for message, case event, audit and customer notifications.';

COMMIT;
