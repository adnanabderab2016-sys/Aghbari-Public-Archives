-- Source function public.current_company_id; extracted from db/report-advisor-schema.sql
CREATE FUNCTION public.current_company_id() RETURNS uuid
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO 'public', 'pg_catalog'
    AS $$
declare
  v_company_id uuid;
  v_count integer;
begin
  select count(*)
    into v_count
  from public.company_memberships cm
  where cm.user_id = auth.uid()
    and cm.is_active = true
    and cm.is_default = true;
  if v_count <> 1 then
    return null;
  end if;
  select cm.company_id
    into v_company_id
  from public.company_memberships cm
  where cm.user_id = auth.uid()
    and cm.is_active = true
    and cm.is_default = true
  limit 1;
  return v_company_id;
end;
$$;

-- Source function public.normalize_import_key; extracted from db/report-advisor-schema.sql
CREATE FUNCTION public.normalize_import_key(input text) RETURNS text
    LANGUAGE sql IMMUTABLE
    SET search_path TO 'public'
    AS $$
  SELECT NULLIF(regexp_replace(lower(trim(coalesce(input, ''))), '\s+', '', 'g'), '');
$$;

-- Source function public.import_upsert_product; extracted from db/report-advisor-schema.sql
CREATE FUNCTION public.import_upsert_product(p_company_id uuid, p_sku text, p_name text DEFAULT NULL::text, p_unit text DEFAULT NULL::text, p_cost_price numeric DEFAULT NULL::numeric, p_selling_price numeric DEFAULT NULL::numeric, p_min_stock numeric DEFAULT NULL::numeric, p_reorder_point numeric DEFAULT NULL::numeric, p_is_active boolean DEFAULT NULL::boolean, p_null_policy text DEFAULT 'preserve'::text) RETURNS TABLE(target_id uuid, action text)
    LANGUAGE plpgsql
    SET search_path TO 'public'
    AS $$
DECLARE
  v_company_id uuid := public.current_company_id();
  v_id uuid;
  v_sku text := public.normalize_import_key(p_sku);
  v_action text := 'updated';
BEGIN
  IF v_company_id IS NULL THEN RAISE EXCEPTION 'TENANT_CONTEXT_REQUIRED'; END IF;
  IF p_company_id IS DISTINCT FROM v_company_id THEN RAISE EXCEPTION 'TENANT_CONTEXT_MISMATCH'; END IF;
  IF v_sku IS NULL THEN RAISE EXCEPTION 'SKU_REQUIRED'; END IF;
  SELECT id INTO v_id FROM public.products WHERE company_id=v_company_id AND public.normalize_import_key(sku)=v_sku LIMIT 1 FOR UPDATE;
  IF v_id IS NULL THEN
    IF NULLIF(trim(p_name),'') IS NULL THEN RAISE EXCEPTION 'NAME_REQUIRED'; END IF;
    IF NULLIF(trim(p_unit),'') IS NULL THEN RAISE EXCEPTION 'UNIT_REQUIRED'; END IF;
    IF p_cost_price IS NULL OR p_cost_price::text IN ('NaN','Infinity','-Infinity') THEN RAISE EXCEPTION 'COST_PRICE_REQUIRED'; END IF;
    IF p_selling_price IS NULL OR p_selling_price::text IN ('NaN','Infinity','-Infinity') THEN RAISE EXCEPTION 'SELLING_PRICE_REQUIRED'; END IF;
    IF p_min_stock IS NULL OR p_min_stock::text IN ('NaN','Infinity','-Infinity') THEN RAISE EXCEPTION 'MIN_STOCK_REQUIRED'; END IF;
    IF p_reorder_point IS NULL OR p_reorder_point::text IN ('NaN','Infinity','-Infinity') THEN RAISE EXCEPTION 'REORDER_POINT_REQUIRED'; END IF;
    IF p_is_active IS NULL THEN RAISE EXCEPTION 'IS_ACTIVE_REQUIRED'; END IF;
    BEGIN
      INSERT INTO public.products(company_id,sku,name,unit,cost_price,selling_price,min_stock,reorder_point,is_active)
      VALUES(v_company_id,trim(p_sku),trim(p_name),trim(p_unit),p_cost_price,p_selling_price,p_min_stock,p_reorder_point,p_is_active)
      RETURNING id INTO v_id;
      v_action := 'inserted';
    EXCEPTION WHEN unique_violation THEN
      SELECT id INTO v_id FROM public.products WHERE company_id=v_company_id AND public.normalize_import_key(sku)=v_sku LIMIT 1 FOR UPDATE;
      IF v_id IS NULL THEN RAISE; END IF;
      v_action := 'updated';
    END;
  END IF;
  IF v_action='updated' THEN
    UPDATE public.products SET
      name=CASE WHEN p_null_policy='preserve' AND p_name IS NULL THEN name ELSE coalesce(NULLIF(trim(p_name),''),name) END,
      unit=CASE WHEN p_null_policy='preserve' AND p_unit IS NULL THEN unit ELSE coalesce(NULLIF(trim(p_unit),''),unit) END,
      cost_price=CASE WHEN p_null_policy='preserve' AND p_cost_price IS NULL THEN cost_price ELSE p_cost_price END,
      selling_price=CASE WHEN p_null_policy='preserve' AND p_selling_price IS NULL THEN selling_price ELSE p_selling_price END,
      min_stock=CASE WHEN p_null_policy='preserve' AND p_min_stock IS NULL THEN min_stock ELSE p_min_stock END,
      reorder_point=CASE WHEN p_null_policy='preserve' AND p_reorder_point IS NULL THEN reorder_point ELSE p_reorder_point END,
      is_active=CASE WHEN p_null_policy='preserve' AND p_is_active IS NULL THEN is_active ELSE p_is_active END
    WHERE id=v_id AND company_id=v_company_id;
  END IF;
  RETURN QUERY SELECT v_id,v_action;
END;
$$;

-- Source function public.import_upsert_customer; extracted from db/report-advisor-schema.sql
CREATE FUNCTION public.import_upsert_customer(p_company_id uuid, p_name text, p_code text DEFAULT NULL::text, p_phone text DEFAULT NULL::text, p_email text DEFAULT NULL::text, p_segment text DEFAULT NULL::text, p_credit_limit numeric DEFAULT NULL::numeric, p_payment_terms_days integer DEFAULT NULL::integer, p_null_policy text DEFAULT 'preserve'::text) RETURNS TABLE(target_id uuid, action text)
    LANGUAGE plpgsql
    AS $$
DECLARE
  v_company_id uuid := public.current_company_id();
  v_id uuid;
  v_code text := public.normalize_import_key(p_code);
BEGIN
  IF v_company_id IS NULL THEN RAISE EXCEPTION 'TENANT_CONTEXT_REQUIRED'; END IF;
  IF p_company_id IS DISTINCT FROM v_company_id THEN RAISE EXCEPTION 'TENANT_CONTEXT_MISMATCH'; END IF;
  IF NULLIF(trim(p_name), '') IS NULL THEN RAISE EXCEPTION 'CUSTOMER_NAME_REQUIRED'; END IF;
  SELECT id INTO v_id
  FROM public.customers
  WHERE company_id = v_company_id
    AND v_code IS NOT NULL
    AND public.normalize_import_key(code) = v_code
  LIMIT 1
  FOR UPDATE;
  IF v_id IS NULL THEN
    IF NULLIF(trim(p_segment), '') IS NULL THEN RAISE EXCEPTION 'CUSTOMER_SEGMENT_REQUIRED'; END IF;
    IF p_credit_limit IS NULL OR p_credit_limit::text IN ('NaN', 'Infinity', '-Infinity') THEN RAISE EXCEPTION 'CUSTOMER_CREDIT_LIMIT_REQUIRED'; END IF;
    IF p_payment_terms_days IS NULL THEN RAISE EXCEPTION 'CUSTOMER_PAYMENT_TERMS_REQUIRED'; END IF;
    INSERT INTO public.customers(company_id, name, code, phone, email, segment, credit_limit, payment_terms_days)
    VALUES (v_company_id, trim(p_name), NULLIF(trim(p_code), ''), p_phone, p_email, trim(p_segment), p_credit_limit, p_payment_terms_days)
    RETURNING id INTO v_id;
    RETURN QUERY SELECT v_id, 'inserted'::text;
    RETURN;
  END IF;
  UPDATE public.customers
  SET name = CASE WHEN p_null_policy = 'preserve' AND p_name IS NULL THEN name ELSE coalesce(NULLIF(trim(p_name), ''), name) END,
      code = CASE WHEN p_null_policy = 'preserve' AND p_code IS NULL THEN code ELSE coalesce(NULLIF(trim(p_code), ''), code) END,
      phone = CASE WHEN p_null_policy = 'preserve' AND p_phone IS NULL THEN phone ELSE coalesce(p_phone, phone) END,
      email = CASE WHEN p_null_policy = 'preserve' AND p_email IS NULL THEN email ELSE coalesce(p_email, email) END,
      segment = CASE WHEN p_null_policy = 'preserve' AND p_segment IS NULL THEN segment ELSE coalesce(NULLIF(trim(p_segment), ''), segment) END,
      credit_limit = CASE WHEN p_null_policy = 'preserve' AND p_credit_limit IS NULL THEN credit_limit ELSE p_credit_limit END,
      payment_terms_days = CASE WHEN p_null_policy = 'preserve' AND p_payment_terms_days IS NULL THEN payment_terms_days ELSE p_payment_terms_days END
  WHERE id = v_id AND company_id = v_company_id;
  RETURN QUERY SELECT v_id, 'updated'::text;
END;
$$;
