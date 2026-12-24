BEGIN;

CREATE TABLE public.erp_sync_failures (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE RESTRICT,
  scope_key text NOT NULL CHECK (scope_key ~ '^[0-9a-f]{64}$'),
  provider text NOT NULL CHECK (provider IN ('onyx_pro','al_mutakamel')),
  company_external_id text NOT NULL CHECK (length(btrim(company_external_id)) BETWEEN 1 AND 256),
  branch_external_id text NOT NULL CHECK (length(btrim(branch_external_id)) BETWEEN 1 AND 256),
  warehouse_external_id text,
  currency_code text,
  object_type text NOT NULL CHECK (object_type IN (
    'products','customers','warehouses','stock_balances','product_units','product_prices',
    'customer_financial_documents','customer_payment_receipts','customer_statement_entries'
  )),
  error_code text NOT NULL CHECK (error_code ~ '^[A-Z][A-Z0-9_]{0,63}$'),
  http_status integer NOT NULL CHECK (http_status BETWEEN 400 AND 599),
  retryable boolean NOT NULL,
  recorded_at timestamptz NOT NULL DEFAULT statement_timestamp(),
  CHECK (warehouse_external_id IS NULL OR length(btrim(warehouse_external_id)) BETWEEN 1 AND 256),
  CHECK (currency_code IS NULL OR currency_code ~ '^[A-Z]{3}$'),
  CHECK (object_type NOT IN ('customer_financial_documents','customer_payment_receipts','customer_statement_entries') OR currency_code IS NOT NULL)
);

CREATE INDEX erp_sync_failures_scope_recent_idx
  ON public.erp_sync_failures(organization_id,scope_key,recorded_at DESC,id DESC);

ALTER TABLE public.erp_sync_failures ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.erp_sync_failures FORCE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.erp_sync_failures FROM PUBLIC,anon,authenticated,service_role;

COMMENT ON TABLE public.erp_sync_failures IS
  'Append-only redacted ERP read-attempt failure ledger. Stores scope and error metadata only, never payloads, credentials, cursors or customer data.';

CREATE OR REPLACE FUNCTION public.record_erp_sync_failure(
  p_organization_id uuid,
  p_scope_key text,
  p_provider text,
  p_company_external_id text,
  p_branch_external_id text,
  p_warehouse_external_id text,
  p_currency_code text,
  p_object_type text,
  p_error_code text,
  p_http_status integer,
  p_retryable boolean
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path=''
AS $function$
DECLARE
  v_id uuid;
  v_checkpoint public.erp_sync_checkpoints%ROWTYPE;
  v_has_checkpoint boolean:=false;
BEGIN
  IF coalesce(auth.role(),'')<>'service_role' THEN
    RAISE EXCEPTION USING ERRCODE='42501',MESSAGE='service-role ERP failure audit required';
  END IF;
  IF p_organization_id IS NULL
     OR p_scope_key IS NULL OR p_scope_key !~ '^[0-9a-f]{64}$'
     OR p_provider IS NULL OR p_provider NOT IN ('onyx_pro','al_mutakamel')
     OR p_company_external_id IS NULL OR length(btrim(p_company_external_id)) NOT BETWEEN 1 AND 256
     OR p_branch_external_id IS NULL OR length(btrim(p_branch_external_id)) NOT BETWEEN 1 AND 256
     OR (p_warehouse_external_id IS NOT NULL AND length(btrim(p_warehouse_external_id)) NOT BETWEEN 1 AND 256)
     OR (p_currency_code IS NOT NULL AND p_currency_code !~ '^[A-Z]{3}$')
     OR p_object_type IS NULL OR p_object_type NOT IN (
       'products','customers','warehouses','stock_balances','product_units','product_prices',
       'customer_financial_documents','customer_payment_receipts','customer_statement_entries'
     )
     OR (p_object_type IN ('customer_financial_documents','customer_payment_receipts','customer_statement_entries') AND p_currency_code IS NULL)
     OR p_error_code IS NULL OR p_error_code !~ '^[A-Z][A-Z0-9_]{0,63}$'
     OR p_http_status IS NULL OR p_http_status NOT BETWEEN 400 AND 599
     OR p_retryable IS NULL
  THEN
    RAISE EXCEPTION USING ERRCODE='22023',MESSAGE='valid ERP failure scope and safe error metadata are required';
  END IF;

  SELECT checkpoint.* INTO v_checkpoint
    FROM public.erp_sync_checkpoints checkpoint
   WHERE checkpoint.organization_id=p_organization_id
     AND checkpoint.scope_key=p_scope_key
   FOR SHARE;
  v_has_checkpoint:=FOUND;
  IF v_has_checkpoint AND (
       v_checkpoint.provider IS DISTINCT FROM p_provider
       OR v_checkpoint.company_external_id IS DISTINCT FROM btrim(p_company_external_id)
       OR v_checkpoint.branch_external_id IS DISTINCT FROM btrim(p_branch_external_id)
       OR v_checkpoint.warehouse_external_id IS DISTINCT FROM nullif(btrim(coalesce(p_warehouse_external_id,'')),'')
       OR v_checkpoint.currency_code IS DISTINCT FROM p_currency_code
       OR v_checkpoint.object_type IS DISTINCT FROM p_object_type
     )
  THEN
    RAISE EXCEPTION USING ERRCODE='23505',MESSAGE='ERP failure audit scope hash is bound to different checkpoint metadata';
  END IF;

  INSERT INTO public.erp_sync_failures(
    organization_id,scope_key,provider,company_external_id,branch_external_id,
    warehouse_external_id,currency_code,object_type,error_code,http_status,retryable
  ) VALUES (
    p_organization_id,p_scope_key,p_provider,btrim(p_company_external_id),btrim(p_branch_external_id),
    nullif(btrim(coalesce(p_warehouse_external_id,'')),''),p_currency_code,p_object_type,
    p_error_code,p_http_status,p_retryable
  ) RETURNING id INTO v_id;
  RETURN v_id;
END;
$function$;

CREATE OR REPLACE FUNCTION public.get_erp_sync_scope_status(
  p_organization_id uuid,
  p_scope_key text,
  p_provider text,
  p_company_external_id text,
  p_branch_external_id text,
  p_warehouse_external_id text,
  p_currency_code text,
  p_object_type text,
  p_limit integer,
  p_offset integer
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path=''
AS $function$
DECLARE
  v_checkpoint public.erp_sync_checkpoints%ROWTYPE;
  v_has_checkpoint boolean:=false;
  v_state text:='never_read';
  v_last_successful_read_at timestamptz;
  v_receipts jsonb;
  v_failure_records jsonb;
  v_failure_total bigint;
BEGIN
  IF coalesce(auth.role(),'')<>'service_role' THEN
    RAISE EXCEPTION USING ERRCODE='42501',MESSAGE='service-role ERP scope status required';
  END IF;
  IF p_organization_id IS NULL
     OR p_scope_key IS NULL OR p_scope_key !~ '^[0-9a-f]{64}$'
     OR p_provider IS NULL OR p_provider NOT IN ('onyx_pro','al_mutakamel')
     OR p_company_external_id IS NULL OR length(btrim(p_company_external_id)) NOT BETWEEN 1 AND 256
     OR p_branch_external_id IS NULL OR length(btrim(p_branch_external_id)) NOT BETWEEN 1 AND 256
     OR (p_warehouse_external_id IS NOT NULL AND length(btrim(p_warehouse_external_id)) NOT BETWEEN 1 AND 256)
     OR (p_currency_code IS NOT NULL AND p_currency_code !~ '^[A-Z]{3}$')
     OR p_object_type IS NULL OR p_object_type NOT IN (
       'products','customers','warehouses','stock_balances','product_units','product_prices',
       'customer_financial_documents','customer_payment_receipts','customer_statement_entries'
     )
     OR (p_object_type IN ('customer_financial_documents','customer_payment_receipts','customer_statement_entries') AND p_currency_code IS NULL)
     OR p_limit IS NULL OR p_limit NOT BETWEEN 1 AND 50
     OR p_offset IS NULL OR p_offset NOT BETWEEN 0 AND 5000
  THEN
    RAISE EXCEPTION USING ERRCODE='22023',MESSAGE='valid ERP status scope and pagination are required';
  END IF;

  SELECT checkpoint.* INTO v_checkpoint
    FROM public.erp_sync_checkpoints checkpoint
   WHERE checkpoint.organization_id=p_organization_id
     AND checkpoint.scope_key=p_scope_key;
  v_has_checkpoint:=FOUND;

  IF v_has_checkpoint THEN
    IF v_checkpoint.provider IS DISTINCT FROM p_provider
       OR v_checkpoint.company_external_id IS DISTINCT FROM btrim(p_company_external_id)
       OR v_checkpoint.branch_external_id IS DISTINCT FROM btrim(p_branch_external_id)
       OR v_checkpoint.warehouse_external_id IS DISTINCT FROM nullif(btrim(coalesce(p_warehouse_external_id,'')),'')
       OR v_checkpoint.currency_code IS DISTINCT FROM p_currency_code
       OR v_checkpoint.object_type IS DISTINCT FROM p_object_type
    THEN
      RAISE EXCEPTION USING ERRCODE='23505',MESSAGE='ERP status scope hash is bound to different metadata';
    END IF;
    v_state:=CASE
      WHEN v_checkpoint.cursor_ciphertext IS NOT NULL THEN 'in_progress'
      WHEN v_checkpoint.completed_watermark IS NOT NULL THEN 'complete'
      ELSE 'initialized'
    END;
    SELECT max(receipt.recorded_at) INTO v_last_successful_read_at
      FROM public.erp_sync_page_receipts receipt
     WHERE receipt.organization_id=p_organization_id
       AND receipt.scope_key=p_scope_key
       AND receipt.completed IS TRUE;
    v_receipts:=public.list_erp_sync_page_receipts(
      p_organization_id,p_scope_key,p_provider,btrim(p_company_external_id),btrim(p_branch_external_id),
      nullif(btrim(coalesce(p_warehouse_external_id,'')),''),p_currency_code,p_object_type,p_limit,p_offset
    );
  ELSE
    v_receipts:=jsonb_build_object(
      'records','[]'::jsonb,'total',0,'limit',p_limit,'offset',p_offset,
      'checkpoint_version',0,'has_cursor',false
    );
  END IF;

  SELECT count(*) INTO v_failure_total
    FROM public.erp_sync_failures failure
   WHERE failure.organization_id=p_organization_id
     AND failure.scope_key=p_scope_key
     AND failure.provider=p_provider
     AND failure.company_external_id=btrim(p_company_external_id)
     AND failure.branch_external_id=btrim(p_branch_external_id)
     AND failure.warehouse_external_id IS NOT DISTINCT FROM nullif(btrim(coalesce(p_warehouse_external_id,'')),'')
     AND failure.currency_code IS NOT DISTINCT FROM p_currency_code
     AND failure.object_type=p_object_type;

  SELECT coalesce(jsonb_agg(jsonb_build_object(
      'error_code',page.error_code,
      'http_status',page.http_status,
      'retryable',page.retryable,
      'recorded_at',page.recorded_at
    ) ORDER BY page.recorded_at DESC,page.id DESC),'[]'::jsonb)
    INTO v_failure_records
    FROM (
      SELECT failure.id,failure.error_code,failure.http_status,failure.retryable,failure.recorded_at
        FROM public.erp_sync_failures failure
       WHERE failure.organization_id=p_organization_id
         AND failure.scope_key=p_scope_key
         AND failure.provider=p_provider
         AND failure.company_external_id=btrim(p_company_external_id)
         AND failure.branch_external_id=btrim(p_branch_external_id)
         AND failure.warehouse_external_id IS NOT DISTINCT FROM nullif(btrim(coalesce(p_warehouse_external_id,'')),'')
         AND failure.currency_code IS NOT DISTINCT FROM p_currency_code
         AND failure.object_type=p_object_type
       ORDER BY failure.recorded_at DESC,failure.id DESC
       LIMIT p_limit OFFSET p_offset
    ) page;

  RETURN jsonb_build_object(
    'state',v_state,
    'checkpoint_version',CASE WHEN v_has_checkpoint THEN v_checkpoint.version ELSE 0 END,
    'has_cursor',CASE WHEN v_has_checkpoint THEN v_checkpoint.cursor_ciphertext IS NOT NULL ELSE false END,
    'pending_watermark',CASE WHEN v_has_checkpoint THEN v_checkpoint.pending_watermark ELSE NULL END,
    'completed_watermark',CASE WHEN v_has_checkpoint THEN v_checkpoint.completed_watermark ELSE NULL END,
    'last_successful_read_at',v_last_successful_read_at,
    'receipts',v_receipts,
    'failures',jsonb_build_object(
      'records',v_failure_records,'total',v_failure_total,'limit',p_limit,'offset',p_offset
    )
  );
END;
$function$;

REVOKE ALL ON FUNCTION public.record_erp_sync_failure(uuid,text,text,text,text,text,text,text,text,integer,boolean) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.get_erp_sync_scope_status(uuid,text,text,text,text,text,text,text,integer,integer) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.record_erp_sync_failure(uuid,text,text,text,text,text,text,text,text,integer,boolean) TO service_role;
GRANT EXECUTE ON FUNCTION public.get_erp_sync_scope_status(uuid,text,text,text,text,text,text,text,integer,integer) TO service_role;

COMMIT;
