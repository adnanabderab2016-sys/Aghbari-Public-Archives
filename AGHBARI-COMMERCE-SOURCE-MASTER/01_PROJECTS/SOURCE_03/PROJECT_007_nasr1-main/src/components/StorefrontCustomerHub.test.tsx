// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  user: null as null | { profileId: string; name: string; isStaff: boolean; roles: string[] },
  sessionRevision: 1,
  fetchProfile: vi.fn(),
  fetchServiceCasesPage: vi.fn(),
  fetchNotifications: vi.fn(),
  markNotificationRead: vi.fn(),
  from: vi.fn(),
  orderQuery: { select: vi.fn(), order: vi.fn(), limit: vi.fn() },
  quoteQuery: { select: vi.fn(), eq: vi.fn(), order: vi.fn(), limit: vi.fn() },
  getTenantScope: vi.fn(),
  rpc: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  useAuth: () => ({ user: mocks.user, sessionRevision: mocks.sessionRevision }),
}));

vi.mock("@/lib/supabase", () => ({ supabase: { from: mocks.from, rpc: mocks.rpc }, getCurrentTenantScope: mocks.getTenantScope }));

vi.mock("@/lib/customer-service-portal", () => ({
  fetchMyCustomerServiceCasesPage: mocks.fetchServiceCasesPage,
}));

vi.mock("@/lib/api", () => ({
  fetchNotifications: mocks.fetchNotifications,
  markNotificationRead: mocks.markNotificationRead,
}));

vi.mock("@/lib/customer-account-profile", () => ({
  fetchMyCustomerAccountProfile: mocks.fetchProfile,
}));

vi.mock("@tanstack/react-router", () => ({
  Link: ({ to, search, params, children, ...props }: {
    to: string;
    search?: { caseCode?: string };
    params?: { id?: string };
    children: ReactNode;
    [key: string]: unknown;
  }) => {
    const destination = params?.id ? to.replace("$id", encodeURIComponent(params.id)) : to;
    const href = search?.caseCode ? `${destination}?caseCode=${encodeURIComponent(search.caseCode)}` : destination;
    return <a href={href} {...props}>{children}</a>;
  },
}));

import {
  CUSTOMER_HOME_SECTIONS,
  CUSTOMER_HOME_SHORTCUTS,
  shouldShowCustomerHomeHub,
  StorefrontCustomerHub,
} from "./StorefrontCustomerHub";

afterEach(() => cleanup());

const CUSTOMER = {
  profileId: "customer-profile-1",
  name: "مسؤول الحساب",
  isStaff: false,
  roles: ["customer"],
};

const EMPTY_RETURN_PAGE = {
  as_of: "2026-12-08T00:00:00.000Z", total_count: 0, page_size: 3,
  has_more: false, next_cursor: null, side_effects: "NONE", requests: [],
};
const RECENT_RETURN_PAGE = {
  as_of: "2026-12-08T00:00:00.000Z", total_count: 1, page_size: 3,
  has_more: false, next_cursor: null, side_effects: "NONE",
  requests: [{
    order_id: "a0000000-0000-4000-8000-000000000101", order_number: "A-1001",
    order_status: "delivered", order_created_at: "2026-12-01T09:00:00.000Z",
    request: {
      id: "a0000000-0000-4000-8000-000000000201", request_number: "RET-2026-0001",
      status: "under_review", reason: "damaged", notes: null, review_note: null,
      customer_cancelled_at: null, customer_cancellation_reason: null,
      created_at: "2026-12-07T11:00:00.000Z", items: [],
    },
  }],
};
const RECENT_NOTIFICATIONS = [
  { id: "a0000000-0000-4000-8000-000000000301", title: "تم تحديث الطلب A-1001", body: "طلبك قيد التجهيز", is_read: false, created_at: "2026-12-08T08:00:00.000Z" },
  { id: "a0000000-0000-4000-8000-000000000302", title: "رد جديد على حالة الخدمة", body: null, is_read: true, created_at: "2026-12-08T07:00:00.000Z" },
  { id: "a0000000-0000-4000-8000-000000000303", title: "عرض سعر جديد", body: "تم تحديث عرض السعر", is_read: true, created_at: "2026-12-08T06:00:00.000Z" },
  { id: "a0000000-0000-4000-8000-000000000304", title: "تنبيه أقدم خارج الملخص", body: null, is_read: true, created_at: "2026-12-07T06:00:00.000Z" },
];

const PROFILE = {
  customer_code: "C-001",
  status: "approved" as const,
  business_name: "شركة الاختبار للتجارة",
  contact_name: "مسؤول الاختبار",
  phone: "704229518",
  email: "archive-61cd593fb1d5@example.invalid",
  updated_at: "2026-12-07T00:00:00.000Z",
};

describe("storefront customer home hub", () => {
  beforeEach(() => {
    mocks.user = CUSTOMER;
    mocks.sessionRevision = 1;
    mocks.fetchProfile.mockReset().mockResolvedValue(PROFILE);
    mocks.fetchServiceCasesPage.mockReset().mockResolvedValue({
      cases: [{ id: "service-case-1", caseCode: "CASE-A1B2C3D4E5", subject: "متابعة طلب التوصيل", status: "waiting_customer", updatedAt: "2026-12-07T12:00:00.000Z" }],
    });
    mocks.fetchNotifications.mockReset().mockResolvedValue(RECENT_NOTIFICATIONS);
    mocks.markNotificationRead.mockReset().mockResolvedValue(undefined);
    mocks.getTenantScope.mockReset().mockResolvedValue({ organizationId: "verified-current-organization" });
    mocks.rpc.mockReset().mockResolvedValue({ data: RECENT_RETURN_PAGE, error: null });
    mocks.from.mockReset().mockImplementation((table: string) => table === "orders" ? mocks.orderQuery : mocks.quoteQuery);
    mocks.orderQuery.select.mockReset().mockReturnValue(mocks.orderQuery);
    mocks.orderQuery.order.mockReset().mockReturnValue(mocks.orderQuery);
    mocks.orderQuery.limit.mockReset().mockResolvedValue({
      data: [{ id: "order-1001", order_number: "A-1001", status: "processing", total_items: 4, created_at: "2026-12-07T10:00:00.000Z" }],
      error: null,
    });
    mocks.quoteQuery.select.mockReset().mockReturnValue(mocks.quoteQuery);
    mocks.quoteQuery.eq.mockReset().mockReturnValue(mocks.quoteQuery);
    mocks.quoteQuery.order.mockReset().mockReturnValue(mocks.quoteQuery);
    mocks.quoteQuery.limit.mockReset().mockResolvedValue({
      data: [{ id: "quote-1001", quote_number: "Q-1001", status: "quoted", created_at: "2026-12-07T09:00:00.000Z" }],
      error: null,
    });
  });

  it("renders a compact seven-action merchant dashboard and excludes staff workspaces", async () => {
    render(<StorefrontCustomerHub />);

    expect(await screen.findByRole("heading", { name: "مرحباً، شركة الاختبار للتجارة" })).toBeInTheDocument();
    const accountStatus = screen.getByTestId("customer-account-status");
    expect(within(accountStatus).getByText("الحساب معتمد")).toBeInTheDocument();
    expect(within(accountStatus).getByText(/آخر تحديث:/)).toBeInTheDocument();
    const recentOrders = screen.getByTestId("customer-recent-orders");
    expect(within(recentOrders).getByText("آخر الطلبات")).toBeInTheDocument();
    expect(within(recentOrders).getByText("طلب رقم A-1001")).toBeInTheDocument();
    expect(within(recentOrders).getByText("قيد التجهيز")).toBeInTheDocument();
    expect(within(recentOrders).getByText(/[٤4]\s*صنف/)).toBeInTheDocument();
    expect(within(recentOrders).getByRole("link", { name: "فتح الطلب A-1001" })).toHaveAttribute("href", "/orders/order-1001");
    expect(mocks.from).toHaveBeenCalledWith("orders");
    expect(mocks.orderQuery.select).toHaveBeenCalledWith("id,order_number,status,total_items,created_at");
    expect(mocks.orderQuery.limit).toHaveBeenCalledWith(3);
    const recentQuotes = screen.getByTestId("customer-recent-quotes");
    expect(await within(recentQuotes).findByText("عرض رقم Q-1001")).toBeInTheDocument();
    expect(within(recentQuotes).getByText("تم التسعير")).toBeInTheDocument();
    expect(within(recentQuotes).getByRole("article", { name: "ملخص عرض السعر Q-1001" })).toBeInTheDocument();
    expect(within(recentQuotes).getByRole("link", { name: "عرض كل العروض" })).toHaveAttribute("href", "/quotes");
    expect(mocks.getTenantScope).toHaveBeenCalledTimes(1);
    expect(mocks.from).toHaveBeenCalledWith("sales_quotes");
    expect(mocks.quoteQuery.select).toHaveBeenCalledWith("id,quote_number,status,created_at");
    expect(mocks.quoteQuery.eq).toHaveBeenCalledWith("organization_id", "verified-current-organization");
    expect(mocks.quoteQuery.limit).toHaveBeenCalledWith(3);
    const serviceCases = screen.getByTestId("customer-service-cases");
    expect(await within(serviceCases).findByText("CASE-A1B2C3D4E5 · متابعة طلب التوصيل")).toBeInTheDocument();
    expect(within(serviceCases).getByText("بانتظار ردك")).toBeInTheDocument();
    expect(within(serviceCases).getByRole("link", { name: "فتح حالة الخدمة CASE-A1B2C3D4E5" })).toHaveAttribute("href", "/service-cases?caseCode=CASE-A1B2C3D4E5");
    expect(mocks.fetchServiceCasesPage).toHaveBeenCalledWith({ limit: 3 });
    const recentReturns = screen.getByTestId("customer-recent-returns");
    expect(await within(recentReturns).findByText("إرجاع RET-2026-0001")).toBeInTheDocument();
    expect(within(recentReturns).getByText("قيد المراجعة")).toBeInTheDocument();
    expect(within(recentReturns).getByText(/إجمالي طلبات الإرجاع المسجلة: (?:1|١)/)).toBeInTheDocument();
    expect(within(recentReturns).getByText(/الطلب A-1001/)).toBeInTheDocument();
    expect(within(recentReturns).getByRole("article", { name: "ملخص طلب الإرجاع RET-2026-0001" })).toBeInTheDocument();
    expect(within(recentReturns).getByRole("link", { name: "فتح الطلب الأصلي A-1001" })).toHaveAttribute("href", "/orders/a0000000-0000-4000-8000-000000000101");
    expect(within(recentReturns).getByRole("link", { name: "عرض سجل المرتجعات" })).toHaveAttribute("href", "/returns");
    expect(mocks.rpc).toHaveBeenCalledWith("list_my_customer_return_history", {
      p_after_created_at: null, p_after_id: null, p_limit: 3, p_search: null, p_status: null,
    });

    const recentNotifications = screen.getByTestId("customer-recent-notifications");
    expect(await within(recentNotifications).findByText("تم تحديث الطلب A-1001")).toBeInTheDocument();
    expect(within(recentNotifications).getByText("طلبك قيد التجهيز")).toBeInTheDocument();
    expect(within(recentNotifications).getByText("جديد")).toBeInTheDocument();
    expect(within(recentNotifications).getAllByText("مقروء")).toHaveLength(2);
    expect(within(recentNotifications).queryByText("تنبيه أقدم خارج الملخص")).not.toBeInTheDocument();
    expect(within(recentNotifications).getByRole("link", { name: "عرض كل التنبيهات" })).toHaveAttribute("href", "/notifications");
    expect(mocks.fetchNotifications).toHaveBeenCalledTimes(1);

    const navigation = screen.getByRole("navigation", { name: "اختصارات حساب التاجر" });
    const links = within(navigation).getAllByRole("link");
    expect(links).toHaveLength(7);
    expect(CUSTOMER_HOME_SECTIONS).toHaveLength(1);
    expect(CUSTOMER_HOME_SHORTCUTS).toHaveLength(7);

    const expected = [
      ["/catalog", "تصفح الأصناف"],
      ["/cart", "سلة المشتريات"],
      ["/orders", "طلباتي"],
      ["/reorder", "إعادة الطلب"],
      ["/finance", "مركزي المالي"],
      ["/loyalty", "محفظة نقاط الولاء"],
      ["/company/members", "مستخدمو المنشأة"],
    ] as const;

    for (const [path, label] of expected) {
      const link = links.find((item) => item.getAttribute("href") === path);
      expect(link, `missing customer shortcut: ${path}`).toBeDefined();
      expect(link).toHaveTextContent(label);
    }

    expect(navigation.querySelector('a[href^="/admin"], a[href*="supplier"], a[href*="warehouse"]')).not.toBeInTheDocument();
  });

  it("retries a failed recent-orders read and renders the refreshed customer order", async () => {
    mocks.orderQuery.limit
      .mockResolvedValueOnce({ data: null, error: { message: "permission denied" } })
      .mockResolvedValueOnce({ data: [{ id: "order-1002", order_number: "A-1002", status: "delivered", total_items: 2, created_at: "2026-12-06T10:00:00.000Z" }], error: null });
    render(<StorefrontCustomerHub />);
    const recentOrders = screen.getByTestId("customer-recent-orders");
    expect(await within(recentOrders).findByRole("alert")).toHaveTextContent("تعذر تحميل آخر الطلبات.");
    fireEvent.click(within(recentOrders).getByRole("button", { name: "إعادة تحميل الطلبات" }));
    expect(await within(recentOrders).findByText("طلب رقم A-1002")).toBeInTheDocument();
    expect(within(recentOrders).getByText("تم التسليم")).toBeInTheDocument();
  });

  it("shows an honest empty state when no customer orders exist", async () => {
    mocks.orderQuery.limit.mockResolvedValue({ data: [], error: null });
    render(<StorefrontCustomerHub />);
    const recentOrders = screen.getByTestId("customer-recent-orders");
    expect(await within(recentOrders).findByText("لا توجد طلبات سابقة على هذا الحساب.")).toBeInTheDocument();
    expect(within(recentOrders).getByRole("link", { name: "ابدأ التسوق من الكتالوج" })).toHaveAttribute("href", "/catalog");
  });

  it("marks one customer notification as read only after the existing scoped server action succeeds", async () => {
    render(<StorefrontCustomerHub />);
    const recentNotifications = screen.getByTestId("customer-recent-notifications");
    const markRead = await within(recentNotifications).findByRole("button", {
      name: "تعليم التنبيه كمقروء: تم تحديث الطلب A-1001",
    });
    fireEvent.click(markRead);
    await waitFor(() => expect(mocks.markNotificationRead).toHaveBeenCalledWith(RECENT_NOTIFICATIONS[0].id));
    await waitFor(() => expect(within(recentNotifications).getAllByText("مقروء")).toHaveLength(3));
    expect(within(recentNotifications).queryByRole("button", {
      name: "تعليم التنبيه كمقروء: تم تحديث الطلب A-1001",
    })).not.toBeInTheDocument();
  });

  it("keeps an unread notification unchanged when the server does not confirm the read action", async () => {
    mocks.markNotificationRead.mockRejectedValueOnce(new Error("permission denied"));
    render(<StorefrontCustomerHub />);
    const recentNotifications = screen.getByTestId("customer-recent-notifications");
    const markRead = await within(recentNotifications).findByRole("button", {
      name: "تعليم التنبيه كمقروء: تم تحديث الطلب A-1001",
    });
    fireEvent.click(markRead);
    expect(await within(recentNotifications).findByRole("alert")).toHaveTextContent("تعذر تأكيد قراءة التنبيه");
    expect(within(recentNotifications).getByText("جديد")).toBeInTheDocument();
    expect(within(recentNotifications).getByRole("button", {
      name: "تعليم التنبيه كمقروء: تم تحديث الطلب A-1001",
    })).toBeInTheDocument();
  });

  it("retries a failed notification read and renders the refreshed notification", async () => {
    mocks.fetchNotifications
      .mockRejectedValueOnce(new Error("temporary notification read failure"))
      .mockResolvedValueOnce([RECENT_NOTIFICATIONS[0]]);
    render(<StorefrontCustomerHub />);
    const recentNotifications = screen.getByTestId("customer-recent-notifications");
    expect(await within(recentNotifications).findByRole("alert")).toHaveTextContent("تعذر تحميل آخر التنبيهات.");
    fireEvent.click(within(recentNotifications).getByRole("button", { name: "إعادة تحميل التنبيهات" }));
    expect(await within(recentNotifications).findByText("تم تحديث الطلب A-1001")).toBeInTheDocument();
    expect(mocks.fetchNotifications).toHaveBeenCalledTimes(2);
  });

  it("shows an honest empty state when the customer has no notifications", async () => {
    mocks.fetchNotifications.mockResolvedValue([]);
    render(<StorefrontCustomerHub />);
    const recentNotifications = screen.getByTestId("customer-recent-notifications");
    expect(await within(recentNotifications).findByText("لا توجد تنبيهات مسجلة على هذا الحساب.")).toBeInTheDocument();
    expect(within(recentNotifications).getByRole("link", { name: "فتح مركز التنبيهات" })).toHaveAttribute("href", "/notifications");
  });

  it("retries a failed quote read and renders the refreshed quote", async () => {
    mocks.quoteQuery.limit
      .mockRejectedValueOnce(new Error("temporary quote read failure"))
      .mockResolvedValueOnce({ data: [{ id: "quote-1002", quote_number: "Q-1002", status: "requested", created_at: "2026-12-08T07:00:00.000Z" }], error: null });
    render(<StorefrontCustomerHub />);
    const recentQuotes = screen.getByTestId("customer-recent-quotes");
    expect(await within(recentQuotes).findByRole("alert")).toHaveTextContent("تعذر تحميل آخر عروض الأسعار.");
    fireEvent.click(within(recentQuotes).getByRole("button", { name: "إعادة تحميل العروض" }));
    expect(await within(recentQuotes).findByText("عرض رقم Q-1002")).toBeInTheDocument();
    expect(within(recentQuotes).getByText("بانتظار التسعير")).toBeInTheDocument();
    expect(mocks.quoteQuery.limit).toHaveBeenCalledTimes(2);
  });

  it("shows a clear action when there are no previous customer quotes", async () => {
    mocks.quoteQuery.limit.mockResolvedValue({ data: [], error: null });
    render(<StorefrontCustomerHub />);
    const recentQuotes = screen.getByTestId("customer-recent-quotes");
    expect(await within(recentQuotes).findByText("لا توجد عروض أسعار سابقة على هذا الحساب.")).toBeInTheDocument();
    expect(within(recentQuotes).getByRole("link", { name: "اطلب عرض سعر تجاري" })).toHaveAttribute("href", "/quotes");
  });

  it("retries a failed customer return read and displays the refreshed request", async () => {
    mocks.rpc
      .mockResolvedValueOnce({ data: null, error: { message: "temporary return read failure" } })
      .mockResolvedValueOnce({ data: RECENT_RETURN_PAGE, error: null });
    render(<StorefrontCustomerHub />);
    const recentReturns = screen.getByTestId("customer-recent-returns");
    expect(await within(recentReturns).findByRole("alert")).toHaveTextContent("تعذر تحميل آخر طلبات الإرجاع.");
    expect(within(recentReturns).getByText("متابعة طلبات الإرجاع المرتبطة بطلبات حسابك")).toBeInTheDocument();
    expect(within(recentReturns).queryByText(/إجمالي طلبات الإرجاع المسجلة: (?:0|٠)/)).not.toBeInTheDocument();
    fireEvent.click(within(recentReturns).getByRole("button", { name: "إعادة تحميل المرتجعات" }));
    expect(await within(recentReturns).findByText("إرجاع RET-2026-0001")).toBeInTheDocument();
    expect(mocks.rpc).toHaveBeenCalledTimes(2);
  });

  it("shows an honest empty state when the customer has no return requests", async () => {
    mocks.rpc.mockResolvedValue({ data: EMPTY_RETURN_PAGE, error: null });
    render(<StorefrontCustomerHub />);
    const recentReturns = screen.getByTestId("customer-recent-returns");
    expect(await within(recentReturns).findByText("لا توجد طلبات إرجاع مسجلة على هذا الحساب.")).toBeInTheDocument();
    expect(within(recentReturns).getByText(/إجمالي طلبات الإرجاع المسجلة: (?:0|٠)/)).toBeInTheDocument();
    expect(within(recentReturns).getByRole("link", { name: "فتح سجل المرتجعات" })).toHaveAttribute("href", "/returns");
  });

  it("retries a failed customer service case read and opens the refreshed case", async () => {
    mocks.fetchServiceCasesPage
      .mockRejectedValueOnce(new Error("temporary read failure"))
      .mockResolvedValueOnce({ cases: [{ id: "service-case-2", caseCode: "CASE-F6A7B8C9D0", subject: "استفسار فاتورة", status: "in_progress", updatedAt: "2026-12-08T08:00:00.000Z" }] });
    render(<StorefrontCustomerHub />);
    const serviceCases = screen.getByTestId("customer-service-cases");
    expect(await within(serviceCases).findByRole("alert")).toHaveTextContent("تعذر تحميل حالات خدمة العملاء.");
    fireEvent.click(within(serviceCases).getByRole("button", { name: "إعادة تحميل الحالات" }));
    expect(await within(serviceCases).findByText("CASE-F6A7B8C9D0 · استفسار فاتورة")).toBeInTheDocument();
    expect(within(serviceCases).getByText("قيد المعالجة")).toBeInTheDocument();
    expect(mocks.fetchServiceCasesPage).toHaveBeenCalledTimes(2);
  });

  it("shows a clear next step when the customer has no service cases", async () => {
    mocks.fetchServiceCasesPage.mockResolvedValue({ cases: [] });
    render(<StorefrontCustomerHub />);
    const serviceCases = screen.getByTestId("customer-service-cases");
    expect(await within(serviceCases).findByText("لا توجد حالات خدمة مسجلة على هذا الحساب.")).toBeInTheDocument();
    expect(within(serviceCases).getByRole("link", { name: "فتح طلب خدمة جديد" })).toHaveAttribute("href", "/service-cases");
  });

  it("shows an explicit retry when the server cannot verify the customer account status", async () => {
    mocks.fetchProfile
      .mockRejectedValueOnce(new Error("تعذر تحميل الملف التجاري المرتبط بالحساب."))
      .mockResolvedValueOnce({ ...PROFILE, status: "pending" });

    render(<StorefrontCustomerHub />);

    expect(await screen.findByRole("alert")).toHaveTextContent("تعذر التحقق من الحالة");
    fireEvent.click(screen.getByRole("button", { name: "إعادة المحاولة" }));

    expect(await screen.findByText("الحساب قيد المراجعة")).toBeInTheDocument();
    expect(mocks.fetchProfile).toHaveBeenCalledTimes(2);
  });
});

describe("customer home hub access policy", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.user = CUSTOMER;
    mocks.sessionRevision = 1;
  });

  it("requires an authenticated customer profile and excludes every staff identity", () => {
    expect(shouldShowCustomerHomeHub(CUSTOMER)).toBe(true);
    expect(shouldShowCustomerHomeHub(null)).toBe(false);
    expect(shouldShowCustomerHomeHub({ ...CUSTOMER, profileId: " " })).toBe(false);
    expect(shouldShowCustomerHomeHub({ ...CUSTOMER, roles: [] })).toBe(false);
    expect(shouldShowCustomerHomeHub({ ...CUSTOMER, isStaff: true, roles: ["customer", "manager"] })).toBe(false);
    expect(shouldShowCustomerHomeHub({ ...CUSTOMER, roles: ["customer_manager"] })).toBe(false);
  });

  it("does not render the customer dashboard for a staff account", () => {
    mocks.fetchProfile.mockReset();
    mocks.user = { ...CUSTOMER, isStaff: true, roles: ["manager"] };
    render(<StorefrontCustomerHub />);
    expect(screen.queryByTestId("storefront-customer-hub")).not.toBeInTheDocument();
    expect(mocks.fetchProfile).not.toHaveBeenCalled();
    expect(mocks.fetchServiceCasesPage).not.toHaveBeenCalled();
    expect(mocks.rpc).not.toHaveBeenCalled();
    expect(mocks.getTenantScope).not.toHaveBeenCalled();
    expect(mocks.from).not.toHaveBeenCalled();
    expect(mocks.fetchNotifications).not.toHaveBeenCalled();
    expect(mocks.markNotificationRead).not.toHaveBeenCalled();
  });
});
