-- Customer loyalty ledger: explicit currency policy, source-aware accrual and immutable return adjustments.
-- No default rate, no expiry, no FX conversion and no redemption operation are introduced.
BEGIN;

INSERT INTO public.authorization_capabilities(
  capability_key,domain,resource,action,sensitivity,scope_kind,approval_mode,
  separation_of_duties,state_requirements,legacy_operation_id
)
VALUES(
  'loyalty.program.manage','loyalty','customer_loyalty_program','manage','financial','organization',
  'none',false,'{"currency_specific":true,"explicit_policy_required":true,"redemption_disabled":true}',NULL
)
ON CONFLICT(capability_key) DO NOTHING;

INSERT INTO public.authorization_role_capabilities(role,capability_key,grant_source)
VALUES('admin','loyalty.program.manage','server-boundary:customer-loyalty-policy')
ON CONFLICT(role,capability_key) DO NOTHING;

CREATE TABLE public.customer_loyalty_program_policies(
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE RESTRICT,
  currency text NOT NULL CHECK(currency ~ '^[A-Z]{3}$'),
  points_per_currency_unit numeric(18,6) NOT NULL
    CHECK(points_per_currency_unit>0 AND points_per_currency_unit<=1000000),
  enabled boolean NOT NULL DEFAULT true,
  redemption_enabled boolean NOT NULL DEFAULT false CHECK(redemption_enabled=false),
  policy_revision integer NOT NULL DEFAULT 1 CHECK(policy_revision>0),
  effective_from timestamptz NOT NULL DEFAULT pg_catalog.clock_timestamp(),
  created_by_profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  updated_by_profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT pg_catalog.clock_timestamp(),
  updated_at timestamptz NOT NULL DEFAULT pg_catalog.clock_timestamp(),
  PRIMARY KEY(organization_id,currency)
);

CREATE TABLE public.customer_loyalty_policy_events(
  id uuid PRIMARY KEY DEFAULT pg_catalog.gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE RESTRICT,
  currency text NOT NULL CHECK(currency ~ '^[A-Z]{3}$'),
  action text NOT NULL CHECK(action IN ('configured','disabled')),
  actor_profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  idempotency_key uuid NOT NULL,
  request_fingerprint text NOT NULL CHECK(request_fingerprint ~ '^[0-9a-f]{64}$'),
  policy_revision integer NOT NULL CHECK(policy_revision>0),
  result jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT pg_catalog.clock_timestamp(),
  UNIQUE(organization_id,idempotency_key)
);

CREATE TABLE public.customer_loyalty_ledger(
  id uuid PRIMARY KEY DEFAULT pg_catalog.gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE RESTRICT,
  customer_id uuid NOT NULL REFERENCES public.customers(id) ON DELETE RESTRICT,
  invoice_id uuid NOT NULL REFERENCES public.customer_invoices(id) ON DELETE RESTRICT,
  currency text NOT NULL CHECK(currency ~ '^[A-Z]{3}$'),
  entry_kind text NOT NULL CHECK(entry_kind IN ('earned','adjustment')),
  source_event_type text NOT NULL CHECK(source_event_type IN (
    'payment_recorded','credit_memo_posted','credit_memo_reversed'
  )),
  source_event_id uuid NOT NULL,
  policy_revision integer NOT NULL CHECK(policy_revision>0),
  eligible_amount numeric(15,2) NOT NULL CHECK(eligible_amount>=0),
  points_delta numeric(18,4) NOT NULL CHECK(points_delta<>0),
  created_by_profile_id uuid REFERENCES public.profiles(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT pg_catalog.clock_timestamp(),
  UNIQUE(organization_id,source_event_type,source_event_id)
);
CREATE INDEX customer_loyalty_ledger_customer_history_idx
  ON public.customer_loyalty_ledger(organization_id,customer_id,currency,created_at DESC,id DESC);
CREATE INDEX customer_loyalty_ledger_invoice_idx
  ON public.customer_loyalty_ledger(organization_id,invoice_id,created_at,id);

ALTER TABLE public.customer_loyalty_program_policies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_loyalty_policy_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_loyalty_ledger ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.customer_loyalty_program_policies FROM PUBLIC,anon,authenticated;
REVOKE ALL ON TABLE public.customer_loyalty_policy_events FROM PUBLIC,anon,authenticated;
REVOKE ALL ON TABLE public.customer_loyalty_ledger FROM PUBLIC,anon,authenticated;

CREATE OR REPLACE FUNCTION public.prevent_customer_loyalty_ledger_mutation()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=''
AS $function$
BEGIN
  RAISE EXCEPTION USING ERRCODE='42501',
    MESSAGE='customer loyalty ledger and policy events are append-only';
END;
$function$;
REVOKE ALL ON FUNCTION public.prevent_customer_loyalty_ledger_mutation() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER customer_loyalty_ledger_append_only
  BEFORE UPDATE OR DELETE ON public.customer_loyalty_ledger
  FOR EACH ROW EXECUTE FUNCTION public.prevent_customer_loyalty_ledger_mutation();
CREATE TRIGGER customer_loyalty_policy_events_append_only
  BEFORE UPDATE OR DELETE ON public.customer_loyalty_policy_events
  FOR EACH ROW EXECUTE FUNCTION public.prevent_customer_loyalty_ledger_mutation();

CREATE OR REPLACE FUNCTION public.configure_customer_loyalty_policy(
  p_currency text,p_points_per_currency_unit numeric,p_idempotency_key uuid
)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=''
AS $function$
DECLARE
  v_actor uuid:=public.current_profile_id();
  v_org uuid;
  v_currency text:=pg_catalog.upper(pg_catalog.btrim(coalesce(p_currency,'')));
  v_rate numeric(18,6);
  v_fingerprint text;
  v_existing public.customer_loyalty_policy_events%ROWTYPE;
  v_result jsonb;
BEGIN
  IF auth.uid() IS NULL OR v_actor IS NULL
     OR NOT public.current_actor_has_capability('loyalty.program.manage') THEN
    RAISE EXCEPTION USING ERRCODE='42501',MESSAGE='loyalty.program.manage capability is required';
  END IF;
  SELECT p.organization_id INTO v_org
    FROM public.profiles p WHERE p.id=v_actor AND p.auth_user_id=auth.uid() AND p.is_active;
  IF v_org IS NULL THEN RAISE EXCEPTION USING ERRCODE='42501',MESSAGE='active organization profile is required'; END IF;
  IF v_currency !~ '^[A-Z]{3}$' OR p_points_per_currency_unit IS NULL
     OR p_points_per_currency_unit::text IN ('NaN','Infinity','-Infinity')
     OR p_points_per_currency_unit<=0 OR p_points_per_currency_unit>1000000
     OR p_points_per_currency_unit<>pg_catalog.round(p_points_per_currency_unit,6)
     OR p_idempotency_key IS NULL THEN
    RAISE EXCEPTION USING ERRCODE='22023',
      MESSAGE='currency, explicit positive points rate and idempotency key are required';
  END IF;
  v_rate:=p_points_per_currency_unit::numeric(18,6);
  v_fingerprint:=pg_catalog.encode(extensions.digest(pg_catalog.convert_to(
    pg_catalog.jsonb_build_object('currency',v_currency,'rate',v_rate::text,'redemption_enabled',false)::text,'UTF8'
  ),'sha256'),'hex');
  PERFORM pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(v_org::text||':customer-loyalty-policy:'||v_currency,0)
  );
  SELECT e.* INTO v_existing FROM public.customer_loyalty_policy_events e
   WHERE e.organization_id=v_org AND e.idempotency_key=p_idempotency_key FOR UPDATE;
  IF FOUND THEN
    IF v_existing.request_fingerprint IS DISTINCT FROM v_fingerprint OR v_existing.action<>'configured' THEN
      RAISE EXCEPTION USING ERRCODE='23505',MESSAGE='loyalty policy key reused with different input';
    END IF;
    RETURN v_existing.result||pg_catalog.jsonb_build_object('replayed',true);
  END IF;
  IF EXISTS(SELECT 1 FROM public.customer_loyalty_program_policies p
    WHERE p.organization_id=v_org AND p.currency=v_currency) THEN
    RAISE EXCEPTION USING ERRCODE='23505',
      MESSAGE='a loyalty policy already exists for this currency; the rate cannot be silently rewritten';
  END IF;
  INSERT INTO public.customer_loyalty_program_policies(
    organization_id,currency,points_per_currency_unit,enabled,redemption_enabled,
    policy_revision,created_by_profile_id,updated_by_profile_id
  ) VALUES(v_org,v_currency,v_rate,true,false,1,v_actor,v_actor);
  v_result:=pg_catalog.jsonb_build_object('currency',v_currency,'policy_revision',1,'enabled',true,
    'redemption_enabled',false,'effective_from',pg_catalog.clock_timestamp());
  INSERT INTO public.customer_loyalty_policy_events(
    organization_id,currency,action,actor_profile_id,idempotency_key,request_fingerprint,policy_revision,result
  ) VALUES(v_org,v_currency,'configured',v_actor,p_idempotency_key,v_fingerprint,1,v_result);
  INSERT INTO public.audit_logs(organization_id,actor_id,action,entity_type,entity_id,old_value,new_value)
  VALUES(v_org,v_actor,'customer_loyalty.policy_configured','customer_loyalty_policy',
    pg_catalog.gen_random_uuid(),'{}'::jsonb,v_result);
  RETURN v_result||pg_catalog.jsonb_build_object('replayed',false);
END;
$function$;

CREATE OR REPLACE FUNCTION public.disable_customer_loyalty_policy(p_currency text,p_idempotency_key uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=''
AS $function$
DECLARE
  v_actor uuid:=public.current_profile_id();
  v_org uuid;
  v_currency text:=pg_catalog.upper(pg_catalog.btrim(coalesce(p_currency,'')));
  v_fingerprint text;
  v_existing public.customer_loyalty_policy_events%ROWTYPE;
  v_policy public.customer_loyalty_program_policies%ROWTYPE;
  v_result jsonb;
BEGIN
  IF auth.uid() IS NULL OR v_actor IS NULL
     OR NOT public.current_actor_has_capability('loyalty.program.manage') THEN
    RAISE EXCEPTION USING ERRCODE='42501',MESSAGE='loyalty.program.manage capability is required';
  END IF;
  SELECT p.organization_id INTO v_org FROM public.profiles p
   WHERE p.id=v_actor AND p.auth_user_id=auth.uid() AND p.is_active;
  IF v_org IS NULL THEN RAISE EXCEPTION USING ERRCODE='42501',MESSAGE='active organization profile is required'; END IF;
  IF v_currency !~ '^[A-Z]{3}$' OR p_idempotency_key IS NULL THEN
    RAISE EXCEPTION USING ERRCODE='22023',MESSAGE='currency and idempotency key are required';
  END IF;
  v_fingerprint:=pg_catalog.encode(extensions.digest(pg_catalog.convert_to(
    pg_catalog.jsonb_build_object('action','disabled','currency',v_currency)::text,'UTF8'
  ),'sha256'),'hex');
  PERFORM pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(v_org::text||':customer-loyalty-policy:'||v_currency,0)
  );
  SELECT e.* INTO v_existing FROM public.customer_loyalty_policy_events e
   WHERE e.organization_id=v_org AND e.idempotency_key=p_idempotency_key FOR UPDATE;
  IF FOUND THEN
    IF v_existing.request_fingerprint IS DISTINCT FROM v_fingerprint OR v_existing.action<>'disabled' THEN
      RAISE EXCEPTION USING ERRCODE='23505',MESSAGE='loyalty policy disable key reused with different input';
    END IF;
    RETURN v_existing.result||pg_catalog.jsonb_build_object('replayed',true);
  END IF;
  SELECT p.* INTO v_policy FROM public.customer_loyalty_program_policies p
   WHERE p.organization_id=v_org AND p.currency=v_currency FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION USING ERRCODE='P0002',MESSAGE='loyalty policy is not configured'; END IF;
  IF v_policy.enabled THEN
    UPDATE public.customer_loyalty_program_policies
       SET enabled=false,policy_revision=policy_revision+1,
           updated_by_profile_id=v_actor,updated_at=pg_catalog.clock_timestamp()
     WHERE organization_id=v_org AND currency=v_currency RETURNING * INTO v_policy;
  END IF;
  v_result:=pg_catalog.jsonb_build_object('currency',v_currency,'policy_revision',v_policy.policy_revision,
    'enabled',false,'redemption_enabled',false);
  INSERT INTO public.customer_loyalty_policy_events(
    organization_id,currency,action,actor_profile_id,idempotency_key,request_fingerprint,policy_revision,result
  ) VALUES(v_org,v_currency,'disabled',v_actor,p_idempotency_key,v_fingerprint,v_policy.policy_revision,v_result);
  INSERT INTO public.audit_logs(organization_id,actor_id,action,entity_type,entity_id,old_value,new_value)
  VALUES(v_org,v_actor,'customer_loyalty.policy_disabled','customer_loyalty_policy',
    pg_catalog.gen_random_uuid(),pg_catalog.jsonb_build_object('enabled',true),v_result);
  RETURN v_result||pg_catalog.jsonb_build_object('replayed',false);
END;
$function$;

CREATE OR REPLACE FUNCTION public.list_customer_loyalty_policies_for_admin()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path=''
AS $function$
DECLARE
  v_actor uuid:=public.current_profile_id();
  v_org uuid;
  v_policies jsonb;
BEGIN
  IF auth.uid() IS NULL OR v_actor IS NULL
     OR NOT public.current_actor_has_capability('loyalty.program.manage') THEN
    RAISE EXCEPTION USING ERRCODE='42501',
      MESSAGE='loyalty.program.manage capability is required';
  END IF;
  SELECT p.organization_id INTO v_org
    FROM public.profiles p
   WHERE p.id=v_actor AND p.auth_user_id=auth.uid() AND p.is_active;
  IF v_org IS NULL THEN
    RAISE EXCEPTION USING ERRCODE='42501',MESSAGE='active organization profile is required';
  END IF;
  SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'currency',p.currency,
    'points_per_currency_unit',p.points_per_currency_unit::text,
    'enabled',p.enabled,
    'policy_revision',p.policy_revision,
    'effective_from',p.effective_from,
    'updated_at',p.updated_at
  ) ORDER BY p.currency),'[]'::jsonb)
    INTO v_policies
    FROM public.customer_loyalty_program_policies p
   WHERE p.organization_id=v_org;
  RETURN jsonb_build_object(
    'policies',v_policies,
    'redemption_enabled',false,
    'as_of',statement_timestamp()
  );
END;
$function$;
REVOKE ALL ON FUNCTION public.list_customer_loyalty_policies_for_admin() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.list_customer_loyalty_policies_for_admin() TO authenticated;

CREATE OR REPLACE FUNCTION public.sync_customer_loyalty_invoice(
  p_invoice_id uuid,p_source_event_type text,p_source_event_id uuid,p_actor_profile_id uuid DEFAULT NULL
)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=''
AS $function$
DECLARE
  v_invoice public.customer_invoices%ROWTYPE;
  v_binding public.customer_financial_source_bindings%ROWTYPE;
  v_policy public.customer_loyalty_program_policies%ROWTYPE;
  v_paid numeric(15,2);v_credits numeric(15,2);v_eligible numeric(15,2);
  v_target numeric(18,4):=0;v_existing numeric(18,4):=0;v_delta numeric(18,4);
BEGIN
  IF p_invoice_id IS NULL OR p_source_event_id IS NULL
     OR p_source_event_type NOT IN ('payment_recorded','credit_memo_posted','credit_memo_reversed') THEN
    RAISE EXCEPTION USING ERRCODE='22023',MESSAGE='valid loyalty source event is required';
  END IF;
  SELECT i.* INTO v_invoice FROM public.customer_invoices i WHERE i.id=p_invoice_id;
  IF NOT FOUND THEN RETURN; END IF;
  PERFORM pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(v_invoice.organization_id::text||':customer-loyalty-invoice:'||v_invoice.id::text,0)
  );
  SELECT b.* INTO v_binding FROM public.customer_financial_source_bindings b
   WHERE b.organization_id=v_invoice.organization_id AND b.customer_id=v_invoice.customer_id;
  IF NOT FOUND OR v_binding.source_mode<>'APP_ONLY' OR v_binding.source_status<>'active' THEN RETURN; END IF;
  SELECT p.* INTO v_policy FROM public.customer_loyalty_program_policies p
   WHERE p.organization_id=v_invoice.organization_id AND p.currency=v_invoice.currency AND p.enabled;
  IF NOT FOUND THEN RETURN; END IF;

  SELECT COALESCE(sum(cp.amount),0)::numeric(15,2) INTO v_paid
    FROM public.customer_payments cp
   WHERE cp.organization_id=v_invoice.organization_id AND cp.customer_id=v_invoice.customer_id AND cp.invoice_id=v_invoice.id;
  SELECT COALESCE(sum(cm.total_amount),0)::numeric(15,2) INTO v_credits
    FROM public.customer_return_credit_memos cm
   WHERE cm.organization_id=v_invoice.organization_id AND cm.customer_id=v_invoice.customer_id
     AND cm.invoice_id=v_invoice.id AND cm.status='posted' AND cm.reversed_at IS NULL;
  v_eligible:=LEAST(v_paid,GREATEST(v_invoice.total_amount-v_credits,0));
  IF v_invoice.status<>'void' AND v_paid+v_credits>=v_invoice.total_amount THEN
    v_target:=round(v_eligible*v_policy.points_per_currency_unit,4);
  END IF;
  SELECT COALESCE(sum(l.points_delta),0)::numeric(18,4) INTO v_existing
    FROM public.customer_loyalty_ledger l
   WHERE l.organization_id=v_invoice.organization_id AND l.customer_id=v_invoice.customer_id AND l.invoice_id=v_invoice.id;
  -- A policy applies only to invoices issued after activation. Existing invoices are not backfilled.
  IF v_existing=0 AND v_invoice.issued_at<v_policy.effective_from THEN RETURN; END IF;
  v_delta:=v_target-v_existing;
  IF v_delta=0 THEN RETURN; END IF;
  INSERT INTO public.customer_loyalty_ledger(
    organization_id,customer_id,invoice_id,currency,entry_kind,source_event_type,source_event_id,
    policy_revision,eligible_amount,points_delta,created_by_profile_id
  )
  VALUES(
    v_invoice.organization_id,v_invoice.customer_id,v_invoice.id,v_invoice.currency,
    CASE WHEN v_delta>0 THEN 'earned' ELSE 'adjustment' END,
    p_source_event_type,p_source_event_id,v_policy.policy_revision,v_eligible,v_delta,p_actor_profile_id
  ) ON CONFLICT(organization_id,source_event_type,source_event_id) DO NOTHING;
END;
$function$;
REVOKE ALL ON FUNCTION public.sync_customer_loyalty_invoice(uuid,text,uuid,uuid) FROM PUBLIC,anon,authenticated;

CREATE OR REPLACE FUNCTION public.capture_customer_loyalty_payment()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=''
AS $function$
BEGIN
  PERFORM public.sync_customer_loyalty_invoice(NEW.invoice_id,'payment_recorded',NEW.id,NEW.created_by);
  RETURN NEW;
END;
$function$;
REVOKE ALL ON FUNCTION public.capture_customer_loyalty_payment() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER customer_loyalty_payment_capture AFTER INSERT ON public.customer_payments
FOR EACH ROW EXECUTE FUNCTION public.capture_customer_loyalty_payment();

CREATE OR REPLACE FUNCTION public.capture_customer_loyalty_credit_memo()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=''
AS $function$
DECLARE v_type text;v_actor uuid;
BEGIN
  IF NEW.status='posted' AND OLD.status IS DISTINCT FROM NEW.status THEN
    v_type:='credit_memo_posted';v_actor:=NEW.posted_by_profile_id;
  ELSIF NEW.reversed_at IS NOT NULL AND OLD.reversed_at IS NULL THEN
    v_type:='credit_memo_reversed';v_actor:=NEW.reversed_by_profile_id;
  ELSE RETURN NEW;
  END IF;
  PERFORM public.sync_customer_loyalty_invoice(NEW.invoice_id,v_type,NEW.id,v_actor);
  RETURN NEW;
END;
$function$;
REVOKE ALL ON FUNCTION public.capture_customer_loyalty_credit_memo() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER customer_loyalty_credit_memo_capture AFTER UPDATE OF status,reversed_at ON public.customer_return_credit_memos
FOR EACH ROW EXECUTE FUNCTION public.capture_customer_loyalty_credit_memo();

CREATE OR REPLACE FUNCTION public.get_my_customer_loyalty_wallet()
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=''
AS $function$
DECLARE
  v_profile uuid:=public.current_profile_id();v_customer uuid:=public.current_customer_id();v_org uuid;
  v_binding public.customer_financial_source_bindings%ROWTYPE;
  v_wallets jsonb:='[]'::jsonb;v_history jsonb:='[]'::jsonb;
  v_policy_count integer:=0;v_status text:='AVAILABLE';v_reason text:=NULL;v_stale boolean:=false;
BEGIN
  IF auth.uid() IS NULL OR v_profile IS NULL OR v_customer IS NULL
     OR NOT public.current_customer_can('catalog.read')
     OR NOT EXISTS(
       SELECT 1 FROM public.profiles p JOIN public.user_roles r ON r.profile_id=p.id AND r.role='customer'
        WHERE p.id=v_profile AND p.auth_user_id=auth.uid()
          AND p.organization_id=public.current_organization_id() AND p.is_active
     ) THEN
    RAISE EXCEPTION USING ERRCODE='42501',MESSAGE='active customer catalog access is required to read loyalty points';
  END IF;
  SELECT p.organization_id INTO v_org FROM public.profiles p
   JOIN public.organizations o ON o.id=p.organization_id AND o.is_active
   WHERE p.id=v_profile AND p.auth_user_id=auth.uid() AND p.is_active;
  IF v_org IS NULL OR NOT EXISTS(SELECT 1 FROM public.customers c
    WHERE c.id=v_customer AND c.organization_id=v_org AND c.status='approved') THEN
    RAISE EXCEPTION USING ERRCODE='42501',MESSAGE='customer loyalty wallet is outside the active organization';
  END IF;
  SELECT b.* INTO v_binding FROM public.customer_financial_source_bindings b
   WHERE b.organization_id=v_org AND b.customer_id=v_customer;
  IF NOT FOUND OR v_binding.source_status<>'active' THEN
    v_status:='UNAVAILABLE';v_reason:='CUSTOMER_FINANCIAL_SOURCE_INACTIVE';
  ELSIF v_binding.source_mode<>'APP_ONLY' THEN
    v_stale:=v_binding.source_as_of IS NULL OR v_binding.source_as_of<statement_timestamp()-interval '24 hours';
    v_status:=CASE WHEN v_stale THEN 'STALE' ELSE 'UNAVAILABLE' END;
    v_reason:=CASE WHEN v_stale THEN 'EXTERNAL_SOURCE_STALE' ELSE 'EXTERNAL_LOYALTY_ADAPTER_UNAVAILABLE' END;
  ELSE
    SELECT count(*)::integer INTO v_policy_count FROM public.customer_loyalty_program_policies p
     WHERE p.organization_id=v_org AND p.enabled;
    IF v_policy_count=0 THEN v_status:='UNAVAILABLE';v_reason:='LOYALTY_POLICY_NOT_CONFIGURED';
    ELSE
      SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'currency',w.currency,'points_balance',w.points_balance::text,
        'points_earned',w.points_earned::text,'entry_count',w.entry_count
      ) ORDER BY w.currency),'[]'::jsonb) INTO v_wallets
      FROM (
        SELECT p.currency,COALESCE(sum(l.points_delta),0)::numeric(18,4) points_balance,
          COALESCE(sum(GREATEST(l.points_delta,0)),0)::numeric(18,4) points_earned,count(l.id)::integer entry_count
        FROM public.customer_loyalty_program_policies p
        LEFT JOIN public.customer_loyalty_ledger l
          ON l.organization_id=p.organization_id AND l.customer_id=v_customer AND l.currency=p.currency
        WHERE p.organization_id=v_org AND p.enabled GROUP BY p.currency
      ) w;
      SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'currency',h.currency,'event_type',h.event_type,'points_delta',h.points_delta::text,
        'occurred_at',h.created_at,'description',h.description
      ) ORDER BY h.created_at DESC,h.id DESC),'[]'::jsonb) INTO v_history
      FROM (
        SELECT l.id,l.currency,l.points_delta,l.created_at,
          l.source_event_type event_type,
          CASE l.source_event_type
            WHEN 'payment_recorded' THEN 'نقاط مقابل فاتورة مسددة'
            WHEN 'credit_memo_posted' THEN 'تسوية نقاط بسبب مرتجع معتمد'
            WHEN 'credit_memo_reversed' THEN 'عكس تسوية المرتجع'
          END description
        FROM public.customer_loyalty_ledger l
        JOIN public.customer_loyalty_program_policies p
          ON p.organization_id=l.organization_id AND p.currency=l.currency AND p.enabled
        WHERE l.organization_id=v_org AND l.customer_id=v_customer
        ORDER BY l.created_at DESC,l.id DESC LIMIT 50
      ) h;
    END IF;
  END IF;
  RETURN jsonb_build_object(
    'status',v_status,'reason',v_reason,'source_mode',v_binding.source_mode,
    'source_as_of',v_binding.source_as_of,
    'wallets',CASE WHEN v_status='AVAILABLE' THEN v_wallets ELSE '[]'::jsonb END,
    'history',CASE WHEN v_status='AVAILABLE' THEN v_history ELSE '[]'::jsonb END,
    'redemption_enabled',false,'as_of',clock_timestamp()
  );
END;
$function$;

REVOKE ALL ON FUNCTION public.configure_customer_loyalty_policy(text,numeric,uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.configure_customer_loyalty_policy(text,numeric,uuid) TO authenticated;
REVOKE ALL ON FUNCTION public.disable_customer_loyalty_policy(text,uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.disable_customer_loyalty_policy(text,uuid) TO authenticated;
REVOKE ALL ON FUNCTION public.get_my_customer_loyalty_wallet() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.get_my_customer_loyalty_wallet() TO authenticated;

COMMENT ON TABLE public.customer_loyalty_program_policies IS
  'Explicit organization/currency points policy. No default rate, no expiry, and redemption is hard-disabled.';
COMMENT ON TABLE public.customer_loyalty_ledger IS
  'Append-only customer loyalty ledger derived only from fully settled APP_ONLY invoices and source-linked credit memo events.';
COMMENT ON FUNCTION public.get_my_customer_loyalty_wallet() IS
  'Read-only current-customer loyalty wallet. External or stale ERP sources never fall back to APP_ONLY points. Redemption is not supported.';

COMMIT;