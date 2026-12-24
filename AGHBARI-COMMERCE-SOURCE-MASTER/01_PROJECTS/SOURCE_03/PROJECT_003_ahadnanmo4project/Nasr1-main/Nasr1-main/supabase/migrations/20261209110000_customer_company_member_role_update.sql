-- Customer company owner can change an active member's commercial role within the owned customer only.
-- All actor, tenant, owner and target checks are derived from the authenticated session.
BEGIN;

CREATE OR REPLACE FUNCTION public.update_customer_company_member_role(
  p_profile_id uuid,
  p_member_role text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_actor uuid := public.current_profile_id();
  v_next_role text := pg_catalog.lower(pg_catalog.btrim(coalesce(p_member_role, '')));
  v_customer public.customers%ROWTYPE;
  v_membership public.customer_company_memberships%ROWTYPE;
  v_updated_at timestamptz;
  v_now timestamptz;
BEGIN
  IF auth.uid() IS NULL OR v_actor IS NULL OR NOT EXISTS (
    SELECT 1
      FROM public.profiles p
     WHERE p.id = v_actor
       AND p.auth_user_id = auth.uid()
       AND p.is_active
       AND p.organization_id = public.current_organization_id()
  ) THEN
    RAISE EXCEPTION USING ERRCODE = '42501', MESSAGE = 'authenticated customer identity required';
  END IF;

  IF v_next_role NOT IN ('buyer', 'finance', 'viewer') THEN
    RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'دور عضو الشركة غير مسموح';
  END IF;

  IF p_profile_id IS NULL OR p_profile_id = v_actor THEN
    RAISE EXCEPTION USING ERRCODE = '42501', MESSAGE = 'لا يمكن تغيير دور مالك الشركة';
  END IF;

  -- Serialize role changes with invitations, revocation and other owner mutations.
  SELECT c.*
    INTO v_customer
    FROM public.customers c
    JOIN public.profiles owner_profile
      ON owner_profile.id = c.profile_id
     AND owner_profile.auth_user_id = auth.uid()
     AND owner_profile.is_active
     AND owner_profile.organization_id = c.organization_id
   WHERE owner_profile.id = v_actor
     AND c.organization_id = public.current_organization_id()
     AND c.status = 'approved'
   ORDER BY c.created_at, c.id
   LIMIT 1
   FOR UPDATE OF c;

  IF NOT FOUND THEN
    RAISE EXCEPTION USING ERRCODE = '42501', MESSAGE = 'تغيير أدوار أعضاء الشركة متاح لمالك حساب عميل نشط ومعتمد فقط';
  END IF;

  -- A profile that owns any customer account is never a delegated member target.
  IF EXISTS (
    SELECT 1
      FROM public.customers owner_record
     WHERE owner_record.profile_id = p_profile_id
  ) THEN
    RAISE EXCEPTION USING ERRCODE = '42501', MESSAGE = 'لا يمكن تغيير دور هوية مالك حساب عميل';
  END IF;

  -- Lock the exact active membership after locking the owner's customer row.
  -- The profile/tenant join blocks stale, inactive or cross-tenant identities.
  SELECT m.*
    INTO v_membership
    FROM public.customer_company_memberships m
    JOIN public.profiles member_profile
      ON member_profile.id = m.profile_id
     AND member_profile.organization_id = v_customer.organization_id
     AND member_profile.is_active
     AND member_profile.auth_user_id IS NOT NULL
   WHERE m.profile_id = p_profile_id
     AND EXISTS (
       SELECT 1 FROM public.user_roles customer_role
        WHERE customer_role.profile_id = member_profile.id
          AND customer_role.role = 'customer'
     )
     AND NOT EXISTS (
       SELECT 1 FROM public.user_roles staff_role
        WHERE staff_role.profile_id = member_profile.id
          AND staff_role.role IN ('admin', 'manager', 'staff', 'accountant')
     )
     AND m.customer_id = v_customer.id
     AND m.organization_id = v_customer.organization_id
     AND m.status = 'active'
   FOR UPDATE OF m, member_profile;

  IF NOT FOUND THEN
    RAISE EXCEPTION USING ERRCODE = '42501', MESSAGE = 'العضوية غير نشطة أو لا تتبع حساب شركتك';
  END IF;

  IF v_membership.member_role = v_next_role THEN
    RETURN pg_catalog.jsonb_build_object(
      'membership_id', v_membership.id,
      'member_profile_id', v_membership.profile_id,
      'previous_role', v_membership.member_role,
      'member_role', v_membership.member_role,
      'status', 'active',
      'changed', false,
      'updated_at', v_membership.updated_at
    );
  END IF;

  v_now := pg_catalog.clock_timestamp();

  UPDATE public.customer_company_memberships
     SET member_role = v_next_role,
         updated_at = v_now
   WHERE id = v_membership.id
     AND organization_id = v_customer.organization_id
     AND customer_id = v_customer.id
     AND status = 'active'
     AND member_role = v_membership.member_role
  RETURNING updated_at INTO v_updated_at;

  IF NOT FOUND THEN
    RAISE EXCEPTION USING ERRCODE = '42501', MESSAGE = 'تغيرت العضوية أثناء تنفيذ الطلب؛ أعد تحميل سجل أعضاء الشركة';
  END IF;

  INSERT INTO public.audit_logs (
    organization_id,
    actor_id,
    action,
    entity_type,
    entity_id,
    old_value,
    new_value,
    created_at
  ) VALUES (
    v_customer.organization_id,
    v_actor,
    'customer_company_member.role_updated',
    'customer_company_membership',
    v_membership.id,
    pg_catalog.jsonb_build_object(
      'member_profile_id', v_membership.profile_id,
      'member_role', v_membership.member_role
    ),
    pg_catalog.jsonb_build_object(
      'member_profile_id', v_membership.profile_id,
      'member_role', v_next_role
    ),
    v_now
  );

  RETURN pg_catalog.jsonb_build_object(
    'membership_id', v_membership.id,
    'member_profile_id', v_membership.profile_id,
    'previous_role', v_membership.member_role,
    'member_role', v_next_role,
    'status', 'active',
    'changed', true,
    'updated_at', v_updated_at
  );
END;
$function$;

-- Membership rows are read and mutated only through the security-definer RPCs.
-- Revoke any inherited/direct table grants before exposing the owner-scoped function.
REVOKE ALL ON TABLE public.customer_company_memberships FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION public.update_customer_company_member_role(uuid, text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.update_customer_company_member_role(uuid, text)
  TO authenticated;

COMMENT ON FUNCTION public.update_customer_company_member_role(uuid, text) IS
  'Allows only the authenticated owner of an approved customer account to change buyer/finance/viewer role for an active membership of that exact customer, with row locks and old/new audit values.';

COMMIT;
