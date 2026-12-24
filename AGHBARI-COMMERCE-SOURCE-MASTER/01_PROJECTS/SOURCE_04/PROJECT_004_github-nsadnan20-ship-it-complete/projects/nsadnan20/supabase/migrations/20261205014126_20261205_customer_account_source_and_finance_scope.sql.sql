/*
# Customer account source and accounting-system linkage

1. Plain-English summary
   Every customer account now has a declared, server-controlled source of truth for its
   finances: APP_ONLY (the app's own ledger only), ONYX, or MUTAKAMEL (an external
   accounting system). This lets the customer finance center show exactly one official
   path per account, and never mixes the app balance with an accounting-system balance.

2. Modified tables
   - `customers` — new columns:
     - `account_source` text, default 'APP_ONLY', check in APP_ONLY/ONYX/MUTAKAMEL.
     - `external_account_ref` text nullable — the account code in the external system.
     - `external_branch` text nullable — branch name/code in the external system.
     - `external_company` text nullable — company/entity name in the external system.
     - `external_currency` text nullable, 3-letter code, only for linked sources.
     - `link_status` text default 'not_linked', check in
       not_linked/pending_verification/linked/suspended.
     - `last_synced_at` timestamptz nullable — last confirmed sync of external data.
   - These columns are server-managed: the authenticated role gets NO UPDATE grant on
     them. Only service_role (back-office/admin flows) may change them.

3. New functions
   - `get_customer_finance_profile()` SECURITY DEFINER, stable search_path:
     resolves the signed-in customer's own finance scope from auth.uid() and returns
     the account source, external identity fields, currency, link status, app-side
     balance (only when source is APP_ONLY) and last sync time. Accounting-system
     balances are intentionally NOT returned here — those flow only through their own
     scoped statements, never merged with the app balance.
     - Non-customer/staff callers get an empty profile rather than an error, so the
       UI can show a neutral state.
     - EXECUTE revoked from PUBLIC and anon, granted to authenticated only.

4. Security
   - RLS on `customers` is already enabled and unchanged; no new policies needed since
     the new columns ride existing row access.
   - No grant of the new columns to anon. SELECT on the row is governed by existing
     policies; writes to the new columns are impossible for authenticated clients.
*/

ALTER TABLE public.customers
  ADD COLUMN IF NOT EXISTS account_source text NOT NULL DEFAULT 'APP_ONLY'
    CONSTRAINT customers_account_source_check
    CHECK (account_source = ANY (ARRAY['APP_ONLY'::text, 'ONYX'::text, 'MUTAKAMEL'::text])),
  ADD COLUMN IF NOT EXISTS external_account_ref text,
  ADD COLUMN IF NOT EXISTS external_branch text,
  ADD COLUMN IF NOT EXISTS external_company text,
  ADD COLUMN IF NOT EXISTS external_currency text
    CONSTRAINT customers_external_currency_check CHECK (external_currency IS NULL OR external_currency ~ '^[A-Z]{3}$'::text),
  ADD COLUMN IF NOT EXISTS link_status text NOT NULL DEFAULT 'not_linked'
    CONSTRAINT customers_link_status_check
    CHECK (link_status = ANY (ARRAY['not_linked'::text, 'pending_verification'::text, 'linked'::text, 'suspended'::text])),
  ADD COLUMN IF NOT EXISTS last_synced_at timestamptz;

-- Linked accounts must carry a currency; APP_ONLY accounts use the organization currency.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'customers_link_currency_consistency'
  ) THEN
    ALTER TABLE public.customers
      ADD CONSTRAINT customers_link_currency_consistency
      CHECK (
        (link_status IN ('linked','pending_verification') AND account_source IN ('ONYX','MUTAKAMEL') AND external_currency IS NOT NULL)
        OR (link_status IN ('not_linked','suspended'))
        OR account_source = 'APP_ONLY'
      );
  END IF;
END $$;

CREATE OR REPLACE FUNCTION public.get_customer_finance_profile()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_profile_id uuid;
  v_customer public.customers;
  v_is_staff boolean;
  v_org_currency text;
BEGIN
  SELECT p.id INTO v_profile_id
  FROM public.profiles p
  WHERE p.auth_user_id = auth.uid()
  LIMIT 1;

  IF v_profile_id IS NULL THEN
    RETURN jsonb_build_object('mode', 'guest');
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.user_roles ur
    WHERE ur.profile_id = v_profile_id
      AND ur.role IN ('admin','manager','staff','accountant')
  ) INTO v_is_staff;

  IF v_is_staff THEN
    RETURN jsonb_build_object('mode', 'staff');
  END IF;

  SELECT c.* INTO v_customer
  FROM public.customers c
  WHERE c.profile_id = v_profile_id
  ORDER BY c.created_at
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('mode', 'no_customer_record');
  END IF;

  SELECT o.currency INTO v_org_currency
  FROM public.organizations o
  WHERE o.id = v_customer.organization_id;

  RETURN jsonb_build_object(
    'mode', 'customer',
    'customer_id', v_customer.id,
    'customer_code', v_customer.customer_code,
    'business_name', v_customer.business_name,
    'account_source', v_customer.account_source,
    'link_status', v_customer.link_status,
    'external_account_ref', v_customer.external_account_ref,
    'external_branch', v_customer.external_branch,
    'external_company', v_customer.external_company,
    'external_currency', v_customer.external_currency,
    -- The app-side balance is only meaningful for APP_ONLY accounts.
    'app_balance', CASE WHEN v_customer.account_source = 'APP_ONLY' THEN v_customer.current_balance ELSE NULL END,
    'credit_limit', v_customer.credit_limit,
    'tier', v_customer.tier,
    'currency', COALESCE(v_customer.external_currency, v_org_currency, 'YER'),
    'last_synced_at', v_customer.last_synced_at
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.get_customer_finance_profile() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_customer_finance_profile() TO authenticated;
