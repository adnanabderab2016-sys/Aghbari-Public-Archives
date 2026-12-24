-- Cursor-paginated Customer 360 interaction history.
-- Keeps the existing staff/tenant authorization and source-backed follow-up projection.

BEGIN;

CREATE INDEX IF NOT EXISTS customer_interactions_customer_history_keyset_idx
  ON public.customer_interactions(
    organization_id,
    customer_id,
    interaction_at DESC,
    created_at DESC,
    id DESC
  );

CREATE OR REPLACE FUNCTION public.get_customer_interaction_history_page(
  p_customer_id uuid,
  p_limit integer DEFAULT 50,
  p_before_interaction_at timestamptz DEFAULT NULL,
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
  v_org uuid:=public.current_organization_id();
  v_limit integer:=greatest(1,least(coalesce(p_limit,50),100));
  v_cursor_is_empty boolean;
  v_cursor_is_complete boolean;
  v_customer_id uuid;
  v_result jsonb;
BEGIN
  IF auth.uid() IS NULL OR v_actor IS NULL OR v_org IS NULL OR NOT public.is_staff()
     OR NOT EXISTS (
       SELECT 1
       FROM public.profiles p
       WHERE p.id=v_actor
         AND p.auth_user_id=auth.uid()
         AND p.organization_id=v_org
         AND p.is_active
     ) THEN
    RAISE EXCEPTION USING ERRCODE='42501',
      MESSAGE='active staff permission is required to read customer interaction history';
  END IF;

  v_cursor_is_empty :=
    p_before_interaction_at IS NULL
    AND p_before_created_at IS NULL
    AND p_before_id IS NULL;
  v_cursor_is_complete :=
    p_before_interaction_at IS NOT NULL
    AND p_before_created_at IS NOT NULL
    AND p_before_id IS NOT NULL;

  IF NOT v_cursor_is_empty AND NOT v_cursor_is_complete THEN
    RAISE EXCEPTION USING ERRCODE='22023',
      MESSAGE='customer interaction history cursor must include all ordering fields';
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
    SELECT
      i.id,
      i.interaction_type,
      i.subject,
      i.details,
      i.interaction_at,
      i.next_follow_up_at,
      i.created_at,
      coalesce(nullif(pg_catalog.btrim(profile.full_name),''),'موظف') AS recorded_by_name,
      follow_up.id AS follow_up_task_id,
      follow_up.due_at AS follow_up_due_at,
      follow_up.status AS follow_up_status,
      follow_up.task_payload->'manager_cancellation'->>'reason' AS follow_up_cancellation_reason,
      follow_up.updated_at AS follow_up_updated_at
    FROM public.customer_interactions i
    LEFT JOIN public.profiles profile
      ON profile.id=i.recorded_by
     AND profile.organization_id=v_org
    LEFT JOIN LATERAL (
      SELECT t.id,t.due_at,t.status,t.task_payload,t.updated_at
        FROM public.ai_tasks t
       WHERE t.organization_id=v_org
         AND t.task_type='customer_follow_up'
         AND t.source_entity_type='customer_interactions'
         AND t.source_entity_id=i.id
         AND t.source_event_key='customer-follow-up:'||i.id::text
       ORDER BY t.created_at DESC,t.id DESC
       LIMIT 1
    ) follow_up ON true
    WHERE i.organization_id=v_org
      AND i.customer_id=v_customer_id
      AND (
        v_cursor_is_empty
        OR (i.interaction_at,i.created_at,i.id) <
           (p_before_interaction_at,p_before_created_at,p_before_id)
      )
    ORDER BY i.interaction_at DESC,i.created_at DESC,i.id DESC
    LIMIT v_limit+1
  ),
  page AS MATERIALIZED (
    SELECT *
      FROM selected
     ORDER BY interaction_at DESC,created_at DESC,id DESC
     LIMIT v_limit
  ),
  page_meta AS (
    SELECT pg_catalog.count(*)>v_limit AS has_more
      FROM selected
  ),
  last_record AS (
    SELECT interaction_at,created_at,id
      FROM page
     ORDER BY interaction_at ASC,created_at ASC,id ASC
     LIMIT 1
  )
  SELECT pg_catalog.jsonb_build_object(
    'items',
      coalesce((
        SELECT pg_catalog.jsonb_agg(
          pg_catalog.jsonb_build_object(
            'id',p.id,
            'interaction_type',p.interaction_type,
            'subject',p.subject,
            'details',p.details,
            'interaction_at',p.interaction_at,
            'next_follow_up_at',p.next_follow_up_at,
            'created_at',p.created_at,
            'recorded_by_name',p.recorded_by_name,
            'follow_up_task_id',p.follow_up_task_id,
            'follow_up_due_at',p.follow_up_due_at,
            'follow_up_status',p.follow_up_status,
            'follow_up_cancellation_reason',p.follow_up_cancellation_reason,
            'follow_up_updated_at',p.follow_up_updated_at
          )
          ORDER BY p.interaction_at DESC,p.created_at DESC,p.id DESC
        )
        FROM page p
      ),'[]'::jsonb),
    'has_more',meta.has_more,
    'next_cursor',
      CASE WHEN meta.has_more THEN pg_catalog.jsonb_build_object(
        'interaction_at',last_row.interaction_at,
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

REVOKE ALL ON FUNCTION public.get_customer_interaction_history_page(uuid,integer,timestamptz,timestamptz,uuid)
  FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.get_customer_interaction_history_page(uuid,integer,timestamptz,timestamptz,uuid)
  TO authenticated;

COMMENT ON FUNCTION public.get_customer_interaction_history_page(uuid,integer,timestamptz,timestamptz,uuid) IS
  'Returns keyset-paginated Customer 360 interaction history with linked follow-up task state, ordered by interaction_at/created_at/id, restricted to active staff in the current organization.';

COMMIT;
