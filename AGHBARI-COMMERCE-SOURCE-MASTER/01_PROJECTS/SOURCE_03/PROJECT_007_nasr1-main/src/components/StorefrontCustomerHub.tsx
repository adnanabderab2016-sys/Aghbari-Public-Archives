import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  Award,
  Building2,
  ClipboardList,
  PackageCheck,
  ShoppingBag,
  ShoppingCart,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import { fetchNotifications, markNotificationRead } from "@/lib/api";
import { fetchMyCustomerAccountProfile, type CustomerAccountProfile } from "@/lib/customer-account-profile";
import { getCurrentTenantScope, supabase } from "@/lib/supabase";
import { fetchMyCustomerServiceCasesPage, type CustomerServicePortalCase } from "@/lib/customer-service-portal";
import { readCustomerReturnHistoryPage, type CustomerReturnHistoryRecord } from "@/lib/customer-returns";
import type { Notification } from "@/lib/types";

type RecentCustomerOrder = {
  id: string;
  order_number: string;
  status: string;
  total_items: number | null;
  created_at: string;
};
const RECENT_ORDER_STATUS_LABELS: Record<string, string> = {
  draft: "مسودة", pending: "بانتظار المراجعة", received: "تم الاستلام",
  reviewing: "قيد المراجعة", returned: "أُعيد للمراجعة",
  needs_customer_amendment: "بانتظار تعديلك", returned_for_adjustment: "أُعيد للتعديل",
  approved: "معتمد", confirmed: "مؤكد", awaiting_customer_payment: "بانتظار إبلاغ السداد",
  preparing: "قيد التجهيز", processing: "قيد التجهيز", prepared: "جاهز للشحن",
  dispatched: "تم الشحن", shipped: "تم الشحن", delivered: "تم التسليم",
  invoiced: "مفوتر", cancelled: "ملغى", rejected: "مرفوض",
};
function parseRecentCustomerOrders(value: unknown): RecentCustomerOrder[] {
  if (!Array.isArray(value)) throw new Error("Invalid customer order response.");
  return value.slice(0, 3).map((entry) => {
    if (typeof entry !== "object" || entry === null || Array.isArray(entry)) throw new Error("Invalid customer order row.");
    const row = entry as Record<string, unknown>;
    const createdAt = row.created_at;
    const timestamp = typeof createdAt === "string" ? Date.parse(createdAt) : NaN;
    if (typeof row.id !== "string" || !row.id.trim() || typeof row.order_number !== "string" || !row.order_number.trim() ||
      typeof row.status !== "string" || !row.status.trim() || typeof createdAt !== "string" || !Number.isFinite(timestamp)) {
      throw new Error("Incomplete customer order row.");
    }
    const totalItems = typeof row.total_items === "number" && Number.isSafeInteger(row.total_items) && row.total_items >= 0 ? row.total_items : null;
    return { id: row.id, order_number: row.order_number, status: row.status, total_items: totalItems, created_at: createdAt };
  });
}
function recentOrderDate(value: string): string {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "التاريخ غير متاح";
  return new Intl.DateTimeFormat("ar-YE", { dateStyle: "medium" }).format(date);
}

type RecentCustomerServiceCase = Pick<CustomerServicePortalCase, "id" | "caseCode" | "subject" | "status" | "updatedAt">;
type RecentCustomerQuote = { id: string; quote_number: string; status: string; created_at: string };
const CUSTOMER_QUOTE_STATUS_LABELS: Record<string, string> = {
  requested: "بانتظار التسعير",
  quoted: "تم التسعير",
  accepted: "مقبول",
  rejected: "مرفوض",
  expired: "منتهي",
};
function parseRecentCustomerQuotes(value: unknown): RecentCustomerQuote[] {
  if (!Array.isArray(value)) throw new Error("Invalid customer quote response.");
  return value.slice(0, 3).map((entry) => {
    if (typeof entry !== "object" || entry === null || Array.isArray(entry)) throw new Error("Invalid customer quote row.");
    const row = entry as Record<string, unknown>;
    const timestamp = typeof row.created_at === "string" ? Date.parse(row.created_at) : NaN;
    if (typeof row.id !== "string" || !row.id.trim() || typeof row.quote_number !== "string" || !row.quote_number.trim() ||
      typeof row.status !== "string" || !row.status.trim() || !Number.isFinite(timestamp)) {
      throw new Error("Incomplete customer quote row.");
    }
    return { id: row.id, quote_number: row.quote_number, status: row.status, created_at: row.created_at as string };
  });
}
type RecentCustomerNotification = Pick<Notification, "id" | "title" | "body" | "is_read" | "created_at">;
function parseRecentCustomerNotifications(value: unknown): RecentCustomerNotification[] {
  if (!Array.isArray(value)) throw new Error("Invalid customer notification response.");
  return value.slice(0, 3).map((entry) => {
    if (typeof entry !== "object" || entry === null || Array.isArray(entry)) throw new Error("Invalid customer notification row.");
    const row = entry as Record<string, unknown>;
    const createdAt = row.created_at;
    if (typeof row.id !== "string" || !row.id.trim() ||
      typeof row.title !== "string" || !row.title.trim() ||
      (row.body !== null && typeof row.body !== "string") ||
      typeof row.is_read !== "boolean" ||
      typeof createdAt !== "string" || !Number.isFinite(Date.parse(createdAt))) {
      throw new Error("Incomplete customer notification row.");
    }
    return {
      id: row.id,
      title: row.title,
      body: typeof row.body === "string" ? row.body.slice(0, 400) : null,
      is_read: row.is_read,
      created_at: createdAt,
    };
  });
}
const CUSTOMER_SERVICE_STATUS_LABELS: Record<CustomerServicePortalCase["status"], string> = {
  open: "مفتوحة",
  in_progress: "قيد المعالجة",
  waiting_customer: "بانتظار ردك",
  resolved: "تم الحل",
  closed: "مغلقة",
};
function customerServiceCaseDate(value: string): string {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "التاريخ غير متاح";
  return new Intl.DateTimeFormat("ar-YE", { dateStyle: "medium" }).format(date);
}
const CUSTOMER_RETURN_STATUS_LABELS: Record<CustomerReturnHistoryRecord["request"]["status"], string> = {
  submitted: "مرسل للمراجعة",
  under_review: "قيد المراجعة",
  approved: "مقبول بانتظار الاستلام",
  rejected: "مرفوض",
  received: "تم استلام المرتجع",
  closed: "مغلق",
  cancelled: "ملغى",
};

type CustomerShortcut = {
  to: string;
  title: string;
  description: string;
  icon: LucideIcon;
};

export type CustomerHomeHubIdentity = {
  profileId: string;
  isStaff: boolean;
  roles: readonly string[];
};

export function shouldShowCustomerHomeHub(user: CustomerHomeHubIdentity | null | undefined): boolean {
  return Boolean(
    user &&
    typeof user.profileId === "string" &&
    user.profileId.trim().length > 0 &&
    user.isStaff === false &&
    Array.isArray(user.roles) &&
    user.roles.includes("customer")
  );
}

const quickActions: readonly CustomerShortcut[] = [
  { to: "/catalog", title: "تصفح الأصناف", description: "الكتالوج والأسعار المخصصة لحسابك", icon: ShoppingBag },
  { to: "/cart", title: "سلة المشتريات", description: "راجع الكميات قبل إرسال الطلب", icon: ShoppingCart },
  { to: "/orders", title: "طلباتي", description: "تابع الاعتماد والتجهيز والتسليم", icon: PackageCheck },
  { to: "/reorder", title: "إعادة الطلب", description: "قوائمك الدورية وقوالب مشترياتك", icon: ClipboardList },
  { to: "/finance", title: "مركزي المالي", description: "المصدر المالي والبيانات المصرح بها", icon: Wallet },
  { to: "/loyalty", title: "محفظة نقاط الولاء", description: "رصيد النقاط والحركات المعتمدة لكل عملة", icon: Award },
  { to: "/company/members", title: "مستخدمو المنشأة", description: "إدارة الأعضاء وفق صلاحيات حسابك", icon: Building2 },
];

export const CUSTOMER_HOME_SECTIONS = [{ title: "اختصارات حساب التاجر", items: quickActions }] as const;
export const CUSTOMER_HOME_SHORTCUTS: readonly CustomerShortcut[] = quickActions;

const ACCOUNT_STATUS_LABELS: Record<CustomerAccountProfile["status"], string> = {
  pending: "الحساب قيد المراجعة",
  approved: "الحساب معتمد",
  rejected: "طلب الحساب مرفوض",
  frozen: "الحساب مجمّد",
  blocked: "الحساب محظور",
  archived: "الحساب مؤرشف",
};

function formatAccountUpdatedAt(value: string): string {
  try {
    return new Intl.DateTimeFormat("ar-YE", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(value));
  } catch {
    return "التاريخ غير متاح";
  }
}

export function StorefrontCustomerHub() {
  const { user, sessionRevision } = useAuth();
  const profileId = user?.profileId ?? "";
  const roleKey = Array.isArray(user?.roles) ? [...user.roles].sort().join("|") : "";
  const [profile, setProfile] = useState<CustomerAccountProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryCount, setRetryCount] = useState(0);
  const [recentOrders, setRecentOrders] = useState<RecentCustomerOrder[]>([]);
  const [recentOrdersLoading, setRecentOrdersLoading] = useState(true);
  const [recentOrdersError, setRecentOrdersError] = useState("");
  const [recentOrdersRetry, setRecentOrdersRetry] = useState(0);
  const [recentServiceCases, setRecentServiceCases] = useState<RecentCustomerServiceCase[]>([]);
  const [serviceCasesLoading, setServiceCasesLoading] = useState(true);
  const [serviceCasesError, setServiceCasesError] = useState("");
  const [serviceCasesRetry, setServiceCasesRetry] = useState(0);
  const [recentQuotes, setRecentQuotes] = useState<RecentCustomerQuote[]>([]);
  const [quotesLoading, setQuotesLoading] = useState(true);
  const [quotesError, setQuotesError] = useState("");
  const [quotesRetry, setQuotesRetry] = useState(0);
  const [recentReturns, setRecentReturns] = useState<CustomerReturnHistoryRecord[]>([]);
  const [returnsTotalCount, setReturnsTotalCount] = useState<number | null>(null);
  const [returnsLoading, setReturnsLoading] = useState(true);
  const [returnsError, setReturnsError] = useState("");
  const [returnsRetry, setReturnsRetry] = useState(0);
  const [recentNotifications, setRecentNotifications] = useState<RecentCustomerNotification[]>([]);
  const [notificationsLoading, setNotificationsLoading] = useState(true);
  const [notificationsError, setNotificationsError] = useState("");
  const [notificationsRetry, setNotificationsRetry] = useState(0);
  const [notificationActionId, setNotificationActionId] = useState<string | null>(null);
  const [notificationActionError, setNotificationActionError] = useState("");

  useEffect(() => {
    if (!shouldShowCustomerHomeHub(user)) {
      setProfile(null);
      setLoading(false);
      setError("");
      return;
    }

    let active = true;
    setProfile(null);
    setLoading(true);
    setError("");

    void fetchMyCustomerAccountProfile()
      .then((value) => {
        if (active) setProfile(value);
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(cause instanceof Error ? cause.message : "تعذر التحقق من الملف التجاري.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [profileId, roleKey, sessionRevision, retryCount, user?.isStaff]);

  useEffect(() => {
    if (!shouldShowCustomerHomeHub(user)) {
      setRecentOrders([]);
      setRecentOrdersLoading(false);
      setRecentOrdersError("");
      return;
    }
    let active = true;
    setRecentOrders([]);
    setRecentOrdersLoading(true);
    setRecentOrdersError("");
    void (async () => {
      try {
        // Verified customer session + RLS determine ownership; no customer/org id comes from the browser.
        const { data, error: queryError } = await supabase
          .from("orders")
          .select("id,order_number,status,total_items,created_at")
          .order("created_at", { ascending: false })
          .order("id", { ascending: false })
          .limit(3);
        if (queryError) throw queryError;
        const projected = parseRecentCustomerOrders(data);
        if (active) setRecentOrders(projected);
      } catch {
        if (active) {
          setRecentOrders([]);
          setRecentOrdersError("تعذر تحميل آخر الطلبات.");
        }
      } finally {
        if (active) setRecentOrdersLoading(false);
      }
    })();
    return () => { active = false; };
  }, [profileId, roleKey, sessionRevision, recentOrdersRetry, user?.isStaff]);

  useEffect(() => {
    if (!shouldShowCustomerHomeHub(user)) {
      setRecentServiceCases([]);
      setServiceCasesLoading(false);
      setServiceCasesError("");
      return;
    }
    let active = true;
    setRecentServiceCases([]);
    setServiceCasesLoading(true);
    setServiceCasesError("");
    void fetchMyCustomerServiceCasesPage({ limit: 3 })
      .then((page) => {
        if (!active) return;
        setRecentServiceCases(page.cases.slice(0, 3).map(({ id, caseCode, subject, status, updatedAt }) => ({
          id, caseCode, subject, status, updatedAt,
        })));
      })
      .catch(() => {
        if (active) {
          setRecentServiceCases([]);
          setServiceCasesError("تعذر تحميل حالات خدمة العملاء.");
        }
      })
      .finally(() => {
        if (active) setServiceCasesLoading(false);
      });
    return () => { active = false; };
  }, [profileId, roleKey, sessionRevision, serviceCasesRetry, user?.isStaff]);

  useEffect(() => {
    if (!shouldShowCustomerHomeHub(user)) {
      setRecentQuotes([]);
      setQuotesLoading(false);
      setQuotesError("");
      return;
    }
    let active = true;
    setRecentQuotes([]);
    setQuotesLoading(true);
    setQuotesError("");
    void (async () => {
      try {
        // The current authenticated tenant scope and RLS own quote visibility; never accept an organization/customer id from the UI.
        const { organizationId } = await getCurrentTenantScope();
        const { data, error: queryError } = await supabase
          .from("sales_quotes")
          .select("id,quote_number,status,created_at")
          .eq("organization_id", organizationId)
          .order("created_at", { ascending: false })
          .order("id", { ascending: false })
          .limit(3);
        if (queryError) throw queryError;
        const projected = parseRecentCustomerQuotes(data);
        if (active) setRecentQuotes(projected);
      } catch {
        if (active) {
          setRecentQuotes([]);
          setQuotesError("تعذر تحميل آخر عروض الأسعار.");
        }
      } finally {
        if (active) setQuotesLoading(false);
      }
    })();
    return () => { active = false; };
  }, [profileId, roleKey, sessionRevision, quotesRetry, user?.isStaff]);

  useEffect(() => {
    if (!shouldShowCustomerHomeHub(user)) {
      setRecentReturns([]);
      setReturnsTotalCount(null);
      setReturnsLoading(false);
      setReturnsError("");
      return;
    }
    let active = true;
    setRecentReturns([]);
    setReturnsTotalCount(null);
    setReturnsLoading(true);
    setReturnsError("");
    void (async () => {
      try {
        // Use the existing customer-scoped read RPC; no customer or organization id is accepted from the UI.
        const { data, error: rpcError } = await supabase.rpc("list_my_customer_return_history", {
          p_after_created_at: null,
          p_after_id: null,
          p_limit: 3,
          p_search: null,
          p_status: null,
        });
        if (rpcError) throw rpcError;
        const page = readCustomerReturnHistoryPage(data);
        if (active) {
          setRecentReturns(page.requests.slice(0, 3));
          setReturnsTotalCount(page.total_count);
        }
      } catch {
        if (active) {
          setRecentReturns([]);
          setReturnsError("تعذر تحميل آخر طلبات الإرجاع.");
        }
      } finally {
        if (active) setReturnsLoading(false);
      }
    })();
    return () => { active = false; };
  }, [profileId, roleKey, sessionRevision, returnsRetry, user?.isStaff]);

  useEffect(() => {
    if (!shouldShowCustomerHomeHub(user)) {
      setRecentNotifications([]);
      setNotificationsLoading(false);
      setNotificationsError("");
      return;
    }
    let active = true;
    setRecentNotifications([]);
    setNotificationsLoading(true);
    setNotificationsError("");
    void fetchNotifications()
      .then((rows) => {
        if (active) setRecentNotifications(parseRecentCustomerNotifications(rows));
      })
      .catch(() => {
        if (active) {
          setRecentNotifications([]);
          setNotificationsError("تعذر تحميل آخر التنبيهات.");
        }
      })
      .finally(() => {
        if (active) setNotificationsLoading(false);
      });
    return () => { active = false; };
  }, [profileId, roleKey, sessionRevision, notificationsRetry, user?.isStaff]);

  const authenticatedCustomer = user;
  if (!authenticatedCustomer || !shouldShowCustomerHomeHub(authenticatedCustomer)) return null;

  async function markCustomerNotificationAsRead(notificationId: string) {
    if (notificationActionId) return;
    setNotificationActionId(notificationId);
    setNotificationActionError("");
    try {
      await markNotificationRead(notificationId);
      setRecentNotifications((current) => current.map((notification) =>
        notification.id === notificationId ? { ...notification, is_read: true } : notification
      ));
    } catch {
      setNotificationActionError("تعذر تأكيد قراءة التنبيه. لم تتغير حالته؛ أعد المحاولة من مركز التنبيهات.");
    } finally {
      setNotificationActionId(null);
    }
  }

  const businessName = profile?.business_name.trim() || authenticatedCustomer.name.trim() || "حسابك التجاري";
  const statusLabel = profile ? ACCOUNT_STATUS_LABELS[profile.status] : null;
  const updatedAt = profile ? formatAccountUpdatedAt(profile.updated_at) : null;

  return (
    <section
      aria-labelledby="sf-customer-hub-title"
      data-testid="storefront-customer-hub"
      style={{
        margin: "0 0 18px",
        padding: "18px",
        border: "1px solid #dce9e8",
        borderRadius: 18,
        background: "linear-gradient(145deg, #ffffff 0%, #f3faf7 100%)",
      }}
    >
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", flexWrap: "wrap", gap: 14 }}>
        <div style={{ minWidth: 0 }}>
          <span style={{ color: "#087f8d", fontSize: 11, fontWeight: 900 }}>مساحة التاجر في إنجاز</span>
          <h2 id="sf-customer-hub-title" style={{ margin: "5px 0 4px", color: "#173b3e", fontSize: 20, fontWeight: 900 }}>
            مرحباً، {businessName}
          </h2>
          <p style={{ margin: 0, color: "#61777a", fontSize: 12, lineHeight: 1.8 }}>
            مشترياتك وطلباتك وخدمات منشأتك في مكان واحد.
          </p>
        </div>

        <div
          data-testid="customer-account-status"
          aria-live="polite"
          style={{
            display: "grid",
            gap: 5,
            minWidth: 190,
            padding: "10px 13px",
            border: "1px solid #dce9e8",
            borderRadius: 12,
            background: "#ffffff",
          }}
        >
          <span style={{ color: "#718487", fontSize: 10, fontWeight: 800 }}>حالة الحساب التجاري</span>
          {loading ? (
            <span role="status" style={{ color: "#42666b", fontSize: 12 }}>جار التحقق من الحساب...</span>
          ) : error ? (
            <>
              <span role="alert" style={{ color: "#8a6721", fontSize: 12 }}>تعذر التحقق من الحالة</span>
              <button
                type="button"
                onClick={() => setRetryCount((current) => current + 1)}
                style={{ justifySelf: "start", padding: 0, border: 0, background: "transparent", color: "#087f8d", fontSize: 11, fontWeight: 800, cursor: "pointer" }}
              >
                إعادة المحاولة
              </button>
            </>
          ) : (
            <strong style={{ color: profile?.status === "approved" ? "#17684d" : "#8a6721", fontSize: 13 }}>
              {statusLabel ?? "الحالة غير متاحة"}
            </strong>
          )}
          {profile ? (
            <small style={{ color: "#718487", fontSize: 10 }}>
              آخر تحديث: {updatedAt}
            </small>
          ) : null}
        </div>
      </div>

      <nav aria-label="اختصارات حساب التاجر" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 165px), 1fr))", gap: 9, marginTop: 16 }}>
        {quickActions.map(({ to, title, description, icon: Icon }) => (
          <Link
            key={to}
            to={to as never}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 9,
              minWidth: 0,
              minHeight: 58,
              padding: "10px 11px",
              border: "1px solid #e1ecea",
              borderRadius: 12,
              background: "#ffffff",
              color: "#17484d",
              textDecoration: "none",
            }}
          >
            <span aria-hidden="true" style={{ width: 32, height: 32, flex: "0 0 32px", display: "grid", placeItems: "center", borderRadius: 9, background: "#e8f4f1", color: "#087f8d" }}>
              <Icon size={17} />
            </span>
            <span style={{ display: "grid", gap: 2, minWidth: 0 }}>
              <strong style={{ fontSize: 12, lineHeight: 1.5 }}>{title}</strong>
              <small style={{ color: "#718487", fontSize: 10, lineHeight: 1.5 }}>{description}</small>
            </span>
          </Link>
        ))}
      </nav>
      <section aria-labelledby="sf-customer-recent-orders-title" data-testid="customer-recent-orders"
        style={{ marginTop: 14, padding: 14, border: "1px solid #e1ecea", borderRadius: 14, background: "#ffffff" }}>
        <header style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap", marginBottom: 10 }}>
          <div>
            <h3 id="sf-customer-recent-orders-title" style={{ margin: 0, color: "#173b3e", fontSize: 15, fontWeight: 900 }}>آخر الطلبات</h3>
            <p style={{ margin: "3px 0 0", color: "#718487", fontSize: 11 }}>أحدث ثلاثة طلبات مسجلة على حسابك التجاري</p>
          </div>
          <Link to="/orders" style={{ color: "#087f8d", fontSize: 12, fontWeight: 850, textDecoration: "none" }}>عرض كل الطلبات</Link>
        </header>
        {recentOrdersLoading ? (
          <p role="status" style={{ margin: 0, padding: 10, color: "#61777a", fontSize: 12 }}>جار تحميل آخر الطلبات...</p>
        ) : recentOrdersError ? (
          <div role="alert" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap", padding: 10, borderRadius: 10, background: "#fff8e8", color: "#7b5d20" }}>
            <span style={{ fontSize: 12 }}>{recentOrdersError}</span>
            <button type="button" onClick={() => setRecentOrdersRetry((current) => current + 1)}
              style={{ border: 0, background: "transparent", color: "#087f8d", fontSize: 12, fontWeight: 850, cursor: "pointer" }}>إعادة تحميل الطلبات</button>
          </div>
        ) : recentOrders.length === 0 ? (
          <div style={{ padding: "10px 2px", color: "#61777a", fontSize: 12 }}>
            <p style={{ margin: "0 0 8px" }}>لا توجد طلبات سابقة على هذا الحساب.</p>
            <Link to="/catalog" style={{ color: "#087f8d", fontWeight: 850, textDecoration: "none" }}>ابدأ التسوق من الكتالوج</Link>
          </div>
        ) : (
          <div style={{ display: "grid", gap: 8 }}>
            {recentOrders.map((order) => (
              <Link key={order.id} to={("/orders/" + encodeURIComponent(order.id)) as never}
                aria-label={"فتح الطلب " + order.order_number}
                style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) auto", alignItems: "center", gap: 8, padding: "10px 11px",
                  border: "1px solid #e8efee", borderRadius: 10, color: "#17484d", textDecoration: "none", minWidth: 0 }}>
                <span style={{ minWidth: 0, display: "grid", gap: 3 }}>
                  <strong style={{ fontSize: 12 }}>طلب رقم {order.order_number}</strong>
                  <small style={{ color: "#718487", fontSize: 10 }}>
                    {recentOrderDate(order.created_at)} · {order.total_items === null ? "عدد الأصناف غير متاح" : order.total_items.toLocaleString("ar-YE") + " صنف"}
                  </small>
                </span>
                <strong style={{ color: "#087f8d", fontSize: 11, whiteSpace: "nowrap" }}>{RECENT_ORDER_STATUS_LABELS[order.status] ?? "الحالة قيد التحديث"}</strong>
              </Link>
            ))}
          </div>
        )}
      </section>
      <section aria-labelledby="sf-customer-service-cases-title" data-testid="customer-service-cases"
        style={{ marginTop: 12, padding: 14, border: "1px solid #e1ecea", borderRadius: 14, background: "#ffffff" }}>
        <header style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap", marginBottom: 10 }}>
          <div>
            <h3 id="sf-customer-service-cases-title" style={{ margin: 0, color: "#173b3e", fontSize: 15, fontWeight: 900 }}>حالات خدمة العملاء</h3>
            <p style={{ margin: "3px 0 0", color: "#718487", fontSize: 11 }}>تابع الاستفسارات وطلبات الخدمة مع فريق الأغبري</p>
          </div>
          <Link to="/service-cases" style={{ color: "#087f8d", fontSize: 12, fontWeight: 850, textDecoration: "none" }}>عرض كل الحالات</Link>
        </header>
        {serviceCasesLoading ? (
          <p role="status" style={{ margin: 0, padding: 10, color: "#61777a", fontSize: 12 }}>جار تحميل حالات الخدمة...</p>
        ) : serviceCasesError ? (
          <div role="alert" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap", padding: 10, borderRadius: 10, background: "#fff8e8", color: "#7b5d20" }}>
            <span style={{ fontSize: 12 }}>{serviceCasesError}</span>
            <button type="button" onClick={() => setServiceCasesRetry((current) => current + 1)}
              style={{ border: 0, background: "transparent", color: "#087f8d", fontSize: 12, fontWeight: 850, cursor: "pointer" }}>إعادة تحميل الحالات</button>
          </div>
        ) : recentServiceCases.length === 0 ? (
          <div style={{ padding: "10px 2px", color: "#61777a", fontSize: 12 }}>
            <p style={{ margin: "0 0 8px" }}>لا توجد حالات خدمة مسجلة على هذا الحساب.</p>
            <Link to="/service-cases" style={{ color: "#087f8d", fontWeight: 850, textDecoration: "none" }}>فتح طلب خدمة جديد</Link>
          </div>
        ) : (
          <div style={{ display: "grid", gap: 8 }}>
            {recentServiceCases.map((item) => (
              <Link key={item.id} to="/service-cases" search={{ caseCode: item.caseCode } as never}
                aria-label={"فتح حالة الخدمة " + item.caseCode}
                style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) auto", alignItems: "center", gap: 8, padding: "10px 11px",
                  border: "1px solid #e8efee", borderRadius: 10, color: "#17484d", textDecoration: "none", minWidth: 0 }}>
                <span style={{ minWidth: 0, display: "grid", gap: 3 }}>
                  <strong style={{ fontSize: 12 }}>{item.caseCode} · {item.subject}</strong>
                  <small style={{ color: "#718487", fontSize: 10 }}>آخر تحديث: {customerServiceCaseDate(item.updatedAt)}</small>
                </span>
                <strong style={{ color: item.status === "waiting_customer" ? "#9a5a12" : "#087f8d", fontSize: 11, whiteSpace: "nowrap" }}>
                  {CUSTOMER_SERVICE_STATUS_LABELS[item.status]}
                </strong>
              </Link>
            ))}
          </div>
        )}
      </section>
      <section aria-labelledby="sf-customer-recent-quotes-title" data-testid="customer-recent-quotes"
        style={{ marginTop: 12, padding: 14, border: "1px solid #e1ecea", borderRadius: 14, background: "#ffffff" }}>
        <header style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap", marginBottom: 10 }}>
          <div>
            <h3 id="sf-customer-recent-quotes-title" style={{ margin: 0, color: "#173b3e", fontSize: 15, fontWeight: 900 }}>آخر عروض الأسعار</h3>
            <p style={{ margin: "3px 0 0", color: "#718487", fontSize: 11 }}>طلبات التسعير التجارية وتحديثاتها الأخيرة</p>
          </div>
          <Link to="/quotes" style={{ color: "#087f8d", fontSize: 12, fontWeight: 850, textDecoration: "none" }}>عرض كل العروض</Link>
        </header>
        {quotesLoading ? (
          <p role="status" style={{ margin: 0, padding: 10, color: "#61777a", fontSize: 12 }}>جار تحميل عروض الأسعار...</p>
        ) : quotesError ? (
          <div role="alert" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap", padding: 10, borderRadius: 10, background: "#fff8e8", color: "#7b5d20" }}>
            <span style={{ fontSize: 12 }}>{quotesError}</span>
            <button type="button" onClick={() => setQuotesRetry((current) => current + 1)}
              style={{ border: 0, background: "transparent", color: "#087f8d", fontSize: 12, fontWeight: 850, cursor: "pointer" }}>إعادة تحميل العروض</button>
          </div>
        ) : recentQuotes.length === 0 ? (
          <div style={{ padding: "10px 2px", color: "#61777a", fontSize: 12 }}>
            <p style={{ margin: "0 0 8px" }}>لا توجد عروض أسعار سابقة على هذا الحساب.</p>
            <Link to="/quotes" style={{ color: "#087f8d", fontWeight: 850, textDecoration: "none" }}>اطلب عرض سعر تجاري</Link>
          </div>
        ) : (
          <div style={{ display: "grid", gap: 8 }}>
            {recentQuotes.map((quote) => (
              <article key={quote.id}
                aria-label={"ملخص عرض السعر " + quote.quote_number}
                style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) auto", alignItems: "center", gap: 8, padding: "10px 11px",
                  border: "1px solid #e8efee", borderRadius: 10, color: "#17484d", minWidth: 0 }}>
                <span style={{ minWidth: 0, display: "grid", gap: 3 }}>
                  <strong style={{ fontSize: 12 }}>عرض رقم {quote.quote_number}</strong>
                  <small style={{ color: "#718487", fontSize: 10 }}>تاريخ الطلب: {customerServiceCaseDate(quote.created_at)}</small>
                </span>
                <strong style={{ color: quote.status === "quoted" ? "#17684d" : "#087f8d", fontSize: 11, whiteSpace: "nowrap" }}>
                  {CUSTOMER_QUOTE_STATUS_LABELS[quote.status] ?? "الحالة قيد التحديث"}
                </strong>
              </article>
            ))}
          </div>
        )}
      </section>
      <section aria-labelledby="sf-customer-recent-returns-title" data-testid="customer-recent-returns"
        style={{ marginTop: 12, padding: 14, border: "1px solid #e1ecea", borderRadius: 14, background: "#ffffff" }}>
        <header style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap", marginBottom: 10 }}>
          <div>
            <h3 id="sf-customer-recent-returns-title" style={{ margin: 0, color: "#173b3e", fontSize: 15, fontWeight: 900 }}>آخر طلبات الإرجاع</h3>
            <p style={{ margin: "3px 0 0", color: "#718487", fontSize: 11 }}>{returnsTotalCount === null ? "متابعة طلبات الإرجاع المرتبطة بطلبات حسابك" : "إجمالي طلبات الإرجاع المسجلة: " + returnsTotalCount.toLocaleString("ar-YE")}</p>
          </div>
          <Link to="/returns" style={{ color: "#087f8d", fontSize: 12, fontWeight: 850, textDecoration: "none" }}>عرض سجل المرتجعات</Link>
        </header>
        {returnsLoading ? (
          <p role="status" style={{ margin: 0, padding: 10, color: "#61777a", fontSize: 12 }}>جار تحميل طلبات الإرجاع...</p>
        ) : returnsError ? (
          <div role="alert" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap", padding: 10, borderRadius: 10, background: "#fff8e8", color: "#7b5d20" }}>
            <span style={{ fontSize: 12 }}>{returnsError}</span>
            <button type="button" onClick={() => setReturnsRetry((current) => current + 1)}
              style={{ border: 0, background: "transparent", color: "#087f8d", fontSize: 12, fontWeight: 850, cursor: "pointer" }}>إعادة تحميل المرتجعات</button>
          </div>
        ) : recentReturns.length === 0 ? (
          <div style={{ padding: "10px 2px", color: "#61777a", fontSize: 12 }}>
            <p style={{ margin: "0 0 8px" }}>لا توجد طلبات إرجاع مسجلة على هذا الحساب.</p>
            <Link to="/returns" style={{ color: "#087f8d", fontWeight: 850, textDecoration: "none" }}>فتح سجل المرتجعات</Link>
          </div>
        ) : (
          <div style={{ display: "grid", gap: 8 }}>
            {recentReturns.map((record) => (
              <article key={record.request.id} aria-label={"ملخص طلب الإرجاع " + record.request.request_number}
                style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) auto", alignItems: "center", gap: 8, padding: "10px 11px",
                  border: "1px solid #e8efee", borderRadius: 10, color: "#17484d", minWidth: 0 }}>
                <span style={{ minWidth: 0, display: "grid", gap: 3 }}>
                  <strong style={{ fontSize: 12 }}>إرجاع {record.request.request_number}</strong>
                  <small style={{ color: "#718487", fontSize: 10 }}>الطلب {record.order_number} · {customerServiceCaseDate(record.request.created_at)}</small>
                </span>
                <span style={{ display: "grid", justifyItems: "end", gap: 5 }}>
                  <strong style={{ color: record.request.status === "under_review" ? "#9a5a12" : "#087f8d", fontSize: 11, whiteSpace: "nowrap" }}>
                    {CUSTOMER_RETURN_STATUS_LABELS[record.request.status]}
                  </strong>
                  <Link to="/orders/$id" params={{ id: record.order_id }} aria-label={"فتح الطلب الأصلي " + record.order_number}
                    style={{ color: "#087f8d", fontSize: 10, fontWeight: 800, textDecoration: "none", whiteSpace: "nowrap" }}>
                    الطلب الأصلي
                  </Link>
                </span>
              </article>
            ))}
          </div>
        )}
      </section>
      <section aria-labelledby="sf-customer-recent-notifications-title" data-testid="customer-recent-notifications"
        style={{ marginTop: 12, padding: 14, border: "1px solid #e1ecea", borderRadius: 14, background: "#ffffff" }}>
        <header style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap", marginBottom: 10 }}>
          <div>
            <h3 id="sf-customer-recent-notifications-title" style={{ margin: 0, color: "#173b3e", fontSize: 15, fontWeight: 900 }}>آخر التنبيهات</h3>
            <p style={{ margin: "3px 0 0", color: "#718487", fontSize: 11 }}>تحديثات موجهة إلى ملف حسابك الحالي</p>
          </div>
          <Link to="/notifications" style={{ color: "#087f8d", fontSize: 12, fontWeight: 850, textDecoration: "none" }}>عرض كل التنبيهات</Link>
        </header>
        {notificationsLoading ? (
          <p role="status" style={{ margin: 0, padding: 10, color: "#61777a", fontSize: 12 }}>جار تحميل التنبيهات...</p>
        ) : notificationsError ? (
          <div role="alert" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap", padding: 10, borderRadius: 10, background: "#fff8e8", color: "#7b5d20" }}>
            <span style={{ fontSize: 12 }}>{notificationsError}</span>
            <button type="button" onClick={() => setNotificationsRetry((current) => current + 1)}
              style={{ border: 0, background: "transparent", color: "#087f8d", fontSize: 12, fontWeight: 850, cursor: "pointer" }}>إعادة تحميل التنبيهات</button>
          </div>
        ) : recentNotifications.length === 0 ? (
          <div style={{ padding: "10px 2px", color: "#61777a", fontSize: 12 }}>
            <p style={{ margin: "0 0 8px" }}>لا توجد تنبيهات مسجلة على هذا الحساب.</p>
            <Link to="/notifications" style={{ color: "#087f8d", fontWeight: 850, textDecoration: "none" }}>فتح مركز التنبيهات</Link>
          </div>
        ) : (
          <div style={{ display: "grid", gap: 8 }}>
            {recentNotifications.map((notification) => (
              <article key={notification.id} aria-label={"تنبيه " + notification.title}
                style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) auto", alignItems: "center", gap: 8, padding: "10px 11px",
                  border: "1px solid #e8efee", borderRadius: 10, color: "#17484d", minWidth: 0 }}>
                <span style={{ minWidth: 0, display: "grid", gap: 3 }}>
                  <strong style={{ fontSize: 12 }}>{notification.title}</strong>
                  {notification.body ? <small style={{ color: "#718487", fontSize: 10, lineHeight: 1.6, overflow: "hidden", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical" }}>{notification.body}</small> : null}
                  <small style={{ color: "#718487", fontSize: 10 }}>{customerServiceCaseDate(notification.created_at)}</small>
                  {!notification.is_read ? (
                    <button type="button" disabled={notificationActionId !== null}
                      aria-label={"تعليم التنبيه كمقروء: " + notification.title}
                      onClick={() => { void markCustomerNotificationAsRead(notification.id); }}
                      style={{ justifySelf: "start", border: 0, padding: 0, background: "transparent", color: "#087f8d", fontSize: 10, fontWeight: 850, cursor: "pointer" }}>
                      {notificationActionId === notification.id ? "جار تأكيد القراءة..." : "تعليم كمقروء"}
                    </button>
                  ) : null}
                </span>
                <strong style={{ color: notification.is_read ? "#718487" : "#9a5a12", fontSize: 10, whiteSpace: "nowrap" }}>
                  {notification.is_read ? "مقروء" : "جديد"}
                </strong>
              </article>
            ))}
          </div>
        )}
        {notificationActionError ? (
          <div role="alert" style={{ marginTop: 9, padding: 10, borderRadius: 10, background: "#fff8e8", color: "#7b5d20", fontSize: 11 }}>
            {notificationActionError}
          </div>
        ) : null}
      </section>
    </section>
  );
}
