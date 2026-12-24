\set ON_ERROR_STOP on

DO $roles$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='anon') THEN EXECUTE 'CREATE ROLE anon NOLOGIN'; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='authenticated') THEN EXECUTE 'CREATE ROLE authenticated NOLOGIN'; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN EXECUTE 'CREATE ROLE service_role NOLOGIN'; END IF;
END;
$roles$;

CREATE SCHEMA IF NOT EXISTS auth;
CREATE OR REPLACE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE
AS $f$ SELECT '33333333-3333-4333-8333-333333333333'::uuid $f$;
CREATE OR REPLACE FUNCTION public.current_profile_id() RETURNS uuid LANGUAGE sql STABLE
AS $f$ SELECT '22222222-2222-4222-8222-222222222222'::uuid $f$;
CREATE OR REPLACE FUNCTION public.current_organization_id() RETURNS uuid LANGUAGE sql STABLE
AS $f$ SELECT '11111111-1111-4111-8111-111111111111'::uuid $f$;

CREATE TABLE public.organizations(id uuid PRIMARY KEY,is_active boolean NOT NULL);
CREATE TABLE public.profiles(id uuid PRIMARY KEY,auth_user_id uuid NOT NULL,organization_id uuid NOT NULL REFERENCES public.organizations(id),is_active boolean NOT NULL);
CREATE TABLE public.user_roles(profile_id uuid NOT NULL REFERENCES public.profiles(id),role text NOT NULL);
CREATE TABLE public.import_jobs(id uuid PRIMARY KEY,organization_id uuid NOT NULL REFERENCES public.organizations(id),status text NOT NULL,job_type text NOT NULL);
CREATE TABLE public.onyx_snapshots(id uuid PRIMARY KEY,organization_id uuid NOT NULL REFERENCES public.organizations(id),status text NOT NULL,data_quality_score integer NOT NULL,source_import_job_id uuid NOT NULL REFERENCES public.import_jobs(id),row_count integer NOT NULL);
CREATE TABLE public.onyx_snapshot_rows(id uuid PRIMARY KEY,snapshot_id uuid NOT NULL REFERENCES public.onyx_snapshots(id),organization_id uuid NOT NULL REFERENCES public.organizations(id),row_number integer NOT NULL,canonical_key text,row_hash text NOT NULL,status text NOT NULL,data jsonb NOT NULL,errors jsonb,created_at timestamptz NOT NULL DEFAULT pg_catalog.clock_timestamp());
CREATE TABLE public.categories(id uuid PRIMARY KEY,organization_id uuid NOT NULL REFERENCES public.organizations(id),name text NOT NULL,is_active boolean NOT NULL);
CREATE TABLE public.products(id uuid PRIMARY KEY,organization_id uuid NOT NULL REFERENCES public.organizations(id),name text NOT NULL,item_code text NOT NULL,barcode text,unit text NOT NULL,description text,category_id uuid,status text NOT NULL,base_price numeric(14,2) NOT NULL,price_wholesale_of_wholesale numeric(14,2) NOT NULL,price_wholesale numeric(14,2) NOT NULL,price_retail numeric(14,2) NOT NULL);
CREATE TABLE public.customers(id uuid PRIMARY KEY DEFAULT pg_catalog.gen_random_uuid(),organization_id uuid NOT NULL REFERENCES public.organizations(id),customer_code text NOT NULL,business_name text NOT NULL,contact_name text,phone text,email text,address text,tier text NOT NULL,status text NOT NULL,credit_limit numeric(14,2) NOT NULL DEFAULT 0);
CREATE TABLE public.suppliers(
  id uuid PRIMARY KEY DEFAULT pg_catalog.gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id),
  supplier_code text NOT NULL,
  name text NOT NULL,
  contact_name text,
  phone text,
  email text,
  address text,
  status text NOT NULL DEFAULT 'active',
  created_at timestamptz NOT NULL DEFAULT pg_catalog.now(),
  updated_at timestamptz NOT NULL DEFAULT pg_catalog.now(),
  UNIQUE (organization_id, supplier_code)
);
CREATE TABLE public.import_profiles(
  id uuid PRIMARY KEY DEFAULT pg_catalog.gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id),
  profile_name text NOT NULL,
  report_type text NOT NULL,
  source text NOT NULL DEFAULT 'manual',
  version integer NOT NULL DEFAULT 1,
  required_columns jsonb NOT NULL DEFAULT '[]'::jsonb,
  optional_columns jsonb NOT NULL DEFAULT '[]'::jsonb,
  ignored_columns jsonb NOT NULL DEFAULT '[]'::jsonb,
  synonyms jsonb NOT NULL DEFAULT '{}'::jsonb,
  transformation_rules jsonb NOT NULL DEFAULT '[]'::jsonb,
  validation_rules jsonb NOT NULL DEFAULT '[]'::jsonb,
  matching_key text NOT NULL DEFAULT 'item_code',
  merge_strategy text NOT NULL DEFAULT 'manual_review',
  date_rules jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_full_dataset boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'draft',
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  published_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT pg_catalog.now(),
  updated_at timestamptz NOT NULL DEFAULT pg_catalog.now(),
  UNIQUE (organization_id, profile_name, version)
);
CREATE TABLE public.audit_logs(id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,organization_id uuid NOT NULL,actor_id uuid,action text NOT NULL,entity_type text NOT NULL,entity_id uuid NOT NULL,old_value jsonb NOT NULL,new_value jsonb NOT NULL);

CREATE OR REPLACE FUNCTION public.save_admin_catalog_product(p_product_id uuid,p_payload jsonb)
RETURNS jsonb LANGUAGE plpgsql
AS $f$
DECLARE
  v_id uuid := coalesce(p_product_id,pg_catalog.gen_random_uuid());
  v_before jsonb;
BEGIN
  IF p_product_id IS NULL THEN
    INSERT INTO public.products(
      id,organization_id,name,item_code,barcode,unit,description,category_id,status,
      base_price,price_wholesale_of_wholesale,price_wholesale,price_retail
    ) VALUES (
      v_id,public.current_organization_id(),p_payload->>'name',p_payload->>'item_code',
      p_payload->>'barcode',p_payload->>'unit',p_payload->>'description',
      nullif(p_payload->>'category_id','')::uuid,p_payload->>'status',
      (p_payload->>'base_price')::numeric,(p_payload->>'price_wholesale_of_wholesale')::numeric,
      (p_payload->>'price_wholesale')::numeric,(p_payload->>'price_retail')::numeric
    );
    INSERT INTO public.audit_logs(organization_id,actor_id,action,entity_type,entity_id,old_value,new_value)
    VALUES(public.current_organization_id(),public.current_profile_id(),'catalog.product_created','product',v_id,'{}'::jsonb,p_payload);
    RETURN pg_catalog.jsonb_build_object('id',v_id,'status',p_payload->>'status','created',true);
  END IF;

  SELECT pg_catalog.jsonb_build_object(
    'base_price',p.base_price,
    'price_wholesale_of_wholesale',p.price_wholesale_of_wholesale,
    'price_wholesale',p.price_wholesale,
    'price_retail',p.price_retail,
    'name',p.name,
    'item_code',p.item_code,
    'unit',p.unit
  ) INTO v_before
  FROM public.products p
  WHERE p.id=p_product_id AND p.organization_id=public.current_organization_id()
  FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION USING ERRCODE='P0002',MESSAGE='product not found in organization';
  END IF;

  IF (v_before->>'base_price')::numeric IS DISTINCT FROM (p_payload->>'expected_base_price')::numeric
     OR (v_before->>'price_wholesale_of_wholesale')::numeric IS DISTINCT FROM (p_payload->>'expected_price_wholesale_of_wholesale')::numeric
     OR (v_before->>'price_wholesale')::numeric IS DISTINCT FROM (p_payload->>'expected_price_wholesale')::numeric
     OR (v_before->>'price_retail')::numeric IS DISTINCT FROM (p_payload->>'expected_price_retail')::numeric THEN
    RAISE EXCEPTION USING ERRCODE='40001',MESSAGE='product prices changed after the form opened';
  END IF;

  UPDATE public.products p
     SET name=p_payload->>'name',
         item_code=p_payload->>'item_code',
         barcode=p_payload->>'barcode',
         unit=p_payload->>'unit',
         description=p_payload->>'description',
         category_id=nullif(p_payload->>'category_id','')::uuid,
         status=p_payload->>'status',
         base_price=(p_payload->>'base_price')::numeric,
         price_wholesale_of_wholesale=(p_payload->>'price_wholesale_of_wholesale')::numeric,
         price_wholesale=(p_payload->>'price_wholesale')::numeric,
         price_retail=(p_payload->>'price_retail')::numeric
   WHERE p.id=p_product_id AND p.organization_id=public.current_organization_id();

  INSERT INTO public.audit_logs(organization_id,actor_id,action,entity_type,entity_id,old_value,new_value)
  VALUES(public.current_organization_id(),public.current_profile_id(),'catalog.product_updated','product',p_product_id,v_before,p_payload);
  RETURN pg_catalog.jsonb_build_object('id',p_product_id,'status',p_payload->>'status','created',false);
END;
$f$;

CREATE OR REPLACE FUNCTION public.get_admin_product_price_grid()
RETURNS TABLE(
  id uuid,name text,item_code text,unit text,is_active boolean,base_price numeric,
  price_wholesale_of_wholesale numeric,price_wholesale numeric,price_retail numeric
)
LANGUAGE sql STABLE
AS $f$
  SELECT p.id,p.name,p.item_code,p.unit,(p.status='active'),
         p.base_price,p.price_wholesale_of_wholesale,p.price_wholesale,p.price_retail
    FROM public.products p
   WHERE p.organization_id=public.current_organization_id()
   ORDER BY p.id
$f$;

\ir ../migrations/20261111230620_enforce_admin_import_snapshot_kind.sql
\ir ../migrations/20261204210000_admin_import_snapshot_application_row_replay_guards.sql
\ir ../migrations/20261205093000_admin_import_product_snapshot_upsert.sql
\ir ../migrations/20261205100000_admin_import_supplier_snapshot_application.sql

INSERT INTO public.organizations VALUES
('11111111-1111-4111-8111-111111111111',true),
('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',true);
INSERT INTO public.categories(id,organization_id,name,is_active) VALUES
('abababab-abab-4bab-8bab-abababababab','11111111-1111-4111-8111-111111111111','مواد غذائية',true);
INSERT INTO public.products(
  id,organization_id,name,item_code,barcode,unit,description,category_id,status,
  base_price,price_wholesale_of_wholesale,price_wholesale,price_retail
) VALUES (
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1',
  '11111111-1111-4111-8111-111111111111',
  'أرز بسمتي قديم','000125','629000000125','كيس','الوصف القديم',
  'abababab-abab-4bab-8bab-abababababab','active',10.00,8.00,8.50,11.00
);
INSERT INTO public.profiles VALUES('22222222-2222-4222-8222-222222222222','33333333-3333-4333-8333-333333333333','11111111-1111-4111-8111-111111111111',true);
INSERT INTO public.user_roles VALUES('22222222-2222-4222-8222-222222222222','admin');

INSERT INTO public.import_jobs VALUES
('44444444-4444-4444-8444-444444444444','11111111-1111-4111-8111-111111111111','completed','unified_import_products'),
('55555555-5555-4555-8555-555555555555','11111111-1111-4111-8111-111111111111','completed','unified_import_customers'),
('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee','aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','completed','unified_import_products');
INSERT INTO public.import_jobs VALUES
('12121212-1212-4121-8121-121212121212','11111111-1111-4111-8111-111111111111','completed','unified_import_suppliers');

INSERT INTO public.onyx_snapshots VALUES
('66666666-6666-4666-8666-666666666666','11111111-1111-4111-8111-111111111111','ready',95,'44444444-4444-4444-8444-444444444444',2),
('77777777-7777-4777-8777-777777777777','11111111-1111-4111-8111-111111111111','ready',95,'44444444-4444-4444-8444-444444444444',1),
('88888888-8888-4888-8888-888888888888','11111111-1111-4111-8111-111111111111','ready',95,'55555555-5555-4555-8555-555555555555',1),
('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','11111111-1111-4111-8111-111111111111','ready',95,'44444444-4444-4444-8444-444444444444',2),
('cccccccc-cccc-4ccc-8ccc-cccccccccccc','aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','ready',95,'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',1),
('dddddddd-dddd-4ddd-8ddd-dddddddddddd','11111111-1111-4111-8111-111111111111','ready',95,'44444444-4444-4444-8444-444444444444',1);
INSERT INTO public.suppliers(id,organization_id,supplier_code,name,contact_name,phone,email,address,status)
VALUES
('17171717-1717-4171-8171-171717171717','11111111-1111-4111-8111-111111111111','SUP-001','المورد القديم','مسؤول سابق','703463998','archive-bb25da7bd33e@example.invalid','صنعاء','active'),
('18181818-1818-4181-8181-181818181818','aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','SUP-001','مورد مؤسسة أخرى','مسؤول آخر','706477685','archive-b0431fe80744@example.invalid','عدن','active');
INSERT INTO public.onyx_snapshots(id,organization_id,status,data_quality_score,source_import_job_id,row_count)
VALUES ('13131313-1313-4131-8131-131313131313','11111111-1111-4111-8111-111111111111',
        'ready',98,'12121212-1212-4121-8121-121212121212',4);
INSERT INTO public.onyx_snapshot_rows(id,snapshot_id,organization_id,row_number,canonical_key,row_hash,status,data)
VALUES
('14141414-1414-4141-8141-141414141414','13131313-1313-4131-8131-131313131313','11111111-1111-4111-8111-111111111111',1,'SUP-001','supplier-update-row','valid',
 '{"supplier_code":"SUP-001","supplier_name":"المورد بعد التحديث","phone":"704131212"}'::jsonb),
('15151515-1515-4151-8151-151515151515','13131313-1313-4131-8131-131313131313','11111111-1111-4111-8111-111111111111',2,'SUP-002','supplier-create-row','valid',
 '{"supplier_code":"SUP-002","supplier_name":"مورد جديد","contact_name":"مسؤول جديد","phone":"701869456"}'::jsonb),
('16161616-1616-4161-8161-161616161616','13131313-1313-4131-8131-131313131313','11111111-1111-4111-8111-111111111111',3,NULL,'supplier-invalid-row','valid',
 '{"supplier_name":"مورد بلا كود"}'::jsonb),
('19191919-1919-4191-8191-191919191919','13131313-1313-4131-8131-131313131313','11111111-1111-4111-8111-111111111111',4,'SUP-002','supplier-duplicate-row','valid',
 '{"supplier_code":"SUP-002","supplier_name":"مكرر في الملف"}'::jsonb);
INSERT INTO public.onyx_snapshot_rows(id,snapshot_id,organization_id,row_number,canonical_key,row_hash,status,data)
VALUES
('99999999-9999-4999-8999-999999999991','66666666-6666-4666-8666-666666666666','11111111-1111-4111-8111-111111111111',1,'000125','hash-complete','valid',
 '{"item_code":"000125","product_name":"أرز بسمتي محدث","unit":"كيس محدث","base_price":"5.00"}'::jsonb),
('99999999-9999-4999-8999-999999999994','66666666-6666-4666-8666-666666666666','11111111-1111-4111-8111-111111111111',2,'ITEM-UNPRICED-MIXED','hash-unpriced-mixed','valid',
 '{"item_code":"ITEM-UNPRICED-MIXED","product_name":"صنف ناقص في دفعة مختلطة","unit":"كرتون","base_price":"5.00","price_wholesale_of_wholesale":"4.50","price_wholesale":"4.20"}'::jsonb),
('99999999-9999-4999-8999-999999999992','77777777-7777-4777-8777-777777777777','11111111-1111-4111-8111-111111111111',1,'ITEM-UNPRICED','hash-unpriced','valid',
 '{"item_code":"ITEM-UNPRICED","product_name":"صنف ناقص التسعير","unit":"كرتون","base_price":"5.00","price_wholesale_of_wholesale":"4.50","price_wholesale":"4.20"}'::jsonb),
('99999999-9999-4999-8999-999999999993','88888888-8888-4888-8888-888888888888','11111111-1111-4111-8111-111111111111',1,'C-001','hash-customer','valid',
 '{"customer_code":"C-001","business_name":"مؤسسة اختبار","source_customer_tier":"vip","credit_limit":"90000"}'::jsonb),
('99999999-9999-4999-8999-999999999995','bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','11111111-1111-4111-8111-111111111111',1,'ITEM-DUPLICATE-RETRY','hash-unpriced-first','valid',
 '{"item_code":"ITEM-DUPLICATE-RETRY","product_name":"First row missing tier price","unit":"piece","base_price":"7.00","price_wholesale_of_wholesale":"6.00","price_wholesale":"5.00"}'::jsonb),
('99999999-9999-4999-8999-999999999996','bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','11111111-1111-4111-8111-111111111111',2,'ITEM-DUPLICATE-RETRY','hash-valid-second','valid',
 '{"item_code":"ITEM-DUPLICATE-RETRY","product_name":"Later complete row","unit":"piece","base_price":"7.00","price_wholesale_of_wholesale":"6.00","price_wholesale":"5.00","price_retail":"9.00"}'::jsonb),
('99999999-9999-4999-8999-999999999997','cccccccc-cccc-4ccc-8ccc-cccccccccccc','aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',1,'FOREIGN-SNAPSHOT-PRODUCT','hash-foreign','valid',
 '{"item_code":"FOREIGN-SNAPSHOT-PRODUCT","product_name":"Foreign tenant product","unit":"piece","base_price":"7.00","price_wholesale_of_wholesale":"6.00","price_wholesale":"5.00","price_retail":"9.00"}'::jsonb),
('99999999-9999-4999-8999-999999999998','dddddddd-dddd-4ddd-8ddd-dddddddddddd','11111111-1111-4111-8111-111111111111',1,'ITEM-IDEMPOTENCY-KEY-COLLISION','hash-key-collision','valid',
 '{"item_code":"ITEM-IDEMPOTENCY-KEY-COLLISION","product_name":"Key collision product","unit":"piece","base_price":"8.00","price_wholesale_of_wholesale":"7.00","price_wholesale":"6.00","price_retail":"10.00"}'::jsonb);

DO $acceptance$
DECLARE v_result jsonb; v_replay jsonb; v_message text; v_state text; v_products integer; v_customers integer; v_mixed_rows integer;
BEGIN
  BEGIN
    PERFORM public.apply_admin_import_snapshot('66666666-6666-4666-8666-666666666666','customers','wrong-kind-product-snapshot-01');
    RAISE EXCEPTION 'expected product/customer mismatch to be rejected';
  EXCEPTION WHEN OTHERS THEN
    GET STACKED DIAGNOSTICS v_message=MESSAGE_TEXT, v_state=RETURNED_SQLSTATE;
    IF v_state<>'22023' OR v_message NOT LIKE '%does not match the snapshot source job type%' THEN RAISE EXCEPTION 'unexpected product mismatch (%): %',v_state,v_message; END IF;
  END;

  v_result:=public.apply_admin_import_snapshot('66666666-6666-4666-8666-666666666666','products','product-snapshot-replay-key-001');
  IF v_result->>'created'<>'0' OR v_result->>'updated'<>'1'
     OR v_result->>'rejected'<>'1' OR v_result->>'products_needing_price_review'<>'2'
     OR v_result->>'status'<>'applied' THEN
    RAISE EXCEPTION 'partial existing-product snapshot update did not preserve unknown price tiers: %',v_result;
  END IF;
  SELECT count(*) INTO v_products FROM public.products;
  IF v_products<>1 OR NOT EXISTS(
    SELECT 1 FROM public.products
     WHERE item_code='000125'
       AND name='أرز بسمتي محدث' AND unit='كيس محدث'
       AND base_price=5
       AND price_wholesale_of_wholesale=8
       AND price_wholesale=8.5
       AND price_retail=11
       AND status='active'
       AND barcode='629000000125'
       AND description='الوصف القديم'
       AND category_id='abababab-abab-4bab-8bab-abababababab'
  ) THEN
    RAISE EXCEPTION 'existing product upsert overwrote missing price tiers or optional metadata';
  END IF;
  IF NOT EXISTS(
    SELECT 1 FROM public.audit_logs
     WHERE organization_id='11111111-1111-4111-8111-111111111111'
       AND action='catalog.product_updated'
       AND entity_type='product'
       AND entity_id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1'
  ) THEN
    RAISE EXCEPTION 'existing product upsert must go through the audited canonical catalog writer';
  END IF;
  -- Legacy applications persisted UUID keys and did not return the newer update counter.
  -- A retry from the current API must resolve to the same saved application safely.
  UPDATE public.admin_import_application_runs
     SET idempotency_key='123e4567-e89b-12d3-a456-426614174000',
         result=result-'updated'
   WHERE snapshot_id='66666666-6666-4666-8666-666666666666'
     AND import_kind='products'
     AND organization_id='11111111-1111-4111-8111-111111111111';
  v_replay:=public.apply_admin_import_snapshot(
    '66666666-6666-4666-8666-666666666666','products',
    'import_snapshot_66666666-6666-4666-8666-666666666666_products'
  );
  IF v_replay->>'idempotent_replay'<>'true' OR v_replay->>'updated'<>'0' THEN
    RAISE EXCEPTION 'legacy UUID snapshot replay was not compatible with deterministic retries: %',v_replay;
  END IF;

  -- A deterministic key embeds its snapshot and cannot be rebound to another snapshot.
  BEGIN
    PERFORM public.apply_admin_import_snapshot(
      'dddddddd-dddd-4ddd-8ddd-dddddddddddd','products',
      'import_snapshot_66666666-6666-4666-8666-666666666666_products'
    );
    RAISE EXCEPTION 'deterministic snapshot key unexpectedly rebound to another snapshot';
  EXCEPTION WHEN OTHERS THEN
    GET STACKED DIAGNOSTICS v_message=MESSAGE_TEXT, v_state=RETURNED_SQLSTATE;
    IF v_state<>'22023' OR v_message NOT LIKE '%valid idempotency key%' THEN
      RAISE EXCEPTION 'deterministic snapshot key binding was not enforced (%): %',v_state,v_message;
    END IF;
  END;

  -- A previously applied product snapshot must still reject a customer apply attempt.
  BEGIN
    PERFORM public.apply_admin_import_snapshot('66666666-6666-4666-8666-666666666666','customers','wrong-kind-after-product-apply-01');
    RAISE EXCEPTION 'expected previously applied product snapshot to reject customer apply';
  EXCEPTION WHEN OTHERS THEN
    GET STACKED DIAGNOSTICS v_message=MESSAGE_TEXT, v_state=RETURNED_SQLSTATE;
    IF v_state<>'22023' OR v_message NOT LIKE '%does not match the snapshot source job type%' THEN
      RAISE EXCEPTION 'source kind guard did not run before any alternate apply path (%): %',v_state,v_message;
    END IF;
  END;

  BEGIN
    PERFORM public.apply_admin_import_snapshot('77777777-7777-4777-8777-777777777777','customers','wrong-kind-unpriced-product-01');
    RAISE EXCEPTION 'expected product/customer mismatch to be rejected';
  EXCEPTION WHEN OTHERS THEN
    GET STACKED DIAGNOSTICS v_message=MESSAGE_TEXT, v_state=RETURNED_SQLSTATE;
    IF v_state<>'22023' OR v_message NOT LIKE '%does not match the snapshot source job type%' THEN RAISE EXCEPTION 'unexpected unpriced product mismatch (%): %',v_state,v_message; END IF;
  END;

  BEGIN
    PERFORM public.apply_admin_import_snapshot('77777777-7777-4777-8777-777777777777','products','unpriced-product-review-key-001');
    RAISE EXCEPTION 'unpriced product unexpectedly applied';
  EXCEPTION WHEN OTHERS THEN
    GET STACKED DIAGNOSTICS v_message=MESSAGE_TEXT, v_state=RETURNED_SQLSTATE;
    IF v_state<>'22023' OR v_message NOT LIKE '%no valid rows matched%' THEN RAISE EXCEPTION 'unexpected unpriced product rejection (%): %',v_state,v_message; END IF;
  END;
  SELECT count(*) INTO v_products FROM public.products;
  IF v_products<>1 OR EXISTS(SELECT 1 FROM public.products WHERE item_code='ITEM-UNPRICED') THEN
    RAISE EXCEPTION 'missing tier price created a product or zero fallback';
  END IF;
  IF NOT EXISTS(SELECT 1 FROM public.onyx_snapshot_rows WHERE snapshot_id='77777777-7777-4777-8777-777777777777' AND status='valid') THEN
    RAISE EXCEPTION 'unpriced source row was not preserved for snapshot review';
  END IF;

  -- A rejected first row must not reserve the SKU and suppress a later complete row.
  v_result:=public.apply_admin_import_snapshot(
    'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','products','mixed-product-retry-key-001'
  );
  IF v_result->>'created'<>'1' OR v_result->>'rejected'<>'1'
     OR v_result->>'products_needing_price_review'<>'1'
     OR v_result->>'skipped_duplicates'<>'0' OR v_result->>'status'<>'applied' THEN
    RAISE EXCEPTION 'valid later duplicate product row was suppressed or missing price was not withheld: %',v_result;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.products
     WHERE organization_id='11111111-1111-4111-8111-111111111111'
       AND item_code='ITEM-DUPLICATE-RETRY'
       AND base_price=7 AND price_wholesale_of_wholesale=6
       AND price_wholesale=5 AND price_retail=9 AND status='inactive'
  ) THEN
    RAISE EXCEPTION 'the later complete duplicate product row did not preserve its exact tier prices';
  END IF;
  SELECT count(*) INTO v_mixed_rows
    FROM public.onyx_snapshot_rows
   WHERE snapshot_id='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
  IF v_mixed_rows<>2 THEN
    RAISE EXCEPTION 'the original mixed snapshot rows must remain immutable for review';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.audit_logs
     WHERE organization_id='11111111-1111-4111-8111-111111111111'
       AND action='catalog.import_snapshot_applied'
       AND entity_id='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
  ) THEN
    RAISE EXCEPTION 'successful mixed snapshot application must append an audit record';
  END IF;
  v_replay:=public.apply_admin_import_snapshot(
    'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','products','mixed-product-retry-key-001'
  );
  IF v_replay->>'idempotent_replay'<>'true' OR v_replay->>'created'<>'1' THEN
    RAISE EXCEPTION 'mixed product snapshot replay did not return the original application result';
  END IF;

  BEGIN
    PERFORM public.apply_admin_import_snapshot(
      'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','products','mixed-product-other-key-002'
    );
    RAISE EXCEPTION 'same snapshot unexpectedly accepted a different idempotency key';
  EXCEPTION WHEN OTHERS THEN
    GET STACKED DIAGNOSTICS v_message=MESSAGE_TEXT, v_state=RETURNED_SQLSTATE;
    IF v_state<>'22023' OR v_message NOT LIKE '%already applied%' THEN
      RAISE EXCEPTION 'snapshot replay key mismatch was not rejected (%): %',v_state,v_message;
    END IF;
  END;

  BEGIN
    PERFORM public.apply_admin_import_snapshot(
      'dddddddd-dddd-4ddd-8ddd-dddddddddddd','products','mixed-product-retry-key-001'
    );
    RAISE EXCEPTION 'idempotency key unexpectedly reused for a different snapshot';
  EXCEPTION WHEN OTHERS THEN
    GET STACKED DIAGNOSTICS v_message=MESSAGE_TEXT, v_state=RETURNED_SQLSTATE;
    IF v_state<>'23505' THEN
      RAISE EXCEPTION 'cross-snapshot idempotency key collision must be rejected (%): %',v_state,v_message;
    END IF;
  END;
  IF EXISTS (
    SELECT 1 FROM public.products WHERE item_code='ITEM-IDEMPOTENCY-KEY-COLLISION'
  ) THEN
    RAISE EXCEPTION 'a key collision must roll back all product writes from the second snapshot';
  END IF;

  BEGIN
    PERFORM public.apply_admin_import_snapshot(
      'cccccccc-cccc-4ccc-8ccc-cccccccccccc','products','foreign-snapshot-apply-key-001'
    );
    RAISE EXCEPTION 'a foreign-organization snapshot unexpectedly applied';
  EXCEPTION WHEN OTHERS THEN
    GET STACKED DIAGNOSTICS v_message=MESSAGE_TEXT, v_state=RETURNED_SQLSTATE;
    IF v_state<>'22023' OR v_message NOT LIKE '%ready Onyx snapshot%' THEN
      RAISE EXCEPTION 'foreign organization snapshot must remain unavailable (%): %',v_state,v_message;
    END IF;
  END;
  IF EXISTS (SELECT 1 FROM public.products WHERE item_code='FOREIGN-SNAPSHOT-PRODUCT') THEN
    RAISE EXCEPTION 'foreign snapshot rows must not create products in the active organization';
  END IF;

  BEGIN
    PERFORM public.apply_admin_import_snapshot('88888888-8888-4888-8888-888888888888','products','wrong-kind-customer-snapshot-01');
    RAISE EXCEPTION 'expected customer/product mismatch to be rejected';
  EXCEPTION WHEN OTHERS THEN
    GET STACKED DIAGNOSTICS v_message=MESSAGE_TEXT, v_state=RETURNED_SQLSTATE;
    IF v_state<>'22023' OR v_message NOT LIKE '%does not match the snapshot source job type%' THEN RAISE EXCEPTION 'unexpected customer mismatch (%): %',v_state,v_message; END IF;
  END;

  v_result:=public.apply_admin_import_snapshot('88888888-8888-4888-8888-888888888888','customers','customer-snapshot-replay-key-001');
  IF v_result->>'created'<>'1' OR v_result->>'status'<>'applied' THEN RAISE EXCEPTION 'customer import failed: %',v_result; END IF;
  SELECT count(*) INTO v_customers FROM public.customers;
  IF v_customers<>1 OR NOT EXISTS(SELECT 1 FROM public.customers WHERE customer_code='C-001' AND tier='retail' AND status='pending' AND credit_limit=0) THEN
    RAISE EXCEPTION 'customer import accepted source tier/credit or lost pending state';
  END IF;
  v_replay:=public.apply_admin_import_snapshot('88888888-8888-4888-8888-888888888888','customers','customer-snapshot-replay-key-001');
  IF v_replay->>'idempotent_replay'<>'true' THEN RAISE EXCEPTION 'customer replay not idempotent'; END IF;
  SELECT count(*) INTO v_customers FROM public.customers;
  IF v_customers<>1 THEN RAISE EXCEPTION 'customer replay created duplicate'; END IF;
END;
$acceptance$;

DO $supplier_acceptance$
DECLARE
  v_result jsonb;
  v_replay jsonb;
  v_profile uuid;
  v_profile_replay uuid;
  v_message text;
  v_state text;
  v_supplier_count integer;
BEGIN
  v_profile := public.ensure_supplier_import_profile();
  v_profile_replay := public.ensure_supplier_import_profile();
  IF v_profile IS NULL OR v_profile_replay IS DISTINCT FROM v_profile THEN
    RAISE EXCEPTION 'supplier import profile must be created once and reused';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.import_profiles ip
     WHERE ip.id = v_profile
       AND ip.organization_id = '11111111-1111-4111-8111-111111111111'
       AND ip.matching_key = 'supplier_code'
       AND ip.required_columns = '["supplier_code","supplier_name"]'::jsonb
       AND ip.status = 'active'
  ) THEN
    RAISE EXCEPTION 'supplier import profile is missing its tenant scope or required matching fields';
  END IF;

  BEGIN
    PERFORM public.apply_admin_import_snapshot(
      '13131313-1313-4131-8131-131313131313','customers','supplier-wrong-kind-attempt-001'
    );
    RAISE EXCEPTION 'supplier snapshot unexpectedly entered the customer path';
  EXCEPTION WHEN OTHERS THEN
    GET STACKED DIAGNOSTICS v_message=MESSAGE_TEXT, v_state=RETURNED_SQLSTATE;
    IF v_state<>'22023' OR v_message NOT LIKE '%does not match the snapshot source job type%' THEN
      RAISE EXCEPTION 'supplier/customer source-kind mismatch was not rejected (%): %',v_state,v_message;
    END IF;
  END;

  v_result := public.apply_admin_import_snapshot(
    '13131313-1313-4131-8131-131313131313','suppliers','supplier-snapshot-application-key-001'
  );
  IF v_result->>'status'<>'applied'
     OR v_result->>'created'<>'1'
     OR v_result->>'updated'<>'1'
     OR v_result->>'skipped_duplicates'<>'1'
     OR v_result->>'rejected'<>'1' THEN
    RAISE EXCEPTION 'supplier import counters do not match create/update/duplicate/reject rows: %',v_result;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.suppliers
     WHERE organization_id='11111111-1111-4111-8111-111111111111'
       AND supplier_code='SUP-001'
       AND name='المورد بعد التحديث'
       AND contact_name='مسؤول سابق'
       AND phone='704131212'
       AND email='archive-bb25da7bd33e@example.invalid'
       AND address='صنعاء'
       AND status='active'
  ) THEN
    RAISE EXCEPTION 'supplier upsert did not update sent values while preserving omitted contact/status values';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.suppliers
     WHERE organization_id='11111111-1111-4111-8111-111111111111'
       AND supplier_code='SUP-002'
       AND name='مورد جديد'
       AND status='inactive'
  ) THEN
    RAISE EXCEPTION 'new supplier without an explicit approved status must remain inactive';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.suppliers
     WHERE organization_id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
       AND supplier_code='SUP-001'
       AND name='مورد مؤسسة أخرى'
  ) THEN
    RAISE EXCEPTION 'supplier import changed a record belonging to another organization';
  END IF;

  SELECT count(*) INTO v_supplier_count FROM public.suppliers
   WHERE organization_id='11111111-1111-4111-8111-111111111111';
  IF v_supplier_count<>2 THEN
    RAISE EXCEPTION 'supplier import created a duplicate or lost a supplier row; count=%',v_supplier_count;
  END IF;
  IF (SELECT count(*) FROM public.audit_logs
       WHERE organization_id='11111111-1111-4111-8111-111111111111'
         AND action IN ('supplier.created_from_import','supplier.updated_from_import'))<>2 THEN
    RAISE EXCEPTION 'supplier import must audit both supplier creation and update';
  END IF;

  v_replay := public.apply_admin_import_snapshot(
    '13131313-1313-4131-8131-131313131313','suppliers','supplier-snapshot-application-key-001'
  );
  IF v_replay->>'idempotent_replay'<>'true' OR v_replay->>'created'<>'1' OR v_replay->>'updated'<>'1' THEN
    RAISE EXCEPTION 'supplier snapshot replay did not return the original result';
  END IF;
  SELECT count(*) INTO v_supplier_count FROM public.suppliers
   WHERE organization_id='11111111-1111-4111-8111-111111111111';
  IF v_supplier_count<>2 THEN
    RAISE EXCEPTION 'supplier snapshot replay created duplicate directory records';
  END IF;

  BEGIN
    PERFORM public.apply_admin_import_snapshot(
      '13131313-1313-4131-8131-131313131313','suppliers','supplier-snapshot-other-key-002'
    );
    RAISE EXCEPTION 'same supplier snapshot unexpectedly accepted a different idempotency key';
  EXCEPTION WHEN OTHERS THEN
    GET STACKED DIAGNOSTICS v_message=MESSAGE_TEXT, v_state=RETURNED_SQLSTATE;
    IF v_state<>'22023' OR v_message NOT LIKE '%already applied%' THEN
      RAISE EXCEPTION 'supplier snapshot replay key mismatch was not rejected (%): %',v_state,v_message;
    END IF;
  END;
END;
$supplier_acceptance$;

DO $acl$
BEGIN
  IF pg_catalog.has_function_privilege('anon','public.apply_admin_import_snapshot(uuid,text,text)','EXECUTE') THEN
    RAISE EXCEPTION 'anon must not execute the admin snapshot apply function';
  END IF;
  IF NOT pg_catalog.has_function_privilege('authenticated','public.apply_admin_import_snapshot(uuid,text,text)','EXECUTE') THEN
    RAISE EXCEPTION 'authenticated must retain access to the guarded snapshot apply RPC';
  END IF;
END;
$acl$;

SELECT 'PASS: PostgreSQL 17 snapshot source-kind binding, product price preservation, customer pending state, supplier create/update and omitted-field preservation, inactive supplier review, duplicate/reject counters, idempotent replay, tenant isolation, profile reuse and audit' AS result;
