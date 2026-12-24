BEGIN;

CREATE TABLE public.admin_runtime_error_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE RESTRICT,
  actor_profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  event_key uuid NOT NULL,
  error_name text NOT NULL
    CHECK (error_name ~ '^[A-Za-z][A-Za-z0-9_.-]{0,63}$'),
  boundary text
    CHECK (boundary IS NULL OR boundary ~ '^[A-Za-z0-9][A-Za-z0-9_.:-]{0,79}$'),
  http_status integer
    CHECK (http_status IS NULL OR http_status BETWEEN 100 AND 599),
  source text NOT NULL DEFAULT 'BROWSER' CHECK (source = 'BROWSER'),
  created_at timestamptz NOT NULL DEFAULT statement_timestamp(),
  UNIQUE (organization_id, actor_profile_id, event_key)
);

CREATE INDEX admin_runtime_error_events_org_recent_idx
  ON public.admin_runtime_error_events (organization_id, created_at DESC, id DESC);

CREATE INDEX admin_runtime_error_events_org_type_recent_idx
  ON public.admin_runtime_error_events (organization_id, error_name, created_at DESC, id DESC);

ALTER TABLE public.admin_runtime_error_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.admin_runtime_error_events FROM PUBLIC, anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.reject_admin_runtime_error_event_mutation()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $function$
BEGIN
  RAISE EXCEPTION USING ERRCODE = '55000',
    MESSAGE = 'runtime error events are immutable';
END
$function$;

REVOKE ALL ON FUNCTION public.reject_admin_runtime_error_event_mutation()
  FROM PUBLIC, anon, authenticated, service_role;

CREATE TRIGGER admin_runtime_error_events_immutable
  BEFORE UPDATE OR DELETE ON public.admin_runtime_error_events
  FOR EACH ROW
  EXECUTE FUNCTION public.reject_admin_runtime_error_event_mutation();

CREATE OR REPLACE FUNCTION public.record_admin_runtime_error_event(
  p_event_key uuid,
  p_error_name text,
  p_boundary text DEFAULT NULL,
  p_http_status integer DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_profile uuid;
  v_org uuid;
  v_recent_count bigint;
  v_inserted integer := 0;
BEGIN
  IF auth.uid() IS NULL OR public.current_auth_session_id() IS NULL THEN
    RAISE EXCEPTION USING ERRCODE = '42501',
      MESSAGE = 'an active authenticated session is required';
  END IF;

  v_profile := public.current_profile_id();
  SELECT p.organization_id INTO v_org
    FROM public.profiles p
    JOIN public.organizations o ON o.id = p.organization_id AND o.is_active = true
   WHERE p.id = v_profile
     AND p.auth_user_id = auth.uid()
     AND p.is_active = true;

  IF v_profile IS NULL OR v_org IS NULL THEN
    RAISE EXCEPTION USING ERRCODE = '42501',
      MESSAGE = 'an active organization profile is required';
  END IF;

  IF p_event_key IS NULL
     OR p_error_name IS NULL
     OR p_error_name !~ '^[A-Za-z][A-Za-z0-9_.-]{0,63}$'
     OR (p_boundary IS NOT NULL AND p_boundary !~ '^[A-Za-z0-9][A-Za-z0-9_.:-]{0,79}$')
     OR (p_http_status IS NOT NULL AND p_http_status NOT BETWEEN 100 AND 599) THEN
    RAISE EXCEPTION USING ERRCODE = '22023',
      MESSAGE = 'runtime error event metadata is invalid';
  END IF;

  -- Make retries idempotent before applying the per-profile rate limit.
  IF EXISTS (
    SELECT 1
      FROM public.admin_runtime_error_events e
     WHERE e.organization_id = v_org
       AND e.actor_profile_id = v_profile
       AND e.event_key = p_event_key
  ) THEN
    RETURN pg_catalog.jsonb_build_object('accepted', true, 'inserted', false, 'reason', 'DUPLICATE');
  END IF;

  PERFORM pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(v_org::text || ':' || v_profile::text, 0)
  );

  SELECT count(*) INTO v_recent_count
    FROM public.admin_runtime_error_events e
   WHERE e.organization_id = v_org
     AND e.actor_profile_id = v_profile
     AND e.created_at >= statement_timestamp() - interval '10 minutes';

  IF v_recent_count >= 60 THEN
    RETURN pg_catalog.jsonb_build_object('accepted', false, 'inserted', false, 'reason', 'RATE_LIMITED');
  END IF;

  INSERT INTO public.admin_runtime_error_events (
    organization_id, actor_profile_id, event_key, error_name, boundary, http_status
  ) VALUES (
    v_org, v_profile, p_event_key, p_error_name, p_boundary, p_http_status
  )
  ON CONFLICT (organization_id, actor_profile_id, event_key) DO NOTHING;

  GET DIAGNOSTICS v_inserted = ROW_COUNT;
  RETURN pg_catalog.jsonb_build_object(
    'accepted', true,
    'inserted', v_inserted = 1,
    'reason', CASE WHEN v_inserted = 1 THEN 'RECORDED' ELSE 'DUPLICATE' END
  );
END
$function$;

REVOKE ALL ON FUNCTION public.record_admin_runtime_error_event(uuid, text, text, integer)
  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.record_admin_runtime_error_event(uuid, text, text, integer)
  TO authenticated;

CREATE OR REPLACE FUNCTION public.list_admin_runtime_error_events(
  p_limit integer DEFAULT 50,
  p_offset integer DEFAULT 0,
  p_error_name text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_profile uuid;
  v_org uuid;
  v_limit integer := coalesce(p_limit, 50);
  v_offset integer := coalesce(p_offset, 0);
  v_total bigint;
  v_items jsonb;
BEGIN
  IF auth.uid() IS NULL OR public.current_auth_session_id() IS NULL THEN
    RAISE EXCEPTION USING ERRCODE = '42501',
      MESSAGE = 'a live authenticated session is required';
  END IF;

  v_profile := public.current_profile_id();
  SELECT p.organization_id INTO v_org
    FROM public.profiles p
    JOIN public.organizations o ON o.id = p.organization_id AND o.is_active = true
   WHERE p.id = v_profile
     AND p.auth_user_id = auth.uid()
     AND p.is_active = true;

  IF v_profile IS NULL OR v_org IS NULL OR NOT EXISTS (
    SELECT 1
      FROM public.user_roles r
     WHERE r.profile_id = v_profile
       AND r.role IN ('admin', 'manager')
  ) THEN
    RAISE EXCEPTION USING ERRCODE = '42501',
      MESSAGE = 'runtime error log requires an active organization administrator or manager';
  END IF;

  IF p_error_name IS NOT NULL
     AND p_error_name !~ '^[A-Za-z][A-Za-z0-9_.-]{0,63}$' THEN
    RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'runtime error type filter is invalid';
  END IF;
  IF v_limit < 1 OR v_limit > 100 OR v_offset < 0 OR v_offset > 10000 THEN
    RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'runtime error log page bounds are invalid';
  END IF;

  SELECT count(*) INTO v_total
    FROM public.admin_runtime_error_events e
   WHERE e.organization_id = v_org
     AND (p_error_name IS NULL OR e.error_name = p_error_name);

  SELECT coalesce(
    pg_catalog.jsonb_agg(
      pg_catalog.jsonb_build_object(
        'id', page_row.id,
        'error_name', page_row.error_name,
        'boundary', page_row.boundary,
        'http_status', page_row.http_status,
        'source', page_row.source,
        'created_at', page_row.created_at
      )
      ORDER BY page_row.created_at DESC, page_row.id DESC
    ),
    '[]'::jsonb
  )
  INTO v_items
  FROM (
    SELECT e.id, e.error_name, e.boundary, e.http_status, e.source, e.created_at
      FROM public.admin_runtime_error_events e
     WHERE e.organization_id = v_org
       AND (p_error_name IS NULL OR e.error_name = p_error_name)
     ORDER BY e.created_at DESC, e.id DESC
     LIMIT v_limit OFFSET v_offset
  ) AS page_row;

  RETURN pg_catalog.jsonb_build_object(
    'items', v_items,
    'total', v_total,
    'limit', v_limit,
    'offset', v_offset
  );
END
$function$;

REVOKE ALL ON FUNCTION public.list_admin_runtime_error_events(integer, integer, text)
  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.list_admin_runtime_error_events(integer, integer, text)
  TO authenticated;

COMMENT ON TABLE public.admin_runtime_error_events IS
  'Append-only, tenant-scoped runtime diagnostics. Stores only allowlisted error class, safe boundary key, HTTP status, source and server timestamp; never stores message, stack, URL, token or customer payload. Direct table access is denied.';
COMMENT ON FUNCTION public.record_admin_runtime_error_event(uuid, text, text, integer) IS
  'Accepts minimal browser diagnostic metadata for the authenticated profile-derived organization, with idempotent event keys and a per-profile rate limit of 60 events per 10 minutes.';
COMMENT ON FUNCTION public.list_admin_runtime_error_events(integer, integer, text) IS
  'Returns a bounded, tenant-derived runtime error read model for active admin/manager sessions only.';

COMMIT;
