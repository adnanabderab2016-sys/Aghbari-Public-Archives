-- Restrict the six integration credential rows to live admin/manager sessions.
-- Generic staff retain the existing organization-scoped access to non-secret settings.
CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC, anon, authenticated;
GRANT USAGE ON SCHEMA private TO authenticated;

CREATE OR REPLACE FUNCTION private.can_manage_integration_secrets()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$
  SELECT auth.uid() IS NOT NULL
    AND public.current_profile_id() IS NOT NULL
    AND EXISTS (
      SELECT 1
        FROM public.user_roles AS role_assignment
       WHERE role_assignment.profile_id = public.current_profile_id()
         AND role_assignment.role IN ('admin', 'manager')
    );
$function$;

REVOKE ALL ON FUNCTION private.can_manage_integration_secrets() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.can_manage_integration_secrets() TO authenticated;

DROP POLICY IF EXISTS admin_settings_integration_secret_admin_manager_only
  ON public.admin_settings;

CREATE POLICY admin_settings_integration_secret_admin_manager_only
  ON public.admin_settings
  AS RESTRICTIVE
  FOR ALL
  TO authenticated
  USING (
    key NOT IN (
      'onyx_client_key',
      'onyx_app_key',
      'onyx_token',
      'onyx_private_key',
      'whatsapp_meta_access_token',
      'whatsapp_webhook_verify_token'
    )
    OR private.can_manage_integration_secrets()
  )
  WITH CHECK (
    key NOT IN (
      'onyx_client_key',
      'onyx_app_key',
      'onyx_token',
      'onyx_private_key',
      'whatsapp_meta_access_token',
      'whatsapp_webhook_verify_token'
    )
    OR private.can_manage_integration_secrets()
  );

COMMENT ON FUNCTION private.can_manage_integration_secrets() IS
  'True only for an authenticated live profile assigned admin or manager in its organization; used solely to gate integration credential rows.';

COMMENT ON POLICY admin_settings_integration_secret_admin_manager_only
  ON public.admin_settings IS
  'Restricts direct SELECT/INSERT/UPDATE/DELETE of Onyx/WhatsApp credential keys to live admin and manager sessions, while retaining existing staff access to non-secret settings and tenant isolation.';
