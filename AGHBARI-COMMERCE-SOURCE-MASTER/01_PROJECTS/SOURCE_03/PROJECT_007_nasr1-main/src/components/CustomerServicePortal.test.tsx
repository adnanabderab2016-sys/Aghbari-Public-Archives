// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CustomerServicePortal } from "./CustomerServicePortal";

const mocks = vi.hoisted(() => ({
  fetchContext: vi.fn(),
  fetchPage: vi.fn(),
  fetchAllForExport: vi.fn(),
  createCase: vi.fn(),
  addMessage: vi.fn(),
  newRequestKey: vi.fn(),
  fetchAssetService: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  useAuth: () => ({
    user: { id: "auth-customer", profileId: "profile-customer", isStaff: false, roles: ["customer"] },
    ready: true,
    sessionRevision: 1,
  }),
}));
vi.mock("@tanstack/react-router", () => ({
  useLocation: () => ({ searchStr: window.location.search }),
}));
vi.mock("@/components/Login", () => ({ Login: () => null }));
vi.mock("@/lib/customer-service-portal", () => ({
  addMyCustomerServiceCaseMessage: mocks.addMessage,
  createMyCustomerServiceCase: mocks.createCase,
  fetchMyCustomerServiceCasesPage: mocks.fetchPage,
  fetchAllMyCustomerServiceCasesForExport: mocks.fetchAllForExport,
  fetchMyCustomerServicePortalContext: mocks.fetchContext,
  newCustomerServicePortalRequestKey: mocks.newRequestKey,
  fetchMyCustomerAssetServiceContext: mocks.fetchAssetService,
}));

const customerContext = {
  customerId: "a0000000-0000-4000-8000-000000000101",
  companyName: "شركة اختبار",
  canRead: true,
  canReply: true,
  canCreate: true,
};
const emptyPage = {
  asOf: "2026-11-28T00:00:00.000Z",
  totalCount: 0,
  pageSize: 50,
  hasMore: false,
  nextCursor: null,
  cases: [],
};

beforeEach(() => {
  window.history.replaceState({}, "", "/service-cases");
  mocks.fetchContext.mockResolvedValue(customerContext);
  mocks.fetchPage.mockResolvedValue(emptyPage);
  mocks.fetchAllForExport.mockResolvedValue({ asOf: "2026-11-28T00:00:00.000Z", cases: [] });
  mocks.createCase.mockResolvedValue({
    id: "a0000000-0000-4000-8000-000000000102",
    caseCode: "SRV-2026-0001",
  });
  mocks.newRequestKey.mockReturnValue("customer-request-key-0001");
  mocks.fetchAssetService.mockResolvedValue({
    assetName: "ثلاجة العرض الأولى",
    manufacturer: "شركة الأجهزة",
    model: "M-100",
    serialNumber: "SER-001",
    warrantyProvider: "المورد",
    warrantyReference: "WR-001",
    warrantyStartDate: "2026-11-01",
    warrantyEndDate: "2027-11-01",
  });
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
  window.history.replaceState({}, "", "/");
});

describe("CustomerServicePortal financial service requests", () => {
  it("keeps server-granted case creation available when the case-list read RPC fails", async () => {
    mocks.fetchPage.mockRejectedValueOnce(new Error("case page read temporarily failed"));
    render(<CustomerServicePortal />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "تعذر تحميل قائمة حالات الخدمة حاليًا",
    );
    expect(screen.getByRole("button", { name: "طلب مراجعة الرصيد" })).toBeEnabled();
    fireEvent.click(screen.getByRole("button", { name: "طلب مراجعة الرصيد" }));
    fireEvent.click(screen.getByRole("button", { name: "إرسال الطلب المالي" }));

    await waitFor(() => expect(mocks.createCase).toHaveBeenCalledTimes(1));
    expect(mocks.createCase).toHaveBeenCalledWith(expect.objectContaining({
      idempotencyKey: "customer-request-key-0001",
      caseType: "service_request",
      subject: "طلب مراجعة رصيد الحساب",
    }));
    expect(screen.getByText(/تم فتح الحالة SRV-2026-0001/)).toBeInTheDocument();
    expect(mocks.fetchContext).toHaveBeenCalledTimes(2);
  });

  it("creates a balance-review case through the customer-scoped service request RPC", async () => {
    render(<CustomerServicePortal />);
    await screen.findByRole("button", { name: "طلب مراجعة الرصيد" });
    fireEvent.click(screen.getByRole("button", { name: "طلب مراجعة الرصيد" }));
    expect(screen.getByRole("button", { name: "إرسال الطلب المالي" })).toBeEnabled();
    fireEvent.click(screen.getByRole("button", { name: "إرسال الطلب المالي" }));

    await waitFor(() => expect(mocks.createCase).toHaveBeenCalledTimes(1));
    expect(mocks.createCase).toHaveBeenCalledWith(expect.objectContaining({
      idempotencyKey: "customer-request-key-0001",
      caseType: "service_request",
      priority: "medium",
      subject: "طلب مراجعة رصيد الحساب",
      description: expect.stringContaining("لا يجيز تعديل الرصيد أو ترحيل حركة مالية"),
    }));
    expect(screen.getByText(/تم فتح الحالة SRV-2026-0001/)).toBeInTheDocument();
  });

  it("requires a valid inclusive date period before creating a statement request", async () => {
    render(<CustomerServicePortal />);
    await screen.findByRole("button", { name: "طلب كشف حساب لفترة" });
    fireEvent.click(screen.getByRole("button", { name: "طلب كشف حساب لفترة" }));

    const submit = screen.getByRole("button", { name: "إرسال الطلب المالي" });
    const from = screen.getByLabelText("من تاريخ");
    const through = screen.getByLabelText("إلى تاريخ");
    expect(submit).toBeDisabled();

    fireEvent.change(from, { target: { value: "2026-11-15" } });
    fireEvent.change(through, { target: { value: "2026-11-01" } });
    expect(submit).toBeDisabled();
    expect(screen.getByRole("alert")).toHaveTextContent("تاريخ البداية قبل تاريخ النهاية");

    fireEvent.change(through, { target: { value: "2026-11-30" } });
    expect(submit).toBeEnabled();
    fireEvent.click(submit);

    await waitFor(() => expect(mocks.createCase).toHaveBeenCalledTimes(1));
    expect(mocks.createCase).toHaveBeenCalledWith(expect.objectContaining({
      caseType: "service_request",
      priority: "medium",
      subject: "طلب كشف حساب لفترة محددة",
      description: expect.stringContaining("الفترة المطلوبة (شاملة اليومين): 2026-11-15 إلى 2026-11-30"),
    }));
  });

  it("preselects statement-period intent when opened from the customer account statement", async () => {
    window.history.replaceState({}, "", "/service-cases?request=statement_period");
    render(<CustomerServicePortal />);
    expect(await screen.findByLabelText("من تاريخ")).toBeInTheDocument();
    expect(screen.getByLabelText("إلى تاريخ")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "طلب كشف حساب لفترة" })).toHaveAttribute("aria-pressed", "true");
    expect(mocks.createCase).not.toHaveBeenCalled();
  });

  it("creates a document-review service case from a validated external statement deep link", async () => {
    window.history.replaceState(
      {},
      "",
      "/service-cases?request=document_review&document=INV-001&reference=JV-001&currency=YER&type=invoice&source_mode=ONYX&source_as_of=2026-11-27T20%3A00%3A00Z",
    );
    render(<CustomerServicePortal />);

    expect(await screen.findByText(/طلب مراجعة المستند المحدد: INV-001/)).toBeInTheDocument();
    expect(screen.getByLabelText("موضوع الحالة")).toHaveValue("طلب مراجعة المستند INV-001");
    fireEvent.click(screen.getByRole("button", { name: "إرسال الطلب المالي" }));

    await waitFor(() => expect(mocks.createCase).toHaveBeenCalledTimes(1));
    expect(mocks.createCase).toHaveBeenCalledWith(expect.objectContaining({
      caseType: "service_request",
      subject: "طلب مراجعة المستند INV-001",
      description: expect.stringContaining("المستند المحدد: INV-001\nمرجع الحركة: JV-001\nالعملة: YER\nالمصدر الظاهر في الكشف: Onyx Pro\nتوقيت لقطة الكشف الظاهرة: 2026-11-27T20:00:00Z\nنوع الحركة: فاتورة"),
    }));
    expect(mocks.createCase.mock.calls[0][0].description).toContain("لا يغيّر هذا الطلب الرصيد");
  });

  it("rejects malformed or oversized document-review deep links without creating a financial request", async () => {
    const oversizedDocument = "INV-" + "X".repeat(110);
    window.history.replaceState(
      {},
      "",
      "/service-cases?request=document_review&document=" + oversizedDocument + "&reference=JV-001&currency=YER&type=invoice&source_mode=ONYX&source_as_of=2026-11-27T20%3A00%3A00Z",
    );
    render(<CustomerServicePortal />);

    expect(await screen.findByRole("alert")).toHaveTextContent("رابط مراجعة المستند غير صالح أو ناقص");
    expect(screen.getByLabelText("موضوع الحالة")).toHaveValue("");
    expect(screen.queryByText(/طلب مراجعة المستند المحدد:/)).not.toBeInTheDocument();
    expect(mocks.createCase).not.toHaveBeenCalled();
  });

  it("rejects a document-review link without a valid source watermark", async () => {
    window.history.replaceState(
      {},
      "",
      "/service-cases?request=document_review&document=INV-001&reference=JV-001&currency=YER&type=invoice&source_mode=ONYX&source_as_of=invalid",
    );
    render(<CustomerServicePortal />);

    expect(await screen.findByRole("alert")).toHaveTextContent("رابط مراجعة المستند غير صالح أو ناقص");
    expect(screen.getByLabelText("موضوع الحالة")).toHaveValue("");
    expect(mocks.createCase).not.toHaveBeenCalled();
  });

  it("rejects duplicate document-review query parameters as ambiguous", async () => {
    window.history.replaceState(
      {},
      "",
      "/service-cases?request=document_review&document=INV-001&document=INV-002&reference=JV-001&currency=YER&type=invoice&source_mode=ONYX&source_as_of=2026-11-27T20%3A00%3A00Z",
    );
    render(<CustomerServicePortal />);

    expect(await screen.findByRole("alert")).toHaveTextContent("رابط مراجعة المستند غير صالح أو ناقص");
    expect(screen.getByLabelText("موضوع الحالة")).toHaveValue("");
    expect(mocks.createCase).not.toHaveBeenCalled();
  });


  it("creates a service case from an asset link only after the RLS-scoped asset read succeeds", async () => {
    const assetId = "11111111-1111-4111-8111-111111111111";
    window.history.replaceState({}, "", "/service-cases?request=asset_service&asset_id=" + assetId);
    render(<CustomerServicePortal />);

    expect(await screen.findByText(/تم التحقق من «ثلاجة العرض الأولى»/)).toBeInTheDocument();
    expect(mocks.fetchAssetService).toHaveBeenCalledWith(assetId);
    expect(screen.getByLabelText("موضوع الحالة")).toHaveValue("طلب خدمة للجهاز ثلاجة العرض الأولى");
    const description = screen.getByLabelText("التفاصيل");
    expect((description as HTMLTextAreaElement).value).toContain("الرقم التسلسلي: SER-001");
    fireEvent.change(description, { target: { value: "أرجو فحص الجهاز؛ توجد مشكلة في التبريد." } });
    fireEvent.click(screen.getByRole("button", { name: "إرسال طلب خدمة الجهاز" }));

    await waitFor(() => expect(mocks.createCase).toHaveBeenCalledTimes(1));
    expect(mocks.createCase).toHaveBeenCalledWith(expect.objectContaining({
      idempotencyKey: "customer-request-key-0001",
      caseType: "service_request",
      priority: "medium",
      subject: "طلب خدمة للجهاز ثلاجة العرض الأولى",
      description: "أرجو فحص الجهاز؛ توجد مشكلة في التبريد.",
    }));
    expect(screen.getByText(/تم فتح طلب الخدمة SRV-2026-0001/)).toBeInTheDocument();
  });

  it("fails closed and blocks case creation when the linked asset is not visible to this customer", async () => {
    const assetId = "22222222-2222-4222-8222-222222222222";
    mocks.fetchAssetService.mockRejectedValue(new Error("لم يُعثر على جهاز مطابق ضمن الأصول المسموح بها لحسابك."));
    window.history.replaceState({}, "", "/service-cases?request=asset_service&asset_id=" + assetId);
    render(<CustomerServicePortal />);

    expect(await screen.findByRole("alert")).toHaveTextContent("لم يُعثر على جهاز مطابق");
    expect(mocks.fetchAssetService).toHaveBeenCalledWith(assetId);
    expect(screen.getByRole("button", { name: "إرسال طلب خدمة الجهاز" })).toBeDisabled();
    expect(mocks.createCase).not.toHaveBeenCalled();
  });

  it("rejects duplicate or malformed asset-service parameters before querying or creating", async () => {
    const assetId = "11111111-1111-4111-8111-111111111111";
    window.history.replaceState({}, "", "/service-cases?request=asset_service&request=asset_service&asset_id=" + assetId);
    render(<CustomerServicePortal />);

    expect(await screen.findByRole("alert")).toHaveTextContent("رابط طلب خدمة الجهاز غير صالح");
    expect(mocks.fetchAssetService).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "فتح الحالة" })).toBeDisabled();
    expect(mocks.createCase).not.toHaveBeenCalled();
  });

  it("does not expose financial request creation without the existing service-case permission", async () => {
    mocks.fetchContext.mockResolvedValue({ ...customerContext, canCreate: false });
    render(<CustomerServicePortal />);
    await screen.findByRole("heading", { name: "مركز خدمة العملاء" });
    await waitFor(() => expect(mocks.fetchPage).toHaveBeenCalled());
    expect(screen.queryByRole("button", { name: "طلب مراجعة الرصيد" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "طلب كشف حساب لفترة" })).not.toBeInTheDocument();
    expect(mocks.createCase).not.toHaveBeenCalled();
  });

  it("exports the complete server-filtered service history through the visible CSV action", async () => {
    const item = {
      id: "a0000000-0000-4000-8000-000000000201",
      caseCode: "SRV-2026-0015",
      caseType: "delivery_issue" as const,
      subject: "تأخر التوصيل",
      description: "لم تصل الشحنة",
      priority: "high" as const,
      status: "waiting_customer" as const,
      createdAt: "2026-11-20T08:00:00.000Z",
      updatedAt: "2026-11-21T08:00:00.000Z",
      responseDueAt: "2026-11-20T12:00:00.000Z",
      resolutionDueAt: "2026-11-23T08:00:00.000Z",
      firstResponseAt: "2026-11-20T09:00:00.000Z",
      resolvedAt: null,
      closedAt: null,
      canReply: true,
      messages: [{
        id: "a0000000-0000-4000-8000-000000000202",
        message: "أرسل صورة الشحنة",
        authorSide: "staff" as const,
        authorName: "فريق الأغبري",
        createdAt: "2026-11-20T09:00:00.000Z",
      }],
    };
    mocks.fetchPage.mockResolvedValue({ ...emptyPage, totalCount: 1, cases: [item] });
    mocks.fetchAllForExport.mockResolvedValue({ asOf: "2026-11-28T00:00:00.000Z", cases: [item] });
    const createObjectURL = vi.fn(() => "blob:customer-service-cases");
    const revokeObjectURL = vi.fn();
    vi.stubGlobal("URL", { createObjectURL, revokeObjectURL });
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => undefined);

    render(<CustomerServicePortal />);
    const exportButton = await screen.findByRole("button", { name: "تصدير السجل الكامل CSV" });
    expect(exportButton).toBeEnabled();
    fireEvent.click(exportButton);

    await waitFor(() => expect(createObjectURL).toHaveBeenCalledTimes(1));
    expect(mocks.fetchAllForExport).toHaveBeenCalledWith({
      search: "",
      status: null,
      caseType: null,
    });
    expect(click).toHaveBeenCalledTimes(1);
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:customer-service-cases");
    expect(await screen.findByText(/تم تصدير/)).toHaveTextContent("تم تصدير ١ حالة");
  });

  it("does not download a partial service export when a cursor page fails", async () => {
    const createObjectURL = vi.fn(() => "blob:must-not-download");
    vi.stubGlobal("URL", { createObjectURL, revokeObjectURL: vi.fn() });
    mocks.fetchPage.mockResolvedValue({ ...emptyPage, totalCount: 1, cases: [{ id: "a0000000-0000-4000-8000-000000000203", caseCode: "SRV-2026-0017", caseType: "inquiry", subject: "استفسار", description: "تفاصيل", priority: "medium", status: "open", createdAt: "2026-11-20T08:00:00.000Z", updatedAt: "2026-11-20T08:00:00.000Z", responseDueAt: "2026-11-20T12:00:00.000Z", resolutionDueAt: "2026-11-23T08:00:00.000Z", firstResponseAt: null, resolvedAt: null, closedAt: null, canReply: true, messages: [] }] });
    mocks.fetchAllForExport.mockRejectedValue(new Error("لم تكتمل صفحات سجل الحالات"));
    render(<CustomerServicePortal />);
    const exportButton = await screen.findByRole("button", { name: "تصدير السجل الكامل CSV" });
    fireEvent.click(exportButton);
    expect(await screen.findByRole("alert")).toHaveTextContent("لم تكتمل صفحات سجل الحالات");
    expect(createObjectURL).not.toHaveBeenCalled();
  });

});
