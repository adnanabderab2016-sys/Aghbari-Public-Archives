-- Supplier snapshot application through the existing tenant-scoped suppliers directory.
-- Existing records are updated by supplier_code; absent contact values are preserved.
BEGIN;
ALTER TABLE public.admin_import_application_runs
  DROP CONSTRAINT IF EXISTS admin_import_application_runs_import_kind_check;
ALTER TABLE public.admin_import_application_runs
  ADD CONSTRAINT admin_import_application_runs_import_kind_check
  CHECK (import_kind IN ('products', 'customers', 'suppliers'));
CREATE OR REPLACE FUNCTION public.ensure_supplier_import_profile()
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_actor uuid := public.current_profile_id();
  v_org uuid := public.current_organization_id();
  v_profile_id uuid;
  v_next_version integer;
BEGIN
  IF auth.uid() IS NULL OR v_actor IS NULL OR v_org IS NULL
     OR NOT EXISTS (
       SELECT 1 FROM public.profiles p
        WHERE p.id = v_actor AND p.auth_user_id = auth.uid()
          AND p.organization_id = v_org AND p.is_active
     )
     OR NOT EXISTS (
       SELECT 1 FROM public.user_roles r
        WHERE r.profile_id = v_actor AND r.role IN ('admin', 'manager')
     )
     OR NOT EXISTS (
       SELECT 1 FROM public.organizations o
        WHERE o.id = v_org AND o.is_active
     ) THEN
    RAISE EXCEPTION USING ERRCODE = '42501',
      MESSAGE = 'صلاحية المدير النشط مطلوبة لتهيئة ملف استيراد الموردين';
  END IF;

  PERFORM pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(v_org::text || ':import-profile:suppliers', 0)
  );

  SELECT ip.id INTO v_profile_id
    FROM public.import_profiles ip
   WHERE ip.organization_id = v_org
     AND ip.profile_name = 'Unified Supplier CSV'
     AND ip.status = 'active'
   ORDER BY ip.version DESC
   LIMIT 1;
  IF v_profile_id IS NOT NULL THEN
    RETURN v_profile_id;
  END IF;

  SELECT coalesce(max(ip.version), 0) + 1 INTO v_next_version
    FROM public.import_profiles ip
   WHERE ip.organization_id = v_org
     AND ip.profile_name = 'Unified Supplier CSV';

  INSERT INTO public.import_profiles (
    organization_id, profile_name, report_type, source, version,
    required_columns, optional_columns, ignored_columns, synonyms,
    transformation_rules, validation_rules, matching_key, merge_strategy,
    date_rules, is_full_dataset, status, created_by, published_at
  ) VALUES (
    v_org, 'Unified Supplier CSV', 'tabular', 'unified', v_next_version,
    '["supplier_code","supplier_name"]'::jsonb,
    '["contact_name","phone","email","address","supplier_status"]'::jsonb,
    '[]'::jsonb, '{}'::jsonb, '[]'::jsonb, '[]'::jsonb,
    'supplier_code', 'manual_review', '{}'::jsonb, false,
    'active', v_actor, pg_catalog.now()
  )
  RETURNING id INTO v_profile_id;
  RETURN v_profile_id;
END;
$function$;

REVOKE ALL ON FUNCTION public.ensure_supplier_import_profile() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.ensure_supplier_import_profile() TO authenticated;

create or replace function public.apply_admin_import_snapshot(
  p_snapshot_id uuid,
  p_import_kind text,
  p_idempotency_key text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_actor uuid := public.current_profile_id();
  v_org uuid := public.current_organization_id();
  v_snapshot public.onyx_snapshots%rowtype;
  v_prior public.admin_import_application_runs%rowtype;
  v_row public.onyx_snapshot_rows%rowtype;
  v_row_count integer := 0;
  v_created integer := 0;
  v_updated integer := 0;
  v_skipped integer := 0;
  v_rejected integer := 0;
  v_price_review integer := 0;
  v_category_review integer := 0;
  v_stock_pending integer := 0;
  v_errors jsonb := '[]'::jsonb;
  v_seen_codes text[] := array[]::text[];
  v_code text;
  v_name text;
  v_unit text;
  v_business_name text;
  v_category_name text;
  v_category_id uuid;
  v_base_text text;
  v_vip_text text;
  v_wholesale_text text;
  v_retail_text text;
  v_base numeric(14,2);
  v_vip numeric(14,2);
  v_wholesale numeric(14,2);
  v_retail numeric(14,2);
  v_source_base numeric(14,2);
  v_source_vip numeric(14,2);
  v_source_wholesale numeric(14,2);
  v_source_retail numeric(14,2);
  v_base_valid boolean := false;
  v_vip_valid boolean := false;
  v_wholesale_valid boolean := false;
  v_retail_valid boolean := false;
  v_prices_complete boolean;
  v_existing_product_count integer := 0;
  v_existing_product public.products%rowtype;
  v_current_prices record;
  v_barcode text;
  v_description text;
  v_customer_id uuid;
  v_existing_supplier_count integer := 0;
  v_existing_supplier public.suppliers%rowtype;
  v_supplier_id uuid;
  v_supplier_status text;
  v_supplier_before jsonb;
  v_supplier_after jsonb;
  v_product_result jsonb;
  v_payload jsonb;
  v_job_status text;
  v_job_type text;
  v_result jsonb;
begin
  if auth.uid() is null or v_actor is null or v_org is null
     or not exists (
       select 1 from public.profiles p
        where p.id = v_actor and p.auth_user_id = auth.uid()
          and p.organization_id = v_org and p.is_active
     )
     or not exists (
       select 1 from public.user_roles r
        where r.profile_id = v_actor and r.role in ('admin', 'manager')
     ) then
    raise exception using errcode = '42501', message = 'active admin or manager required to apply an import snapshot';
  end if;

  if p_snapshot_id is null
     or p_import_kind is null
     or p_import_kind not in ('products', 'customers', 'suppliers')
     or coalesce(p_idempotency_key, '') !~ '^[A-Za-z0-9_-]{16,128}$'
     or (pg_catalog.left(p_idempotency_key, 16) = 'import_snapshot_' and p_idempotency_key is distinct from
       'import_snapshot_' || pg_catalog.lower(p_snapshot_id::text) || '_' || p_import_kind) then
    raise exception using errcode = '22023', message = 'snapshot, import kind, and valid idempotency key are required';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(v_org::text || ':admin-import:' || p_import_kind || ':' || p_snapshot_id::text, 0)
  );

  -- Resolve the source snapshot and its tenant-scoped import job before checking
  -- idempotent replay. The requested target type must never override source identity.
  select s.* into v_snapshot
    from public.onyx_snapshots s
   where s.id = p_snapshot_id
     and s.organization_id = v_org
     and s.status = 'ready'
   for share;

  if not found or v_snapshot.data_quality_score < 75 then
    raise exception using errcode = '22023', message = 'only a ready Onyx snapshot with quality score 75 or higher can be applied';
  end if;

  select j.status, j.job_type
    into v_job_status, v_job_type
    from public.import_jobs j
   where j.id = v_snapshot.source_import_job_id
     and j.organization_id = v_org
   for share;

  if not found or v_job_status not in ('completed', 'completed_with_warnings') then
    raise exception using errcode = '22023', message = 'source import job is not in an accepted terminal state';
  end if;

  if (p_import_kind = 'customers' and v_job_type <> 'unified_import_customers')
     or (p_import_kind = 'products' and v_job_type not in ('unified_import_products', 'unified_import'))
     or (p_import_kind = 'suppliers' and v_job_type <> 'unified_import_suppliers') then
    raise exception using errcode = '22023',
      message = 'selected import kind does not match the snapshot source job type';
  end if;

  select r.* into v_prior
    from public.admin_import_application_runs r
   where r.organization_id = v_org
     and r.snapshot_id = p_snapshot_id
     and r.import_kind = p_import_kind
   for update;

  if found then
    if v_prior.idempotency_key is distinct from p_idempotency_key
       and (
         v_prior.idempotency_key !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
         or p_idempotency_key is distinct from
           'import_snapshot_' || pg_catalog.lower(p_snapshot_id::text) || '_' || p_import_kind
       ) then
      raise exception using errcode = '22023',
        message = 'this snapshot was already applied; create a new snapshot version to retry';
    end if;
    return v_prior.result || pg_catalog.jsonb_build_object(
      'updated',
        case
          when coalesce(v_prior.result->>'updated', '') ~ '^[0-9]+$'
            then (v_prior.result->>'updated')::integer
          else 0
        end,
      'idempotent_replay', true
    );
  end if;
  select count(*)::integer into v_row_count
    from public.onyx_snapshot_rows r
   where r.snapshot_id = v_snapshot.id
     and r.organization_id = v_org;

  if v_row_count = 0 or v_row_count <> v_snapshot.row_count or v_row_count > 5000 then
    raise exception using errcode = '22023', message = 'snapshot row count is empty, inconsistent, or exceeds the 5000-row application limit';
  end if;

  for v_row in
    select r.* from public.onyx_snapshot_rows r
     where r.snapshot_id = v_snapshot.id
       and r.organization_id = v_org
     order by r.row_number, r.id
  loop
    if v_row.status not in ('valid', 'warning') then
      v_rejected := v_rejected + 1;
      if pg_catalog.jsonb_array_length(v_errors) < 50 then
        v_errors := v_errors || pg_catalog.jsonb_build_array(
          pg_catalog.jsonb_build_object('row_number', v_row.row_number, 'reason', 'source_row_not_valid')
        );
      end if;
      continue;
    end if;

    if p_import_kind = 'products' then
      v_code := pg_catalog.upper(pg_catalog.btrim(coalesce(v_row.data->>'item_code', v_row.canonical_key, '')));
      v_name := pg_catalog.btrim(coalesce(v_row.data->>'product_name', v_row.data->>'name', ''));
      v_unit := pg_catalog.btrim(coalesce(v_row.data->>'unit', ''));

      if v_code = '' or pg_catalog.length(v_code) > 100
         or v_name = '' or pg_catalog.length(v_name) > 200
         or v_unit = '' or pg_catalog.length(v_unit) > 40 then
        v_rejected := v_rejected + 1;
        if pg_catalog.jsonb_array_length(v_errors) < 50 then
          v_errors := v_errors || pg_catalog.jsonb_build_array(
            pg_catalog.jsonb_build_object('row_number', v_row.row_number, 'reason', 'product_code_name_or_unit_missing_or_invalid')
          );
        end if;
        continue;
      end if;

      -- A tenant/SKU advisory lock serializes concurrent snapshot upserts. A row
      -- only reserves its SKU after the canonical product writer succeeds.
      if v_code = any(v_seen_codes) then
        v_skipped := v_skipped + 1;
        continue;
      end if;
      perform pg_catalog.pg_advisory_xact_lock(
        pg_catalog.hashtextextended(v_org::text || ':admin-import-product:' || v_code, 0)
      );

      select count(*)::integer
        into v_existing_product_count
        from public.products p
       where p.organization_id = v_org
         and pg_catalog.upper(pg_catalog.btrim(p.item_code)) = v_code;

      if v_existing_product_count > 1 then
        v_rejected := v_rejected + 1;
        if pg_catalog.jsonb_array_length(v_errors) < 50 then
          v_errors := v_errors || pg_catalog.jsonb_build_array(
            pg_catalog.jsonb_build_object('row_number', v_row.row_number, 'reason', 'product_item_code_matches_multiple_existing_records')
          );
        end if;
        continue;
      end if;

      if v_existing_product_count = 1 then
        select p.* into v_existing_product
          from public.products p
         where p.organization_id = v_org
           and pg_catalog.upper(pg_catalog.btrim(p.item_code)) = v_code
         order by p.id
         limit 1
         for update;
        if not found then
          v_rejected := v_rejected + 1;
          if pg_catalog.jsonb_array_length(v_errors) < 50 then
            v_errors := v_errors || pg_catalog.jsonb_build_array(
              pg_catalog.jsonb_build_object('row_number', v_row.row_number, 'reason', 'existing_product_disappeared_during_import')
            );
          end if;
          continue;
        end if;
      end if;

      v_category_id := null;
      v_category_name := nullif(pg_catalog.btrim(coalesce(v_row.data->>'category_name', '')), '');
      if v_category_name is not null then
        select c.id into v_category_id
          from public.categories c
         where c.organization_id = v_org
           and c.is_active
           and pg_catalog.lower(pg_catalog.btrim(c.name)) = pg_catalog.lower(v_category_name)
         order by c.id
         limit 1;
      end if;
      if v_category_id is null
         and (v_category_name is not null or v_existing_product_count = 0) then
        v_category_review := v_category_review + 1;
      end if;

      v_barcode := nullif(pg_catalog.btrim(coalesce(v_row.data->>'barcode', '')), '');
      v_description := nullif(pg_catalog.left(pg_catalog.btrim(coalesce(v_row.data->>'description', '')), 2000), '');

      -- Parse tier prices independently. Unknown source values never become
      -- zero writes; existing price tiers are retained exactly as stored.
      v_base_text := nullif(pg_catalog.btrim(coalesce(v_row.data->>'base_price', '')), '');
      v_vip_text := nullif(pg_catalog.btrim(coalesce(v_row.data->>'price_wholesale_of_wholesale', '')), '');
      v_wholesale_text := nullif(pg_catalog.btrim(coalesce(v_row.data->>'price_wholesale', '')), '');
      v_retail_text := nullif(pg_catalog.btrim(coalesce(v_row.data->>'price_retail', '')), '');

      v_base_valid := false;
      v_vip_valid := false;
      v_wholesale_valid := false;
      v_retail_valid := false;
      v_source_base := null;
      v_source_vip := null;
      v_source_wholesale := null;
      v_source_retail := null;

      if coalesce(v_base_text, '') ~ '^(0|[1-9][0-9]{0,11})([.][0-9]{1,2})?$' then
        v_source_base := v_base_text::numeric;
        v_base_valid := v_source_base > 0;
      end if;
      if coalesce(v_vip_text, '') ~ '^(0|[1-9][0-9]{0,11})([.][0-9]{1,2})?$' then
        v_source_vip := v_vip_text::numeric;
        v_vip_valid := v_source_vip > 0;
      end if;
      if coalesce(v_wholesale_text, '') ~ '^(0|[1-9][0-9]{0,11})([.][0-9]{1,2})?$' then
        v_source_wholesale := v_wholesale_text::numeric;
        v_wholesale_valid := v_source_wholesale > 0;
      end if;
      if coalesce(v_retail_text, '') ~ '^(0|[1-9][0-9]{0,11})([.][0-9]{1,2})?$' then
        v_source_retail := v_retail_text::numeric;
        v_retail_valid := v_source_retail > 0;
      end if;
      v_prices_complete := v_base_valid and v_vip_valid and v_wholesale_valid and v_retail_valid;

      if v_existing_product_count = 1 then
        -- Use the existing tenant-authorized price projection as the expected
        -- snapshot. The canonical save command rechecks all expected tiers under
        -- row locks, so a concurrent edit aborts this row rather than overwriting it.
        select g.base_price, g.price_wholesale_of_wholesale, g.price_wholesale, g.price_retail
          into v_current_prices
          from public.get_admin_product_price_grid() g
         where g.id = v_existing_product.id;
        if not found then
          v_rejected := v_rejected + 1;
          if pg_catalog.jsonb_array_length(v_errors) < 50 then
            v_errors := v_errors || pg_catalog.jsonb_build_array(
              pg_catalog.jsonb_build_object('row_number', v_row.row_number, 'reason', 'existing_product_price_snapshot_unavailable')
            );
          end if;
          continue;
        end if;

        if not v_prices_complete then
          v_price_review := v_price_review + 1;
        end if;
        v_base := case when v_base_valid then v_source_base else v_current_prices.base_price end;
        v_vip := case when v_vip_valid then v_source_vip else v_current_prices.price_wholesale_of_wholesale end;
        v_wholesale := case when v_wholesale_valid then v_source_wholesale else v_current_prices.price_wholesale end;
        v_retail := case when v_retail_valid then v_source_retail else v_current_prices.price_retail end;

        v_payload := pg_catalog.jsonb_build_object(
          'name', v_name,
          'item_code', v_code,
          'barcode', coalesce(v_barcode, v_existing_product.barcode),
          'unit', v_unit,
          'description', coalesce(v_description, v_existing_product.description),
          'category_id', coalesce(v_category_id, v_existing_product.category_id),
          'base_price', v_base,
          'price_wholesale_of_wholesale', v_vip,
          'price_wholesale', v_wholesale,
          'price_retail', v_retail,
          'status', v_existing_product.status,
          'expected_base_price', v_current_prices.base_price,
          'expected_price_wholesale_of_wholesale', v_current_prices.price_wholesale_of_wholesale,
          'expected_price_wholesale', v_current_prices.price_wholesale,
          'expected_price_retail', v_current_prices.price_retail
        );

        begin
          v_product_result := public.save_admin_catalog_product(v_existing_product.id, v_payload);
          v_updated := v_updated + 1;
          v_seen_codes := pg_catalog.array_append(v_seen_codes, v_code);
          if coalesce(v_row.data->>'warehouse_name', '') <> ''
             and coalesce(v_row.data->>'quantity', '') <> '' then
            v_stock_pending := v_stock_pending + 1;
          end if;
        exception when others then
          v_rejected := v_rejected + 1;
          if pg_catalog.jsonb_array_length(v_errors) < 50 then
            v_errors := v_errors || pg_catalog.jsonb_build_array(
              pg_catalog.jsonb_build_object(
                'row_number', v_row.row_number,
                'reason', pg_catalog.left(SQLERRM, 240)
              )
            );
          end if;
        end;

      else
        if not v_prices_complete then
          -- New products cannot be imported until all four required price tiers
          -- are known. Keep incomplete source rows in the snapshot for correction.
          v_price_review := v_price_review + 1;
          v_rejected := v_rejected + 1;
          if pg_catalog.jsonb_array_length(v_errors) < 50 then
            v_errors := v_errors || pg_catalog.jsonb_build_array(
              pg_catalog.jsonb_build_object(
                'row_number', v_row.row_number,
                'reason', 'product_price_tiers_missing_or_invalid_review_required'
              )
            );
          end if;
          continue;
        end if;

        v_base := v_source_base;
        v_vip := v_source_vip;
        v_wholesale := v_source_wholesale;
        v_retail := v_source_retail;
        v_payload := pg_catalog.jsonb_build_object(
          'name', v_name,
          'item_code', v_code,
          'barcode', v_barcode,
          'unit', v_unit,
          'description', v_description,
          'category_id', v_category_id,
          'base_price', v_base,
          'price_wholesale_of_wholesale', v_vip,
          'price_wholesale', v_wholesale,
          'price_retail', v_retail,
          'status', 'inactive'
        );

        begin
          v_product_result := public.save_admin_catalog_product(null, v_payload);
          v_created := v_created + 1;
          v_seen_codes := pg_catalog.array_append(v_seen_codes, v_code);
          if coalesce(v_row.data->>'warehouse_name', '') <> ''
             and coalesce(v_row.data->>'quantity', '') <> '' then
            v_stock_pending := v_stock_pending + 1;
          end if;
        exception when others then
          v_rejected := v_rejected + 1;
          if pg_catalog.jsonb_array_length(v_errors) < 50 then
            v_errors := v_errors || pg_catalog.jsonb_build_array(
              pg_catalog.jsonb_build_object(
                'row_number', v_row.row_number,
                'reason', pg_catalog.left(SQLERRM, 240)
              )
            );
          end if;
        end;
      end if;

    elsif p_import_kind = 'suppliers' then
      v_code := pg_catalog.upper(pg_catalog.btrim(coalesce(nullif(v_row.data->>'supplier_code', ''), nullif(v_row.canonical_key, ''), '')));
      v_name := pg_catalog.btrim(coalesce(nullif(v_row.data->>'supplier_name', ''), nullif(v_row.data->>'name', ''), ''));
      v_supplier_status := nullif(pg_catalog.lower(pg_catalog.btrim(coalesce(v_row.data->>'supplier_status', ''))), '');

      if v_code = '' or pg_catalog.length(v_code) > 100
         or v_name = '' or pg_catalog.length(v_name) > 200 then
        v_rejected := v_rejected + 1;
        if pg_catalog.jsonb_array_length(v_errors) < 50 then
          v_errors := v_errors || pg_catalog.jsonb_build_array(
            pg_catalog.jsonb_build_object('row_number', v_row.row_number, 'reason', 'supplier_code_or_name_missing_or_invalid')
          );
        end if;
        continue;
      end if;

      if pg_catalog.length(coalesce(v_row.data->>'contact_name', '')) > 120
         or pg_catalog.length(coalesce(v_row.data->>'phone', '')) > 50
         or pg_catalog.length(coalesce(v_row.data->>'email', '')) > 254
         or pg_catalog.length(coalesce(v_row.data->>'address', '')) > 500 then
        v_rejected := v_rejected + 1;
        if pg_catalog.jsonb_array_length(v_errors) < 50 then
          v_errors := v_errors || pg_catalog.jsonb_build_array(
            pg_catalog.jsonb_build_object('row_number', v_row.row_number, 'reason', 'supplier_contact_field_too_long')
          );
        end if;
        continue;
      end if;

      if v_supplier_status is not null and v_supplier_status not in ('active', 'inactive') then
        v_rejected := v_rejected + 1;
        if pg_catalog.jsonb_array_length(v_errors) < 50 then
          v_errors := v_errors || pg_catalog.jsonb_build_array(
            pg_catalog.jsonb_build_object('row_number', v_row.row_number, 'reason', 'supplier_status_must_be_active_or_inactive')
          );
        end if;
        continue;
      end if;

      if v_code = any(v_seen_codes) then
        v_skipped := v_skipped + 1;
        continue;
      end if;

      perform pg_catalog.pg_advisory_xact_lock(
        pg_catalog.hashtextextended(v_org::text || ':admin-import-supplier:' || v_code, 0)
      );

      select count(*)::integer
        into v_existing_supplier_count
        from public.suppliers s
       where s.organization_id = v_org
         and pg_catalog.upper(pg_catalog.btrim(s.supplier_code)) = v_code;

      if v_existing_supplier_count > 1 then
        v_rejected := v_rejected + 1;
        if pg_catalog.jsonb_array_length(v_errors) < 50 then
          v_errors := v_errors || pg_catalog.jsonb_build_array(
            pg_catalog.jsonb_build_object('row_number', v_row.row_number, 'reason', 'supplier_code_matches_multiple_existing_records')
          );
        end if;
        continue;
      end if;

      -- Isolate each supplier write with a subtransaction so a single-row conflict
      -- is counted and reported without rolling back the rest of this snapshot.
      begin
        if v_existing_supplier_count = 1 then
          select s.* into v_existing_supplier
            from public.suppliers s
           where s.organization_id = v_org
             and pg_catalog.upper(pg_catalog.btrim(s.supplier_code)) = v_code
           order by s.id
           limit 1
           for update;

          if not found then
            raise exception using errcode = 'P0002', message = 'existing supplier disappeared during import';
          end if;

          v_supplier_before := pg_catalog.jsonb_build_object(
            'supplier_code', v_existing_supplier.supplier_code,
            'name', v_existing_supplier.name,
            'contact_name', v_existing_supplier.contact_name,
            'phone', v_existing_supplier.phone,
            'email', v_existing_supplier.email,
            'address', v_existing_supplier.address,
            'status', v_existing_supplier.status
          );

          update public.suppliers s
             set name = v_name,
                 contact_name = coalesce(nullif(pg_catalog.btrim(v_row.data->>'contact_name'), ''), s.contact_name),
                 phone = coalesce(nullif(pg_catalog.btrim(v_row.data->>'phone'), ''), s.phone),
                 email = coalesce(nullif(pg_catalog.btrim(v_row.data->>'email'), ''), s.email),
                 address = coalesce(nullif(pg_catalog.btrim(v_row.data->>'address'), ''), s.address),
                 status = coalesce(v_supplier_status, s.status),
                 updated_at = pg_catalog.clock_timestamp()
           where s.id = v_existing_supplier.id
             and s.organization_id = v_org
          returning s.id into v_supplier_id;

          if v_supplier_id is null then
            raise exception using errcode = 'P0002', message = 'supplier update was not confirmed';
          end if;

          select pg_catalog.jsonb_build_object(
            'supplier_code', s.supplier_code,
            'name', s.name,
            'contact_name', s.contact_name,
            'phone', s.phone,
            'email', s.email,
            'address', s.address,
            'status', s.status
          ) into v_supplier_after
            from public.suppliers s
           where s.id = v_supplier_id
             and s.organization_id = v_org;

          insert into public.audit_logs(
            organization_id, actor_id, action, entity_type, entity_id, old_value, new_value
          ) values (
            v_org, v_actor, 'supplier.updated_from_import', 'supplier', v_supplier_id,
            v_supplier_before,
            v_supplier_after || pg_catalog.jsonb_build_object('source_snapshot_id', p_snapshot_id)
          );

          v_updated := v_updated + 1;
        else
          insert into public.suppliers(
            organization_id, supplier_code, name, contact_name, phone, email, address, status
          ) values (
            v_org, v_code, v_name,
            nullif(pg_catalog.btrim(v_row.data->>'contact_name'), ''),
            nullif(pg_catalog.btrim(v_row.data->>'phone'), ''),
            nullif(pg_catalog.btrim(v_row.data->>'email'), ''),
            nullif(pg_catalog.btrim(v_row.data->>'address'), ''),
            coalesce(v_supplier_status, 'inactive')
          )
          returning id into v_supplier_id;

          insert into public.audit_logs(
            organization_id, actor_id, action, entity_type, entity_id, old_value, new_value
          ) values (
            v_org, v_actor, 'supplier.created_from_import', 'supplier', v_supplier_id, '{}'::jsonb,
            pg_catalog.jsonb_build_object(
              'supplier_code', v_code,
              'name', v_name,
              'contact_name', nullif(pg_catalog.btrim(v_row.data->>'contact_name'), ''),
              'phone', nullif(pg_catalog.btrim(v_row.data->>'phone'), ''),
              'email', nullif(pg_catalog.btrim(v_row.data->>'email'), ''),
              'address', nullif(pg_catalog.btrim(v_row.data->>'address'), ''),
              'status', coalesce(v_supplier_status, 'inactive'),
              'source_snapshot_id', p_snapshot_id
            )
          );

          v_created := v_created + 1;
        end if;

        v_seen_codes := pg_catalog.array_append(v_seen_codes, v_code);
      exception when others then
        v_rejected := v_rejected + 1;
        if pg_catalog.jsonb_array_length(v_errors) < 50 then
          v_errors := v_errors || pg_catalog.jsonb_build_array(
            pg_catalog.jsonb_build_object('row_number', v_row.row_number, 'reason', pg_catalog.left(SQLERRM, 240))
          );
        end if;
      end;

    else
      v_code := pg_catalog.upper(pg_catalog.btrim(coalesce(v_row.data->>'customer_code', v_row.canonical_key, '')));
      v_business_name := pg_catalog.btrim(coalesce(v_row.data->>'business_name', v_row.data->>'customer_name', ''));

      if v_code = '' or pg_catalog.length(v_code) > 100
         or v_business_name = '' or pg_catalog.length(v_business_name) > 200 then
        v_rejected := v_rejected + 1;
        if pg_catalog.jsonb_array_length(v_errors) < 50 then
          v_errors := v_errors || pg_catalog.jsonb_build_array(
            pg_catalog.jsonb_build_object('row_number', v_row.row_number, 'reason', 'customer_code_or_business_name_missing_or_invalid')
          );
        end if;
        continue;
      end if;

      if v_code = any(v_seen_codes) or exists (
        select 1 from public.customers c
         where c.organization_id = v_org and pg_catalog.upper(pg_catalog.btrim(c.customer_code)) = v_code
      ) then
        v_seen_codes := pg_catalog.array_append(v_seen_codes, v_code);
        v_skipped := v_skipped + 1;
        continue;
      end if;
      v_seen_codes := pg_catalog.array_append(v_seen_codes, v_code);

      if pg_catalog.length(coalesce(v_row.data->>'phone', '')) > 50
         or pg_catalog.length(coalesce(v_row.data->>'email', '')) > 254
         or pg_catalog.length(coalesce(v_row.data->>'address', '')) > 500 then
        v_rejected := v_rejected + 1;
        if pg_catalog.jsonb_array_length(v_errors) < 50 then
          v_errors := v_errors || pg_catalog.jsonb_build_array(
            pg_catalog.jsonb_build_object('row_number', v_row.row_number, 'reason', 'customer_contact_field_too_long')
          );
        end if;
        continue;
      end if;

      begin
        insert into public.customers(
          organization_id, customer_code, business_name, contact_name, phone, email, address,
          tier, status
        ) values (
          v_org,
          v_code,
          v_business_name,
          nullif(pg_catalog.left(pg_catalog.btrim(coalesce(v_row.data->>'contact_name', '')), 120), ''),
          nullif(pg_catalog.left(pg_catalog.btrim(coalesce(v_row.data->>'phone', '')), 50), ''),
          nullif(pg_catalog.left(pg_catalog.btrim(coalesce(v_row.data->>'email', '')), 254), ''),
          nullif(pg_catalog.left(pg_catalog.btrim(coalesce(v_row.data->>'address', '')), 500), ''),
          'retail',
          'pending'
        )
        returning id into v_customer_id;

        insert into public.audit_logs(
          organization_id, actor_id, action, entity_type, entity_id, old_value, new_value
        ) values (
          v_org, v_actor, 'customer.imported_pending', 'customer', v_customer_id, '{}'::jsonb,
          pg_catalog.jsonb_build_object(
            'customer_code', v_code,
            'business_name', v_business_name,
            'tier', 'retail',
            'status', 'pending',
            'source_snapshot_id', p_snapshot_id
          )
        );
        v_created := v_created + 1;
      exception when others then
        v_rejected := v_rejected + 1;
        if pg_catalog.jsonb_array_length(v_errors) < 50 then
          v_errors := v_errors || pg_catalog.jsonb_build_array(
            pg_catalog.jsonb_build_object(
              'row_number', v_row.row_number,
              'reason', pg_catalog.left(SQLERRM, 240)
            )
          );
        end if;
      end;
    end if;
  end loop;

  if v_created = 0 and v_updated = 0 and v_skipped = 0 then
    raise exception using errcode = '22023',
      message = 'no valid rows matched the selected import type; choose the correct type or repair the source file';
  end if;

  v_result := pg_catalog.jsonb_build_object(
    'snapshot_id', p_snapshot_id,
    'import_kind', p_import_kind,
    'source_rows', v_row_count,
    'created', v_created,
    'updated', v_updated,
    'skipped_duplicates', v_skipped,
    'rejected', v_rejected,
    'products_needing_price_review', case when p_import_kind = 'products' then v_price_review else 0 end,
    'products_needing_category_review', case when p_import_kind = 'products' then v_category_review else 0 end,
    'stock_rows_pending_reconciliation', case when p_import_kind = 'products' then v_stock_pending else 0 end,
    'row_errors_truncated', v_rejected > pg_catalog.jsonb_array_length(v_errors),
    'row_errors', v_errors,
    'status', 'applied',
    'idempotent_replay', false
  );

  insert into public.admin_import_application_runs(
    organization_id, snapshot_id, import_kind, idempotency_key, created_by, result
  ) values (
    v_org, p_snapshot_id, p_import_kind, p_idempotency_key, v_actor, v_result
  );

  insert into public.audit_logs(
    organization_id, actor_id, action, entity_type, entity_id, old_value, new_value
  ) values (
    v_org, v_actor, 'catalog.import_snapshot_applied', 'onyx_snapshot', p_snapshot_id, '{}'::jsonb,
    v_result
  );

  return v_result;
end;
$function$;

REVOKE ALL ON FUNCTION public.apply_admin_import_snapshot(uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.apply_admin_import_snapshot(uuid, text, text) TO authenticated;
COMMENT ON FUNCTION public.apply_admin_import_snapshot(uuid, text, text) IS
  'Tenant-scoped source-kind-bound snapshot apply. Existing products update through the canonical stale-safe catalog command; missing or invalid tier prices are retained unchanged. New products require all four non-zero tier prices. Inventory values remain staged for reconciliation.';

REVOKE ALL ON FUNCTION public.apply_admin_import_snapshot(uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.apply_admin_import_snapshot(uuid, text, text) TO authenticated;
COMMENT ON FUNCTION public.apply_admin_import_snapshot(uuid, text, text) IS
  'Tenant-scoped, source-kind-bound, idempotent product/customer/supplier snapshot application. Supplier rows upsert only into public.suppliers by normalized supplier_code and preserve absent contact values. Inventory balances remain pending reconciliation.';
COMMIT;
