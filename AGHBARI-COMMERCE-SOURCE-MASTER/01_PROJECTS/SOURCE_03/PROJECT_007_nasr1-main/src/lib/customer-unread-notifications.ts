import { getCurrentTenantScope, supabase } from "@/lib/supabase";

/**
 * Read the exact unread count for the authenticated customer's own profile.
 * Both tenant identifiers come from the verified current session, never from UI input.
 */
export async function fetchMyUnreadCustomerNotificationCount(): Promise<number> {
  const { organizationId, profileId } = await getCurrentTenantScope();
  const { count, error } = await supabase
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .eq("organization_id", organizationId)
    .eq("profile_id", profileId)
    .eq("is_read", false);

  if (error) throw error;
  if (typeof count !== "number" || !Number.isSafeInteger(count) || count < 0) {
    throw new Error("تعذر التحقق من عدد التنبيهات غير المقروءة.");
  }
  return count;
}
