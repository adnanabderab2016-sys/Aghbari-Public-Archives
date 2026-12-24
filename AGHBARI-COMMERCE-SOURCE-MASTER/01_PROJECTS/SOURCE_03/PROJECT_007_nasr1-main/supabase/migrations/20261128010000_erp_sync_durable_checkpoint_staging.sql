BEGIN;

-- ERP staging is intentionally separate from operational products, stock, invoices,
-- customer balances and journals. It stores only a reviewed canonical projection.
CREATE TABLE public.erp_sync_checkpoints (
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE RESTRICT,
  scope_key text NOT NULL CHECK (scope_key ~ '^[0-9a-f]{64}$'),
  provider text NOT NULL CHECK (provider IN ('onyx_pro','al_mutakamel')),
  company_external_id text NOT NULL CHECK (length(btrim(company_external_id)) BETWEEN 1 AND 256),
  branch_external_id text NOT NULL CHECK (length(btrim(branch_external_id)) BETWEEN 1 AND 256),
  warehouse_external_id text,
  currency_code text,
  object_type text NOT NULL CHECK (object_type IN ('products','customers','warehouses','stock_balances','product_units','product_prices','customer_financial_documents','customer_payment_receipts','customer_statement_entries')),
  version bigint NOT NULL DEFAULT 0 CHECK (version >= 0),
  cursor_ciphertext text,
  pending_watermark timestamptz,
  completed_watermark timestamptz,
  created_at timestamptz NOT NULL DEFAULT statement_timestamp(),
  updated_at timestamptz NOT NULL DEFAULT statement_timestamp(),
  PRIMARY KEY (organization_id,scope_key),
  CHECK (warehouse_external_id IS NULL OR length(btrim(warehouse_external_id)) BETWEEN 1 AND 256),
  CHECK (currency_code IS NULL OR currency_code ~ '^[A-Z]{3}$')
);

CREATE TABLE public.erp_sync_staged_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL,
  scope_key text NOT NULL,
  provider text NOT NULL CHECK (provider IN ('onyx_pro','al_mutakamel')),
  object_type text NOT NULL CHECK (object_type IN ('products','customers','warehouses','stock_balances','product_units','product_prices','customer_financial_documents','customer_payment_receipts','customer_statement_entries')),
  external_id text NOT NULL CHECK (length(btrim(external_id)) BETWEEN 1 AND 256),
  idempotency_key text NOT NULL CHECK (idempotency_key ~ '^[0-9a-f]{64}$'),
  source_updated_at timestamptz NOT NULL,
  fields jsonb NOT NULL CHECK (jsonb_typeof(fields)='object'),
  first_seen_at timestamptz NOT NULL DEFAULT statement_timestamp(),
  last_seen_at timestamptz NOT NULL DEFAULT statement_timestamp(),
  UNIQUE (organization_id,scope_key,external_id),
  FOREIGN KEY (organization_id,scope_key)
    REFERENCES public.erp_sync_checkpoints(organization_id,scope_key) ON DELETE RESTRICT
);

CREATE INDEX erp_sync_staged_records_scope_updated_idx
  ON public.erp_sync_staged_records(organization_id,scope_key,source_updated_at DESC);

-- Append-only receipt ledger: one receipt per exact provider page fingerprint.
CREATE TABLE public.erp_sync_page_receipts (
  organization_id uuid NOT NULL,
  scope_key text NOT NULL,
  page_fingerprint text NOT NULL CHECK (page_fingerprint ~ '^[0-9a-f]{64}$'),
  response_sha256 text NOT NULL CHECK (response_sha256 ~ '^[0-9a-f]{64}$'),
  next_cursor_present boolean NOT NULL,
  http_status integer NOT NULL CHECK (http_status BETWEEN 200 AND 299),
  external_request_id text,
  pending_watermark timestamptz,
  completed_watermark timestamptz,
  records_received integer NOT NULL CHECK (records_received BETWEEN 0 AND 1000),
  created_count integer NOT NULL CHECK (created_count >= 0),
  updated_count integer NOT NULL CHECK (updated_count >= 0),
  unchanged_count integer NOT NULL CHECK (unchanged_count >= 0),
  rejected_count integer NOT NULL CHECK (rejected_count >= 0),
  conflicted_count integer NOT NULL CHECK (conflicted_count >= 0),
  completed boolean NOT NULL,
  committed_version bigint NOT NULL CHECK (committed_version > 0),
  recorded_at timestamptz NOT NULL DEFAULT statement_timestamp(),
  PRIMARY KEY (organization_id,scope_key,page_fingerprint),
  FOREIGN KEY (organization_id,scope_key)
    REFERENCES public.erp_sync_checkpoints(organization_id,scope_key) ON DELETE RESTRICT,
  CHECK (external_request_id IS NULL OR (
    length(external_request_id) BETWEEN 1 AND 128
    AND external_request_id !~ '[[:cntrl:]]'
  ))
);

CREATE INDEX erp_sync_page_receipts_recent_idx
  ON public.erp_sync_page_receipts(organization_id,scope_key,recorded_at DESC,committed_version DESC);

CREATE TABLE public.erp_sync_page_record_outcomes (
  organization_id uuid NOT NULL,
  scope_key text NOT NULL,
  page_fingerprint text NOT NULL,
  external_id text NOT NULL CHECK (length(btrim(external_id)) BETWEEN 1 AND 256),
  source_updated_at timestamptz NOT NULL,
  fields jsonb NOT NULL CHECK (jsonb_typeof(fields)='object'),
  disposition text NOT NULL CHECK (disposition IN ('created','updated','unchanged','rejected','conflicted')),
  disposition_reason text CHECK (disposition_reason IN ('source_timestamp_older','same_timestamp_payload_mismatch')),
  recorded_at timestamptz NOT NULL DEFAULT statement_timestamp(),
  PRIMARY KEY (organization_id,scope_key,page_fingerprint,external_id),
  FOREIGN KEY (organization_id,scope_key,page_fingerprint)
    REFERENCES public.erp_sync_page_receipts(organization_id,scope_key,page_fingerprint) ON DELETE RESTRICT
);
CREATE INDEX erp_sync_page_record_outcomes_latest_idx
  ON public.erp_sync_page_record_outcomes(organization_id,scope_key,external_id,recorded_at DESC);

ALTER TABLE public.erp_sync_checkpoints ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.erp_sync_checkpoints FORCE ROW LEVEL SECURITY;
ALTER TABLE public.erp_sync_staged_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.erp_sync_staged_records FORCE ROW LEVEL SECURITY;
ALTER TABLE public.erp_sync_page_receipts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.erp_sync_page_receipts FORCE ROW LEVEL SECURITY;
ALTER TABLE public.erp_sync_page_record_outcomes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.erp_sync_page_record_outcomes FORCE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.erp_sync_checkpoints FROM PUBLIC,anon,authenticated;
REVOKE ALL ON TABLE public.erp_sync_staged_records FROM PUBLIC,anon,authenticated;
REVOKE ALL ON TABLE public.erp_sync_page_receipts FROM PUBLIC,anon,authenticated;
REVOKE ALL ON TABLE public.erp_sync_page_record_outcomes FROM PUBLIC,anon,authenticated;
REVOKE ALL ON TABLE public.erp_sync_checkpoints FROM service_role;
REVOKE ALL ON TABLE public.erp_sync_staged_records FROM service_role;
REVOKE ALL ON TABLE public.erp_sync_page_receipts FROM service_role;
REVOKE ALL ON TABLE public.erp_sync_page_record_outcomes FROM service_role;

COMMENT ON TABLE public.erp_sync_checkpoints IS
  'Server-only ERP cursor and watermark state. Cursor values are authenticated-encrypted by the server adapter before storage.';
COMMENT ON TABLE public.erp_sync_staged_records IS
  'Tenant-scoped, read-only ERP projection staging. Never posts or mutates operational stock, sales or financial ledgers.';
COMMENT ON TABLE public.erp_sync_page_receipts IS
  'Append-only page receipt/audit ledger for ERP sync replay, evidence and checkpoint commits.';
COMMENT ON TABLE public.erp_sync_page_record_outcomes IS
  'Append-only per-record ERP staging dispositions tied to a committed page receipt; contains no operational ledger posting.';

CREATE OR REPLACE FUNCTION public.load_erp_sync_checkpoint(
  p_organization_id uuid,
  p_scope_key text,
  p_provider text,
  p_company_external_id text,
  p_branch_external_id text,
  p_warehouse_external_id text,
  p_currency_code text,
  p_object_type text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path=''
AS $function$
DECLARE
  v_checkpoint public.erp_sync_checkpoints%ROWTYPE;
BEGIN
  IF p_organization_id IS NULL OR p_scope_key IS NULL OR p_scope_key !~ '^[0-9a-f]{64}$'
     OR p_provider IS NULL OR p_provider NOT IN ('onyx_pro','al_mutakamel')
     OR p_company_external_id IS NULL OR length(btrim(p_company_external_id)) NOT BETWEEN 1 AND 256
     OR p_branch_external_id IS NULL OR length(btrim(p_branch_external_id)) NOT BETWEEN 1 AND 256
     OR (p_warehouse_external_id IS NOT NULL AND length(btrim(p_warehouse_external_id)) NOT BETWEEN 1 AND 256)
     OR (p_currency_code IS NOT NULL AND p_currency_code !~ '^[A-Z]{3}$')
     OR (p_object_type IN ('customer_financial_documents','customer_payment_receipts','customer_statement_entries') AND p_currency_code IS NULL)
     OR p_object_type IS NULL OR p_object_type NOT IN ('products','customers','warehouses','stock_balances','product_units','product_prices','customer_financial_documents','customer_payment_receipts','customer_statement_entries')
  THEN
    RAISE EXCEPTION USING ERRCODE='22023',MESSAGE='valid ERP checkpoint scope is required';
  END IF;

  INSERT INTO public.erp_sync_checkpoints(
    organization_id,scope_key,provider,company_external_id,branch_external_id,
    warehouse_external_id,currency_code,object_type
  ) VALUES (
    p_organization_id,p_scope_key,p_provider,btrim(p_company_external_id),btrim(p_branch_external_id),
    nullif(btrim(coalesce(p_warehouse_external_id,'')),''),p_currency_code,p_object_type
  ) ON CONFLICT (organization_id,scope_key) DO NOTHING;

  SELECT c.* INTO v_checkpoint
    FROM public.erp_sync_checkpoints c
   WHERE c.organization_id=p_organization_id AND c.scope_key=p_scope_key
   FOR UPDATE;

  IF v_checkpoint.provider IS DISTINCT FROM p_provider
     OR v_checkpoint.company_external_id IS DISTINCT FROM btrim(p_company_external_id)
     OR v_checkpoint.branch_external_id IS DISTINCT FROM btrim(p_branch_external_id)
     OR v_checkpoint.warehouse_external_id IS DISTINCT FROM nullif(btrim(coalesce(p_warehouse_external_id,'')),'')
     OR v_checkpoint.currency_code IS DISTINCT FROM p_currency_code
     OR v_checkpoint.object_type IS DISTINCT FROM p_object_type
  THEN
    RAISE EXCEPTION USING ERRCODE='23505',MESSAGE='ERP checkpoint scope hash is already bound to different scope metadata';
  END IF;

  RETURN pg_catalog.jsonb_build_object(
    'version',v_checkpoint.version,
    'cursor_ciphertext',v_checkpoint.cursor_ciphertext,
    'pending_watermark',v_checkpoint.pending_watermark,
    'completed_watermark',v_checkpoint.completed_watermark
  );
END;
$function$;



CREATE OR REPLACE FUNCTION public.reset_erp_sync_expired_cursor(
  p_organization_id uuid,
  p_scope_key text,
  p_expected_version bigint
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path=''
AS $function$
DECLARE
  v_checkpoint public.erp_sync_checkpoints%ROWTYPE;
BEGIN
  IF p_organization_id IS NULL OR p_scope_key IS NULL OR p_scope_key !~ '^[0-9a-f]{64}$'
     OR p_expected_version IS NULL OR p_expected_version<0
  THEN
    RAISE EXCEPTION USING ERRCODE='22023',MESSAGE='valid ERP checkpoint reset identity is required';
  END IF;

  SELECT c.* INTO v_checkpoint
    FROM public.erp_sync_checkpoints c
   WHERE c.organization_id=p_organization_id AND c.scope_key=p_scope_key
   FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION USING ERRCODE='P0002',MESSAGE='ERP checkpoint was not found';
  END IF;
  IF v_checkpoint.version<>p_expected_version THEN
    RAISE EXCEPTION USING ERRCODE='40001',MESSAGE='ERP checkpoint version changed; reload before resetting';
  END IF;

  UPDATE public.erp_sync_checkpoints
     SET version=version+1,cursor_ciphertext=NULL,pending_watermark=NULL,
         updated_at=statement_timestamp()
   WHERE organization_id=p_organization_id AND scope_key=p_scope_key
   RETURNING * INTO v_checkpoint;

  RETURN pg_catalog.jsonb_build_object(
    'version',v_checkpoint.version,
    'cursor_ciphertext',v_checkpoint.cursor_ciphertext,
    'pending_watermark',v_checkpoint.pending_watermark,
    'completed_watermark',v_checkpoint.completed_watermark
  );
END;
$function$;

CREATE OR REPLACE FUNCTION public.list_erp_sync_staged_records(
 p_organization_id uuid,p_scope_key text,p_provider text,p_company_external_id text,
 p_branch_external_id text,p_warehouse_external_id text,p_currency_code text,p_object_type text,
 p_limit integer DEFAULT 20,p_offset integer DEFAULT 0
)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=''
AS $function$
DECLARE
 v_checkpoint public.erp_sync_checkpoints%ROWTYPE;
 v_total bigint;
 v_records jsonb;
BEGIN
 IF coalesce(auth.role(),'')<>'service_role' THEN
  RAISE EXCEPTION USING ERRCODE='42501',MESSAGE='service-role ERP staged preview required';
 END IF;
 IF p_organization_id IS NULL OR p_scope_key IS NULL OR p_scope_key !~ '^[0-9a-f]{64}$'
    OR p_provider IS NULL OR p_provider NOT IN ('onyx_pro','al_mutakamel')
    OR p_company_external_id IS NULL OR length(btrim(p_company_external_id)) NOT BETWEEN 1 AND 256
    OR p_branch_external_id IS NULL OR length(btrim(p_branch_external_id)) NOT BETWEEN 1 AND 256
    OR (p_warehouse_external_id IS NOT NULL AND length(btrim(p_warehouse_external_id)) NOT BETWEEN 1 AND 256)
    OR (p_currency_code IS NOT NULL AND p_currency_code !~ '^[A-Z]{3}$')
    OR p_object_type IS NULL OR p_object_type NOT IN (
      'products','customers','warehouses','stock_balances','product_units','product_prices',
      'customer_financial_documents','customer_payment_receipts','customer_statement_entries')
    OR p_limit IS NULL OR p_limit NOT BETWEEN 1 AND 50
    OR p_offset IS NULL OR p_offset NOT BETWEEN 0 AND 5000
 THEN
  RAISE EXCEPTION USING ERRCODE='22023',MESSAGE='valid bounded ERP staged preview scope is required';
 END IF;
 SELECT checkpoint.* INTO v_checkpoint FROM public.erp_sync_checkpoints checkpoint
  WHERE checkpoint.organization_id=p_organization_id AND checkpoint.scope_key=p_scope_key FOR SHARE;
 IF NOT FOUND THEN RAISE EXCEPTION USING ERRCODE='P0002',MESSAGE='ERP staged preview scope has no checkpoint'; END IF;
 IF v_checkpoint.provider IS DISTINCT FROM p_provider
    OR v_checkpoint.company_external_id IS DISTINCT FROM btrim(p_company_external_id)
    OR v_checkpoint.branch_external_id IS DISTINCT FROM btrim(p_branch_external_id)
    OR v_checkpoint.warehouse_external_id IS DISTINCT FROM nullif(btrim(coalesce(p_warehouse_external_id,'')),'')
    OR v_checkpoint.currency_code IS DISTINCT FROM p_currency_code
    OR v_checkpoint.object_type IS DISTINCT FROM p_object_type
 THEN RAISE EXCEPTION USING ERRCODE='23505',MESSAGE='ERP staged preview scope hash is already bound to different scope metadata'; END IF;
 WITH latest_outcomes AS MATERIALIZED (
   SELECT DISTINCT ON (outcome.external_id)
          outcome.external_id,outcome.source_updated_at,outcome.fields,outcome.disposition,outcome.disposition_reason
     FROM public.erp_sync_page_record_outcomes outcome
     JOIN public.erp_sync_page_receipts receipt
       ON receipt.organization_id=outcome.organization_id
      AND receipt.scope_key=outcome.scope_key
      AND receipt.page_fingerprint=outcome.page_fingerprint
    WHERE outcome.organization_id=p_organization_id AND outcome.scope_key=p_scope_key
    ORDER BY outcome.external_id,receipt.committed_version DESC,
             receipt.recorded_at DESC,outcome.recorded_at DESC,
             outcome.page_fingerprint DESC
 ),
 preview_rows AS MATERIALIZED (
   SELECT staged.external_id,
          coalesce(latest.source_updated_at,staged.source_updated_at) AS source_updated_at,
          coalesce(latest.fields,staged.fields) AS fields,
          latest.disposition,
          latest.disposition_reason
     FROM public.erp_sync_staged_records staged
     LEFT JOIN latest_outcomes latest ON latest.external_id=staged.external_id
    WHERE staged.organization_id=p_organization_id AND staged.scope_key=p_scope_key
   UNION ALL
   SELECT latest.external_id,latest.source_updated_at,latest.fields,latest.disposition,latest.disposition_reason
     FROM latest_outcomes latest
    WHERE latest.disposition IN ('rejected','conflicted')
      AND NOT EXISTS (
        SELECT 1 FROM public.erp_sync_staged_records staged
         WHERE staged.organization_id=p_organization_id
           AND staged.scope_key=p_scope_key
           AND staged.external_id=latest.external_id
      )
 )
 SELECT count(*) INTO v_total FROM preview_rows;

 WITH latest_outcomes AS MATERIALIZED (
   SELECT DISTINCT ON (outcome.external_id)
          outcome.external_id,outcome.source_updated_at,outcome.fields,outcome.disposition,outcome.disposition_reason
     FROM public.erp_sync_page_record_outcomes outcome
     JOIN public.erp_sync_page_receipts receipt
       ON receipt.organization_id=outcome.organization_id
      AND receipt.scope_key=outcome.scope_key
      AND receipt.page_fingerprint=outcome.page_fingerprint
    WHERE outcome.organization_id=p_organization_id AND outcome.scope_key=p_scope_key
    ORDER BY outcome.external_id,receipt.committed_version DESC,
             receipt.recorded_at DESC,outcome.recorded_at DESC,
             outcome.page_fingerprint DESC
 ),
 preview_rows AS MATERIALIZED (
   SELECT staged.external_id,
          coalesce(latest.source_updated_at,staged.source_updated_at) AS source_updated_at,
          coalesce(latest.fields,staged.fields) AS fields,
          latest.disposition,
          latest.disposition_reason
     FROM public.erp_sync_staged_records staged
     LEFT JOIN latest_outcomes latest ON latest.external_id=staged.external_id
    WHERE staged.organization_id=p_organization_id AND staged.scope_key=p_scope_key
   UNION ALL
   SELECT latest.external_id,latest.source_updated_at,latest.fields,latest.disposition,latest.disposition_reason
     FROM latest_outcomes latest
    WHERE latest.disposition IN ('rejected','conflicted')
      AND NOT EXISTS (
        SELECT 1 FROM public.erp_sync_staged_records staged
         WHERE staged.organization_id=p_organization_id
           AND staged.scope_key=p_scope_key
           AND staged.external_id=latest.external_id
      )
 )
 SELECT coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
     'external_id',page.external_id,
     'source_updated_at',page.source_updated_at,
     'fields',page.fields,
     'last_disposition',page.disposition,
     'last_disposition_reason',page.disposition_reason)
     ORDER BY page.source_updated_at DESC,page.external_id),'[]'::jsonb)
  INTO v_records
  FROM (
    SELECT preview_row.external_id,preview_row.source_updated_at,preview_row.fields,preview_row.disposition,preview_row.disposition_reason
      FROM preview_rows preview_row
     ORDER BY preview_row.source_updated_at DESC,preview_row.external_id
     LIMIT p_limit OFFSET p_offset
  ) page;
 RETURN pg_catalog.jsonb_build_object('records',v_records,'total',v_total,'limit',p_limit,'offset',p_offset,
   'checkpoint_version',v_checkpoint.version,'has_cursor',v_checkpoint.cursor_ciphertext IS NOT NULL,
   'pending_watermark',v_checkpoint.pending_watermark,
   'completed_watermark',v_checkpoint.completed_watermark);
END;
$function$;

CREATE OR REPLACE FUNCTION public.list_erp_sync_page_receipts(
 p_organization_id uuid,p_scope_key text,p_provider text,p_company_external_id text,
 p_branch_external_id text,p_warehouse_external_id text,p_currency_code text,p_object_type text,
 p_limit integer DEFAULT 10,p_offset integer DEFAULT 0
)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=''
AS $function$
DECLARE
 v_checkpoint public.erp_sync_checkpoints%ROWTYPE;
 v_total bigint;
 v_records jsonb;
BEGIN
 IF coalesce(auth.role(),'')<>'service_role' THEN
  RAISE EXCEPTION USING ERRCODE='42501',MESSAGE='service-role ERP page receipt history required';
 END IF;
 IF p_organization_id IS NULL OR p_scope_key IS NULL OR p_scope_key !~ '^[0-9a-f]{64}$'
    OR p_provider IS NULL OR p_provider NOT IN ('onyx_pro','al_mutakamel')
    OR p_company_external_id IS NULL OR length(btrim(p_company_external_id)) NOT BETWEEN 1 AND 256
    OR p_branch_external_id IS NULL OR length(btrim(p_branch_external_id)) NOT BETWEEN 1 AND 256
    OR (p_warehouse_external_id IS NOT NULL AND length(btrim(p_warehouse_external_id)) NOT BETWEEN 1 AND 256)
    OR (p_currency_code IS NOT NULL AND p_currency_code !~ '^[A-Z]{3}$')
    OR p_object_type IS NULL OR p_object_type NOT IN (
      'products','customers','warehouses','stock_balances','product_units','product_prices',
      'customer_financial_documents','customer_payment_receipts','customer_statement_entries')
    OR p_limit IS NULL OR p_limit NOT BETWEEN 1 AND 50
    OR p_offset IS NULL OR p_offset NOT BETWEEN 0 AND 5000
 THEN
  RAISE EXCEPTION USING ERRCODE='22023',MESSAGE='valid bounded ERP page receipt scope is required';
 END IF;
 SELECT checkpoint.* INTO v_checkpoint
   FROM public.erp_sync_checkpoints checkpoint
  WHERE checkpoint.organization_id=p_organization_id AND checkpoint.scope_key=p_scope_key
  FOR SHARE;
 IF NOT FOUND THEN
  RAISE EXCEPTION USING ERRCODE='P0002',MESSAGE='ERP page receipt scope has no checkpoint';
 END IF;
 IF v_checkpoint.provider IS DISTINCT FROM p_provider
    OR v_checkpoint.company_external_id IS DISTINCT FROM btrim(p_company_external_id)
    OR v_checkpoint.branch_external_id IS DISTINCT FROM btrim(p_branch_external_id)
    OR v_checkpoint.warehouse_external_id IS DISTINCT FROM nullif(btrim(coalesce(p_warehouse_external_id,'')),'')
    OR v_checkpoint.currency_code IS DISTINCT FROM p_currency_code
    OR v_checkpoint.object_type IS DISTINCT FROM p_object_type
 THEN
  RAISE EXCEPTION USING ERRCODE='23505',MESSAGE='ERP page receipt scope hash is bound to different scope metadata';
 END IF;
 SELECT count(*) INTO v_total
   FROM public.erp_sync_page_receipts receipt
  WHERE receipt.organization_id=p_organization_id AND receipt.scope_key=p_scope_key;
 SELECT coalesce(pg_catalog.jsonb_agg(
   pg_catalog.jsonb_build_object(
     'page_number',page.page_number,
     'http_status',page.http_status,
     'has_next_cursor',page.next_cursor_present,
     'records_received',page.records_received,
     'counts',pg_catalog.jsonb_build_object(
       'created',page.created_count,'updated',page.updated_count,'unchanged',page.unchanged_count,
       'rejected',page.rejected_count,'conflicted',page.conflicted_count
     ),
     'completed',page.completed,
     'committed_version',page.committed_version,
     'recorded_at',page.recorded_at,
     'pending_watermark',page.pending_watermark,
     'completed_watermark',page.completed_watermark
   ) ORDER BY page.recorded_at DESC,page.committed_version DESC
 ),'[]'::jsonb)
 INTO v_records
 FROM (
   SELECT receipt.*,
          pg_catalog.row_number() OVER (ORDER BY receipt.recorded_at DESC,receipt.committed_version DESC)::bigint AS page_number
     FROM public.erp_sync_page_receipts receipt
    WHERE receipt.organization_id=p_organization_id AND receipt.scope_key=p_scope_key
    ORDER BY receipt.recorded_at DESC,receipt.committed_version DESC
    LIMIT p_limit OFFSET p_offset
 ) page;
 RETURN pg_catalog.jsonb_build_object(
   'records',v_records,'total',v_total,'limit',p_limit,'offset',p_offset,
   'checkpoint_version',v_checkpoint.version,'has_cursor',v_checkpoint.cursor_ciphertext IS NOT NULL
 );
END;
$function$;

REVOKE ALL ON FUNCTION public.load_erp_sync_checkpoint(uuid,text,text,text,text,text,text,text) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.reset_erp_sync_expired_cursor(uuid,text,bigint) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.list_erp_sync_staged_records(uuid,text,text,text,text,text,text,text,integer,integer) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.list_erp_sync_page_receipts(uuid,text,text,text,text,text,text,text,integer,integer) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.load_erp_sync_checkpoint(uuid,text,text,text,text,text,text,text) TO service_role;
GRANT EXECUTE ON FUNCTION public.reset_erp_sync_expired_cursor(uuid,text,bigint) TO service_role;
GRANT EXECUTE ON FUNCTION public.list_erp_sync_staged_records(uuid,text,text,text,text,text,text,text,integer,integer) TO service_role;
GRANT EXECUTE ON FUNCTION public.list_erp_sync_page_receipts(uuid,text,text,text,text,text,text,text,integer,integer) TO service_role;
COMMENT ON FUNCTION public.list_erp_sync_page_receipts(uuid,text,text,text,text,text,text,text,integer,integer) IS
  'Service-role-only bounded ERP page receipt history. Exposes disposition counts and watermarks without cursors, response hashes or provider request IDs.';

-- P2 can be merged before P4. Attach the tenant/customer scope refresh trigger
-- when the P2 resolver is already present; P2 performs the reverse-order attach.
DO $do$
BEGIN
  IF pg_catalog.to_regprocedure('public.capture_customer_financial_source_statement_scope_from_checkpoint()') IS NOT NULL
     AND NOT EXISTS (
       SELECT 1
         FROM pg_catalog.pg_trigger
        WHERE tgname='customer_financial_source_statement_scope_from_checkpoint'
          AND tgrelid='public.erp_sync_checkpoints'::regclass
          AND NOT tgisinternal
     ) THEN
    EXECUTE
      'CREATE TRIGGER customer_financial_source_statement_scope_from_checkpoint ' ||
      'AFTER UPDATE OF completed_watermark,cursor_ciphertext,pending_watermark ' ||
      'ON public.erp_sync_checkpoints FOR EACH ROW ' ||
      'EXECUTE FUNCTION public.capture_customer_financial_source_statement_scope_from_checkpoint()';
  END IF;
END;
$do$;

COMMIT;
