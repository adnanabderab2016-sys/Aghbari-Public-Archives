-- PostgreSQL 17 acceptance: customer case paged reader must retain its membership lock and execute as VOLATILE.
\set ON_ERROR_STOP on

DO $version_guard$
BEGIN
  IF pg_catalog.current_setting('server_version_num')::integer < 170000
     OR pg_catalog.current_setting('server_version_num')::integer >= 180000 THEN
    RAISE EXCEPTION 'This acceptance requires PostgreSQL 17.';
  END IF;
END
$version_guard$;

-- Reuse the isolated two-tenant customer fixture and its real customer-reply schema.
\ir customer_service_case_reply_idempotency_acceptance.sql

ALTER TABLE public.customer_service_cases
  ADD COLUMN case_type text NOT NULL DEFAULT 'inquiry',
  ADD COLUMN description text NOT NULL DEFAULT '',
  ADD COLUMN priority text NOT NULL DEFAULT 'medium',
  ADD COLUMN created_at timestamptz NOT NULL DEFAULT pg_catalog.now(),
  ADD COLUMN response_due_at timestamptz,
  ADD COLUMN resolution_due_at timestamptz,
  ADD COLUMN first_response_at timestamptz,
  ADD COLUMN resolved_at timestamptz,
  ADD COLUMN closed_at timestamptz;

CREATE OR REPLACE FUNCTION public.current_customer_can(p_capability text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path=''
AS $function$
  SELECT p_capability IN ('service.cases.read','service.cases.reply')
     AND auth.uid() IS NOT NULL
     AND EXISTS (
       SELECT 1
         FROM public.profiles p
         JOIN public.user_roles r ON r.profile_id=p.id AND r.role='customer'
        WHERE p.id=public.current_profile_id()
          AND p.auth_user_id=auth.uid()
          AND p.organization_id=public.current_organization_id()
          AND p.is_active
          AND EXISTS (
            SELECT 1 FROM public.customers c
             WHERE c.organization_id=p.organization_id AND c.status='approved'
               AND (
                 c.profile_id=p.id
                 OR EXISTS (
                   SELECT 1 FROM public.customer_company_memberships m
                    WHERE m.profile_id=p.id AND m.customer_id=c.id
                      AND m.organization_id=c.organization_id
                      AND m.status='active' AND m.member_role='buyer'
                 )
               )
          )
     )
$function$;

-- Restore the buyer fixture after the preceding idempotency acceptance revoked it.
UPDATE public.customer_company_memberships
   SET status='active'
 WHERE id='51000000-0000-4000-8000-000000000001';

UPDATE public.customer_service_cases
   SET case_type='service_request',
       description='Customer-visible description',
       priority='high',
       created_at=CASE id
         WHEN '60000000-0000-4000-8000-000000000001' THEN '2026-12-10T08:00:00Z'::timestamptz
         WHEN '60000000-0000-4000-8000-000000000002' THEN '2026-12-10T09:00:00Z'::timestamptz
         ELSE '2026-12-10T10:00:00Z'::timestamptz
       END;

INSERT INTO public.customer_service_case_messages(
  organization_id,case_id,customer_id,author_profile_id,author_side,message
)
VALUES(
  '20000000-0000-4000-8000-000000000001',
  '60000000-0000-4000-8000-000000000002',
  '50000000-0000-4000-8000-000000000001',
  '30000000-0000-4000-8000-000000000001',
  'customer',
  'Visible customer reply'
);

\ir ../migrations/20261106233000_customer_service_portal_paged_reader.sql

DO $original_contract$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_catalog.pg_proc p
    JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
    WHERE n.nspname='public'
      AND p.proname='get_my_customer_service_cases_page'
      AND p.provolatile='s'
      AND p.prosecdef
      AND p.proconfig @> ARRAY['search_path=""']
  ) THEN
    RAISE EXCEPTION 'The original migration fixture no longer represents the STABLE locking reader.';
  END IF;
END
$original_contract$;

\ir ../migrations/20261210170000_customer_service_portal_paged_reader_volatile.sql

DO $acceptance$
DECLARE
  v_page jsonb;
  v_next jsonb;
  v_foreign jsonb;
  v_rejected boolean:=false;
BEGIN
  PERFORM pg_catalog.set_config('app.profile_id','30000000-0000-4000-8000-000000000001',false);
  PERFORM pg_catalog.set_config('app.organization_id','20000000-0000-4000-8000-000000000001',false);
  PERFORM pg_catalog.set_config('request.jwt.claim.sub','40000000-0000-4000-8000-000000000001',false);

  IF NOT EXISTS (
    SELECT 1 FROM pg_catalog.pg_proc p
    JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
    WHERE n.nspname='public'
      AND p.proname='get_my_customer_service_cases_page'
      AND p.provolatile='v'
      AND p.prosecdef
      AND p.proconfig @> ARRAY['search_path=""']
      AND p.pronargs=6
      AND p.pronargdefaults=6
  ) THEN
    RAISE EXCEPTION 'Paged reader must be VOLATILE, SECURITY DEFINER, empty-search-path and retain its six defaulted parameters.';
  END IF;

  IF NOT has_function_privilege('authenticated',
       'public.get_my_customer_service_cases_page(timestamptz,uuid,integer,text,text,text)','EXECUTE')
     OR has_function_privilege('anon',
       'public.get_my_customer_service_cases_page(timestamptz,uuid,integer,text,text,text)','EXECUTE')
     OR EXISTS (
       SELECT 1
         FROM pg_catalog.pg_proc p
         JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
         CROSS JOIN LATERAL pg_catalog.aclexplode(
           coalesce(p.proacl,pg_catalog.acldefault('f',p.proowner))
         ) acl
        WHERE n.nspname='public'
          AND p.proname='get_my_customer_service_cases_page'
          AND acl.grantee=0
          AND acl.privilege_type='EXECUTE'
     ) THEN
    RAISE EXCEPTION 'Paged reader grants must remain authenticated-only, without PUBLIC or anon execution.';
  END IF;

  -- This invocation executes the FOR KEY SHARE and post-lock membership re-check;
  -- PostgreSQL 17 rejects the same body when declared STABLE with SQLSTATE 0A000.
  v_page:=public.get_my_customer_service_cases_page(NULL,NULL,1,NULL,NULL,NULL);
  IF (v_page->>'total_count')::integer<>2
     OR (v_page->>'page_size')::integer<>1
     OR (v_page->>'has_more')::boolean IS DISTINCT FROM true
     OR pg_catalog.jsonb_array_length(v_page->'cases')<>1
     OR v_page->'next_cursor' IS NULL
     OR v_page->>'side_effects'<>'NONE' THEN
    RAISE EXCEPTION 'Customer-owned page totals, keyset cursor or side-effect declaration is incorrect: %',v_page;
  END IF;
  IF v_page->'cases'->0->>'case_code'<>'CASE-A-002'
     OR v_page->'cases'->0->'messages'->0->>'message'<>'Visible customer reply' THEN
    RAISE EXCEPTION 'Paged reader did not return the expected customer-owned case and public reply: %',v_page;
  END IF;

  v_next:=public.get_my_customer_service_cases_page(
    (v_page->'next_cursor'->>'created_at')::timestamptz,
    (v_page->'next_cursor'->>'id')::uuid,
    1,NULL,NULL,NULL
  );
  IF pg_catalog.jsonb_array_length(v_next->'cases')<>1
     OR v_next->'cases'->0->>'case_code'<>'CASE-A-001'
     OR (v_next->>'has_more')::boolean IS DISTINCT FROM false THEN
    RAISE EXCEPTION 'Keyset continuation did not return the remaining customer case: %',v_next;
  END IF;

  PERFORM pg_catalog.set_config('app.profile_id','30000000-0000-4000-8000-000000000003',false);
  PERFORM pg_catalog.set_config('app.organization_id','20000000-0000-4000-8000-000000000002',false);
  PERFORM pg_catalog.set_config('request.jwt.claim.sub','40000000-0000-4000-8000-000000000003',false);
  v_foreign:=public.get_my_customer_service_cases_page(NULL,NULL,50,NULL,NULL,NULL);
  IF (v_foreign->>'total_count')::integer<>1
     OR v_foreign->'cases'->0->>'case_code'<>'CASE-B-001' THEN
    RAISE EXCEPTION 'Customer B must see only its own tenant case: %',v_foreign;
  END IF;

  PERFORM pg_catalog.set_config('app.profile_id','30000000-0000-4000-8000-000000000004',false);
  PERFORM pg_catalog.set_config('app.organization_id','20000000-0000-4000-8000-000000000001',false);
  PERFORM pg_catalog.set_config('request.jwt.claim.sub','40000000-0000-4000-8000-000000000004',false);
  UPDATE public.customer_company_memberships
     SET status='revoked'
   WHERE id='51000000-0000-4000-8000-000000000001';
  BEGIN
    PERFORM public.get_my_customer_service_cases_page(NULL,NULL,50,NULL,NULL,NULL);
  EXCEPTION WHEN SQLSTATE '42501' THEN
    v_rejected:=true;
  END;
  IF NOT v_rejected THEN
    RAISE EXCEPTION 'Revoked company buyer must not read or page customer service cases.';
  END IF;
END
$acceptance$;

SELECT 'PASS: PostgreSQL 17 VOLATILE customer service paged reader, preserved row lock, grants, keyset pagination and tenant/membership isolation.' AS result;
