BEGIN;

CREATE TABLE IF NOT EXISTS public.organization_staff_invitations (
  id uuid PRIMARY KEY DEFAULT pg_catalog.gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  invited_email text NOT NULL CHECK (
    invited_email = pg_catalog.lower(pg_catalog.btrim(invited_email))
    AND pg_catalog.length(invited_email) BETWEEN 5 AND 254
    AND invited_email ~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'
  ),
  invited_role text NOT NULL CHECK (invited_role IN ('manager','staff','accountant','customer_manager')),
  token_hash text NOT NULL UNIQUE CHECK (token_hash ~ '^[0-9a-f]{64}$'),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','accepted','revoked','expired')),
  invited_by_profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  profile_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  accepted_by_profile_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  expires_at timestamptz NOT NULL,
  accepted_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT pg_catalog.now(),
  updated_at timestamptz NOT NULL DEFAULT pg_catalog.now(),
  CHECK (NOT (accepted_at IS NOT NULL AND revoked_at IS NOT NULL)),
  CHECK ((status <> 'accepted') OR accepted_at IS NOT NULL),
  CHECK ((status <> 'revoked') OR revoked_at IS NOT NULL)
);

CREATE INDEX IF NOT EXISTS organization_staff_invitations_tenant_created_idx
  ON public.organization_staff_invitations(organization_id, created_at DESC);
CREATE INDEX IF NOT EXISTS organization_staff_invitations_expiry_idx
  ON public.organization_staff_invitations(expires_at)
  WHERE status='pending';
-- A verified email can have only one outstanding staff invitation across all tenants.
-- This prevents an email from being provisioned into an ambiguous organization.
CREATE UNIQUE INDEX IF NOT EXISTS organization_staff_invitations_pending_email_uidx
  ON public.organization_staff_invitations(invited_email)
  WHERE status='pending';

ALTER TABLE public.organization_staff_invitations ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.organization_staff_invitations FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.organization_staff_invitations TO service_role;

CREATE OR REPLACE FUNCTION public.create_organization_staff_invitation(
  p_email text,
  p_role text,
  p_expires_hours integer DEFAULT 72
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_actor uuid := public.current_profile_id();
  v_org uuid := public.current_organization_id();
  v_email text := pg_catalog.lower(pg_catalog.btrim(coalesce(p_email,'')));
  v_role text := pg_catalog.lower(pg_catalog.btrim(coalesce(p_role,'')));
  v_token text;
  v_invitation_id uuid;
  v_expires_at timestamptz;
  v_existing public.profiles%ROWTYPE;
  v_existing_count integer := 0;
  v_existing_profile_id uuid;
BEGIN
  IF auth.uid() IS NULL OR v_actor IS NULL OR v_org IS NULL OR NOT public.can_manage_user_roles() THEN
    RAISE EXCEPTION USING ERRCODE='42501', MESSAGE='admin role required to invite organization staff';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.organizations o WHERE o.id=v_org AND o.is_active
  ) THEN
    RAISE EXCEPTION USING ERRCODE='42501', MESSAGE='the active organization is required to invite staff';
  END IF;
  IF v_email !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'
     OR pg_catalog.length(v_email)>254 THEN
    RAISE EXCEPTION USING ERRCODE='22023', MESSAGE='invited email is invalid';
  END IF;
  IF v_role NOT IN ('manager','staff','accountant','customer_manager') THEN
    RAISE EXCEPTION USING ERRCODE='22023', MESSAGE='staff invitation role is not allowed';
  END IF;
  IF p_expires_hours IS NULL OR p_expires_hours<1 OR p_expires_hours>168 THEN
    RAISE EXCEPTION USING ERRCODE='22023', MESSAGE='invitation expiry must be between 1 and 168 hours';
  END IF;

  -- Synchronize invitation creation with ensure_profile for the same normalized email.
  -- If a customer or employee account was already provisioned, do not convert it.
  PERFORM pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('aghbari:profile-email:' || v_email,0)
  );

  WITH expired AS (
    UPDATE public.organization_staff_invitations
       SET status='expired',updated_at=pg_catalog.now()
     WHERE organization_id=v_org AND invited_email=v_email
       AND status='pending' AND expires_at<=pg_catalog.now()
     RETURNING id,invited_email
  )
  INSERT INTO public.audit_logs(
    organization_id,actor_id,action,entity_type,entity_id,old_value,new_value,created_at
  )
  SELECT v_org,v_actor,'organization_staff_invitation.expired',
         'organization_staff_invitation',expired.id,
         pg_catalog.jsonb_build_object('status','pending'),
         pg_catalog.jsonb_build_object('status','expired','email',expired.invited_email),
         pg_catalog.now()
    FROM expired;

  IF EXISTS (
    SELECT 1 FROM public.organization_staff_invitations i
     WHERE i.invited_email=v_email AND i.status='pending' AND i.expires_at>pg_catalog.now()
  ) THEN
    RAISE EXCEPTION USING ERRCODE='23505', MESSAGE='an active staff invitation already exists for this email';
  END IF;
  SELECT pg_catalog.count(*) INTO v_existing_count
    FROM public.profiles p
   WHERE pg_catalog.lower(pg_catalog.btrim(coalesce(p.email,'')))=v_email;
  IF v_existing_count>1 THEN
    RAISE EXCEPTION USING ERRCODE='23505', MESSAGE='multiple profiles already use this email; resolve the identity before inviting';
  ELSIF v_existing_count=1 THEN
    SELECT p.* INTO v_existing
      FROM public.profiles p
     WHERE pg_catalog.lower(pg_catalog.btrim(coalesce(p.email,'')))=v_email
     FOR UPDATE;
    IF v_existing.organization_id IS DISTINCT FROM v_org OR NOT v_existing.is_active THEN
      RAISE EXCEPTION USING ERRCODE='42501', MESSAGE='the existing profile belongs to another or inactive organization';
    END IF;
    IF EXISTS(SELECT 1 FROM public.user_roles r WHERE r.profile_id=v_existing.id)
       OR EXISTS(SELECT 1 FROM public.customers c WHERE c.profile_id=v_existing.id)
       OR EXISTS(
         SELECT 1 FROM public.customer_company_memberships m
          WHERE m.profile_id=v_existing.id AND m.status='active'
       ) THEN
      RAISE EXCEPTION USING ERRCODE='23505', MESSAGE='this email already belongs to a customer or a role-bearing profile; manage the existing account instead';
    END IF;
    IF v_existing.auth_user_id IS NOT NULL AND NOT EXISTS(
      SELECT 1 FROM auth.users u
       WHERE u.id=v_existing.auth_user_id
         AND pg_catalog.lower(pg_catalog.btrim(coalesce(u.email,'')))=v_email
    ) THEN
      RAISE EXCEPTION USING ERRCODE='42501', MESSAGE='the existing auth identity does not match the invited email';
    END IF;
    v_existing_profile_id := v_existing.id;
  END IF;

  v_token := pg_catalog.encode(public.gen_random_bytes(32),'hex');
  v_expires_at := pg_catalog.now() + pg_catalog.make_interval(hours=>p_expires_hours);
  INSERT INTO public.organization_staff_invitations(
    organization_id,invited_email,invited_role,token_hash,
    invited_by_profile_id,profile_id,expires_at
  )
  VALUES(
    v_org,v_email,v_role,
    pg_catalog.encode(public.digest(v_token,'sha256'),'hex'),
    v_actor,v_existing_profile_id,v_expires_at
  )
  RETURNING id INTO v_invitation_id;

  INSERT INTO public.audit_logs(
    organization_id,actor_id,action,entity_type,entity_id,new_value,created_at
  )
  VALUES(
    v_org,v_actor,'organization_staff_invitation.created',
    'organization_staff_invitation',v_invitation_id,
    pg_catalog.jsonb_build_object(
      'email',v_email,'role',v_role,'expires_at',v_expires_at
    ),pg_catalog.now()
  );

  RETURN pg_catalog.jsonb_build_object(
    'invitation_id',v_invitation_id,
    'invited_email',v_email,
    'invited_role',v_role,
    'token',v_token,
    'expires_at',v_expires_at
  );
END;
$function$;

CREATE OR REPLACE FUNCTION public.list_organization_staff_invitations()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_org uuid := public.current_organization_id();
  v_result jsonb;
BEGIN
  IF auth.uid() IS NULL OR public.current_profile_id() IS NULL
     OR v_org IS NULL OR NOT public.can_manage_user_roles() THEN
    RAISE EXCEPTION USING ERRCODE='42501', MESSAGE='admin role required to list staff invitations';
  END IF;

  SELECT coalesce(
    pg_catalog.jsonb_agg(
      pg_catalog.jsonb_build_object(
        'invitation_id',q.id,
        'invited_email',q.invited_email,
        'invited_role',q.invited_role,
        'status',CASE WHEN q.status='pending' AND q.expires_at<=pg_catalog.now()
                      THEN 'expired' ELSE q.status END,
        'expires_at',q.expires_at,
        'created_at',q.created_at,
        'accepted_at',q.accepted_at,
        'account_created',q.profile_id IS NOT NULL,
        'account_linked',q.auth_user_id IS NOT NULL
      ) ORDER BY q.created_at DESC
    ),
    '[]'::jsonb
  )
  INTO v_result
  FROM (
    SELECT i.*,p.auth_user_id
      FROM public.organization_staff_invitations i
      LEFT JOIN public.profiles p ON p.id=i.profile_id
     WHERE i.organization_id=v_org
     ORDER BY i.created_at DESC
     LIMIT 100
  ) q;

  RETURN v_result;
END;
$function$;

CREATE OR REPLACE FUNCTION public.revoke_organization_staff_invitation(p_invitation_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_actor uuid := public.current_profile_id();
  v_org uuid := public.current_organization_id();
  v_invitation public.organization_staff_invitations%ROWTYPE;
  v_next_status text;
BEGIN
  IF auth.uid() IS NULL OR v_actor IS NULL OR v_org IS NULL OR NOT public.can_manage_user_roles() THEN
    RAISE EXCEPTION USING ERRCODE='42501', MESSAGE='admin role required to revoke staff invitations';
  END IF;
  IF p_invitation_id IS NULL THEN
    RAISE EXCEPTION USING ERRCODE='22023', MESSAGE='invitation id is required';
  END IF;

  SELECT i.* INTO v_invitation
    FROM public.organization_staff_invitations i
   WHERE i.id=p_invitation_id AND i.organization_id=v_org
   FOR UPDATE;
  IF NOT FOUND OR v_invitation.status<>'pending' THEN
    RAISE EXCEPTION USING ERRCODE='42501', MESSAGE='invitation is not pending or does not belong to the active organization';
  END IF;

  v_next_status := CASE WHEN v_invitation.expires_at<=pg_catalog.now() THEN 'expired' ELSE 'revoked' END;
  UPDATE public.organization_staff_invitations
     SET status=v_next_status,
         revoked_at=CASE WHEN v_next_status='revoked' THEN pg_catalog.now() ELSE NULL END,
         updated_at=pg_catalog.now()
   WHERE id=v_invitation.id AND organization_id=v_org AND status='pending';

  INSERT INTO public.audit_logs(
    organization_id,actor_id,action,entity_type,entity_id,old_value,new_value,created_at
  )
  VALUES(
    v_org,v_actor,
    CASE WHEN v_next_status='expired'
         THEN 'organization_staff_invitation.expired'
         ELSE 'organization_staff_invitation.revoked' END,
    'organization_staff_invitation',v_invitation.id,
    pg_catalog.jsonb_build_object('status','pending'),
    pg_catalog.jsonb_build_object('status',v_next_status,'email',v_invitation.invited_email),
    pg_catalog.now()
  );
  RETURN true;
END;
$function$;

CREATE OR REPLACE FUNCTION public.accept_organization_staff_invitation(p_token text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_auth_email text;
  v_confirmed_at timestamptz;
  v_profile_id uuid;
  v_profile public.profiles%ROWTYPE;
  v_invitation public.organization_staff_invitations%ROWTYPE;
  v_has_role boolean;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION USING ERRCODE='42501', MESSAGE='sign in with the invited email first';
  END IF;
  IF coalesce(p_token,'') !~ '^[0-9a-fA-F]{64}$' THEN
    RAISE EXCEPTION USING ERRCODE='22023', MESSAGE='staff invitation token is invalid';
  END IF;

  SELECT pg_catalog.lower(pg_catalog.btrim(coalesce(u.email,''))),u.email_confirmed_at
    INTO v_auth_email,v_confirmed_at
    FROM auth.users u
   WHERE u.id=auth.uid();
  IF NOT FOUND OR v_confirmed_at IS NULL THEN
    RAISE EXCEPTION USING ERRCODE='42501', MESSAGE='confirm the invited email before accepting the staff invitation';
  END IF;
  IF v_auth_email !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$' THEN
    RAISE EXCEPTION USING ERRCODE='42501', MESSAGE='the authenticated email is not valid';
  END IF;

  PERFORM pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('aghbari:profile-email:' || v_auth_email,0)
  );

  -- Resolve and lock the exact invitation before profile provisioning. Invalid or
  -- mismatched tokens must not create even a roleless profile or bind an identity.
  SELECT i.* INTO v_invitation
    FROM public.organization_staff_invitations i
   WHERE i.token_hash=pg_catalog.encode(public.digest(pg_catalog.lower(pg_catalog.btrim(p_token)),'sha256'),'hex')
   FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION USING ERRCODE='42501', MESSAGE='staff invitation does not exist';
  END IF;
  IF v_invitation.invited_email<>v_auth_email THEN
    RAISE EXCEPTION USING ERRCODE='42501', MESSAGE='sign in with the exact email address that received this invitation';
  END IF;

  IF v_invitation.status='accepted' THEN
    SELECT p.* INTO v_profile
      FROM public.profiles p
     WHERE p.auth_user_id=auth.uid() AND p.is_active=true
     FOR UPDATE;
    IF NOT FOUND OR pg_catalog.lower(pg_catalog.btrim(coalesce(v_profile.email,'')))<>v_auth_email
       OR v_invitation.accepted_by_profile_id IS DISTINCT FROM v_profile.id
       OR v_invitation.profile_id IS DISTINCT FROM v_profile.id THEN
      RAISE EXCEPTION USING ERRCODE='42501', MESSAGE='accepted invitation replay belongs to a different profile';
    END IF;
    RETURN pg_catalog.jsonb_build_object(
      'invitation_id',v_invitation.id,'profile_id',v_profile.id,
      'email',v_auth_email,'role',v_invitation.invited_role,
      'status','accepted','replayed',true
    );
  END IF;

  IF v_invitation.status<>'pending' OR v_invitation.expires_at<=pg_catalog.now() THEN
    RAISE EXCEPTION USING ERRCODE='42501', MESSAGE='staff invitation is expired, revoked or already used';
  END IF;
  IF NOT EXISTS(
    SELECT 1 FROM public.organizations o
     WHERE o.id=v_invitation.organization_id AND o.is_active
  ) THEN
    RAISE EXCEPTION USING ERRCODE='42501', MESSAGE='the invited organization is no longer active';
  END IF;

  -- ensure_profile recognizes this confirmed, tenant-bound invitation and
  -- deliberately creates a roleless profile until this transaction assigns the role.
  PERFORM public.ensure_profile(NULL);

  SELECT p.* INTO v_profile
    FROM public.profiles p
   WHERE p.auth_user_id=auth.uid() AND p.is_active=true
   FOR UPDATE;
  IF NOT FOUND OR pg_catalog.lower(pg_catalog.btrim(coalesce(v_profile.email,'')))<>v_auth_email THEN
    RAISE EXCEPTION USING ERRCODE='42501', MESSAGE='the active profile does not match the confirmed email';
  END IF;
  v_profile_id := v_profile.id;

  IF v_invitation.profile_id IS DISTINCT FROM v_profile_id
     OR v_profile.organization_id IS DISTINCT FROM v_invitation.organization_id THEN
    RAISE EXCEPTION USING ERRCODE='42501', MESSAGE='the invitation is not bound to this profile and organization';
  END IF;

  SELECT EXISTS(
    SELECT 1 FROM public.user_roles r WHERE r.profile_id=v_profile_id
  ) INTO v_has_role;
  IF v_has_role THEN
    RAISE EXCEPTION USING ERRCODE='42501', MESSAGE='this identity already has a role; customer and staff identities cannot be converted by invitation';
  END IF;
  IF EXISTS(SELECT 1 FROM public.customers c WHERE c.profile_id=v_profile_id)
     OR EXISTS(
       SELECT 1 FROM public.customer_company_memberships m
        WHERE m.profile_id=v_profile_id AND m.status='active'
     ) THEN
    RAISE EXCEPTION USING ERRCODE='42501', MESSAGE='customer-linked identities cannot accept a staff invitation';
  END IF;

  INSERT INTO public.user_roles(profile_id,role)
  VALUES(v_profile_id,v_invitation.invited_role);

  UPDATE public.organization_staff_invitations
     SET status='accepted',
         accepted_by_profile_id=v_profile_id,
         accepted_at=pg_catalog.now(),
         updated_at=pg_catalog.now()
   WHERE id=v_invitation.id AND status='pending';

  INSERT INTO public.audit_logs(
    organization_id,actor_id,action,entity_type,entity_id,old_value,new_value,created_at
  )
  VALUES(
    v_invitation.organization_id,v_profile_id,
    'organization_staff_invitation.accepted',
    'organization_staff_invitation',v_invitation.id,
    pg_catalog.jsonb_build_object('status','pending'),
    pg_catalog.jsonb_build_object(
      'status','accepted','email',v_auth_email,
      'profile_id',v_profile_id,'role',v_invitation.invited_role
    ),pg_catalog.now()
  );

  RETURN pg_catalog.jsonb_build_object(
    'invitation_id',v_invitation.id,
    'profile_id',v_profile_id,
    'email',v_auth_email,
    'role',v_invitation.invited_role,
    'status','accepted',
    'replayed',false
  );
END;
$function$;

-- Extend the existing profile bootstrap rather than creating a parallel auth flow.
-- A pending invitation wins over default customer self-registration, and the email lock
-- serializes invitation creation against profile provisioning.
CREATE OR REPLACE FUNCTION public.ensure_profile(_full_name text DEFAULT NULL)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_email text := pg_catalog.lower(pg_catalog.btrim(coalesce(auth.jwt() ->> 'email','')));
  v_pid uuid;
  v_org uuid;
  v_invitation public.organization_staff_invitations%ROWTYPE;
  v_name text;
  v_roles text[];
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION USING ERRCODE='42501', MESSAGE='not authenticated';
  END IF;

  IF v_email<>'' THEN
    PERFORM pg_catalog.pg_advisory_xact_lock(
      pg_catalog.hashtextextended('aghbari:profile-email:' || v_email,0)
    );
  END IF;

  SELECT p.id INTO v_pid
    FROM public.profiles p
   WHERE p.auth_user_id=v_uid;
  IF v_pid IS NULL THEN
    SELECT i.* INTO v_invitation
      FROM public.organization_staff_invitations i
     WHERE i.invited_email=v_email
       AND i.status='pending'
       AND i.expires_at>pg_catalog.now()
     FOR UPDATE;

    IF FOUND THEN
      IF NOT EXISTS(
        SELECT 1 FROM auth.users u
         WHERE u.id=v_uid
           AND u.email_confirmed_at IS NOT NULL
           AND pg_catalog.lower(pg_catalog.btrim(coalesce(u.email,'')))=v_email
      ) THEN
        RAISE EXCEPTION USING ERRCODE='42501', MESSAGE='confirm the invited email before linking a staff profile';
      END IF;

      SELECT o.id INTO v_org
        FROM public.organizations o
       WHERE o.id=v_invitation.organization_id AND o.is_active;
      IF v_org IS NULL THEN
        RAISE EXCEPTION USING ERRCODE='42501', MESSAGE='the invited organization is no longer active';
      END IF;

      IF v_invitation.profile_id IS NOT NULL THEN
        SELECT p.id INTO v_pid
          FROM public.profiles p
         WHERE p.id=v_invitation.profile_id
           AND p.auth_user_id IS NULL
           AND p.organization_id=v_org
         FOR UPDATE;
        IF NOT FOUND THEN
          RAISE EXCEPTION USING ERRCODE='42501', MESSAGE='the staff invitation is already bound to another identity';
        END IF;
        UPDATE public.profiles
           SET auth_user_id=v_uid,
               full_name=coalesce(nullif(pg_catalog.btrim(_full_name),''),full_name),
               updated_at=pg_catalog.now()
         WHERE id=v_pid;
      ELSE
        INSERT INTO public.profiles(auth_user_id,organization_id,full_name,email)
        VALUES(
          v_uid,v_org,
          coalesce(nullif(pg_catalog.btrim(_full_name),''),nullif(pg_catalog.split_part(v_email,'@',1),''),'موظف'),
          nullif(v_email,'')
        )
        RETURNING id INTO v_pid;
        UPDATE public.organization_staff_invitations
           SET profile_id=v_pid,updated_at=pg_catalog.now()
         WHERE id=v_invitation.id AND status='pending' AND profile_id IS NULL;
        IF NOT FOUND THEN
          RAISE EXCEPTION USING ERRCODE='40001', MESSAGE='the staff invitation changed while the profile was being created';
        END IF;
      END IF;
    ELSE
      -- Preserve the existing pre-provisioned-profile link and ordinary customer signup behavior.
      SELECT p.id INTO v_pid
        FROM public.profiles p
       WHERE pg_catalog.lower(coalesce(p.email,''))=v_email
         AND p.auth_user_id IS NULL
       ORDER BY p.created_at
       LIMIT 1
       FOR UPDATE;
      IF v_pid IS NOT NULL THEN
        UPDATE public.profiles
           SET auth_user_id=v_uid,
               full_name=coalesce(nullif(pg_catalog.btrim(_full_name),''),full_name),
               updated_at=pg_catalog.now()
         WHERE id=v_pid;
      ELSE
        SELECT o.id INTO v_org
          FROM public.organizations o
         WHERE o.is_active
         ORDER BY o.created_at
         LIMIT 1;
        IF v_org IS NULL THEN
          RAISE EXCEPTION USING ERRCODE='P0001', MESSAGE='no active organization is configured';
        END IF;
        INSERT INTO public.profiles(auth_user_id,organization_id,full_name,email)
        VALUES(
          v_uid,v_org,
          coalesce(nullif(pg_catalog.btrim(_full_name),''),nullif(pg_catalog.split_part(v_email,'@',1),''),'مستخدم'),
          nullif(v_email,'')
        )
        RETURNING id INTO v_pid;
        -- New self-service registrations without a live staff invitation remain customers.
        INSERT INTO public.user_roles(profile_id,role)
        VALUES(v_pid,'customer') ON CONFLICT DO NOTHING;
      END IF;
    END IF;
  END IF;

  SELECT p.full_name INTO v_name
    FROM public.profiles p WHERE p.id=v_pid;
  SELECT pg_catalog.array_agg(r.role ORDER BY r.role) INTO v_roles
    FROM public.user_roles r WHERE r.profile_id=v_pid;

  RETURN pg_catalog.jsonb_build_object(
    'profile_id',v_pid,
    'full_name',v_name,
    'email',v_email,
    'roles',coalesce(v_roles,ARRAY[]::text[])
  );
END;
$function$;

REVOKE ALL ON FUNCTION public.create_organization_staff_invitation(text,text,integer) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.create_organization_staff_invitation(text,text,integer) TO authenticated;
REVOKE ALL ON FUNCTION public.list_organization_staff_invitations() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.list_organization_staff_invitations() TO authenticated;
REVOKE ALL ON FUNCTION public.revoke_organization_staff_invitation(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.revoke_organization_staff_invitation(uuid) TO authenticated;
REVOKE ALL ON FUNCTION public.accept_organization_staff_invitation(text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.accept_organization_staff_invitation(text) TO authenticated;
REVOKE ALL ON FUNCTION public.ensure_profile(text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.ensure_profile(text) TO authenticated;

COMMENT ON TABLE public.organization_staff_invitations IS
  'Tenant-bound one-time employee invitation. Raw tokens are returned once and never stored; accepted roles are limited to non-admin staff roles.';
COMMENT ON FUNCTION public.create_organization_staff_invitation(text,text,integer) IS
  'Admin-only tenant-scoped employee invite creation with global email uniqueness, bounded expiry and append-only audit.';
COMMENT ON FUNCTION public.accept_organization_staff_invitation(text) IS
  'Accepts a pending employee invite only for the confirmed Auth email and its roleless profile bound to the invited tenant; exact same-profile replay is safe.';
COMMENT ON FUNCTION public.ensure_profile(text) IS
  'Server-side profile bootstrap; pending employee invitations provision roleless tenant-bound profiles, otherwise existing pre-provision and customer signup behavior is preserved.';

COMMIT;
