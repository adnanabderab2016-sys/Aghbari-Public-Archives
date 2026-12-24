// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { createElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { SupplierPaymentHistory, SupplierPaymentWorkspace as SupplierPaymentWorkspaceData } from "@/lib/supplier-payments";

const mocks = vi.hoisted(() => ({
  useAuth: vi.fn(),
  fetchWorkspace: vi.fn(),
  registerSettlement: vi.fn(),
  recordPayment: vi.fn(),
  reconcilePayment: vi.fn(),
  prepareJournal: vi.fn(),
  voidPayment: vi.fn(),
  fetchActivity: vi.fn(),
  projectVoucher: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({ useAuth: mocks.useAuth }));
vi.mock("@/lib/supplier-payments", () => ({
  fetchSupplierPaymentWorkspace: mocks.fetchWorkspace,
  registerSupplierSettlementAccount: mocks.registerSettlement,
  recordSupplierPayment: mocks.recordPayment,
  reconcileSupplierPayment: mocks.reconcilePayment,
  prepareSupplierPaymentJournalDraft: mocks.prepareJournal,
  voidSupplierPayment: mocks.voidPayment,
}));
vi.mock("@/lib/supplier-account-activity", () => ({
  fetchSupplierAccountActivity: mocks.fetchActivity,
}));
vi.mock("@/lib/supplier-payment-voucher-print", () => ({
  projectSupplierPaymentVoucherPrintDocument: mocks.projectVoucher,
}));
vi.mock("@/components/SupplierPaymentVoucherPrintSheet", () => ({
  SupplierPaymentVoucherPrintSheet: () => null,
}));

import { SupplierPaymentWorkspace } from "./SupplierPaymentWorkspace";

const SUPPLIER_ID = "11111111-1111-4111-8111-111111111111";
const RECEIPT_ID = "22222222-2222-4222-8222-222222222222";
const PAYMENT_ID = "33333333-3333-4333-8333-333333333333";
const SETTLEMENT_ID = "44444444-4444-4444-8444-444444444444";
const ASSET_ACCOUNT_ID = "55555555-5555-4555-8555-555555555555";
const SOURCE_JOURNAL_ID = "66666666-6666-4666-8666-666666666666";
const PAYABLE_ACCOUNT_ID = "77777777-7777-4777-8777-777777777777";
const JOURNAL_ID = "88888888-8888-4888-8888-888888888888";

let workspace: SupplierPaymentWorkspaceData;

function payment(overrides: Partial<SupplierPaymentHistory> = {}): SupplierPaymentHistory {
  return {
    paymentId: PAYMENT_ID,
    paymentNumber: "PAY-0001",
    supplierId: SUPPLIER_ID,
    paymentDate: "2026-12-13",
    amount: "100.00",
    currency: "YER",
    paymentMethod: "cash",
    paymentReference: "CASH-REF-001",
    status: "recorded",
    settlementAccountName: "الخزينة الرئيسية",
    payableAccountCode: "2101",
    journalEntryId: null,
    journalEntryNumber: null,
    journalStatus: null,
    reconciliationStatus: null,
    reconciliationReference: null,
    ...overrides,
  };
}

function initialWorkspace(): SupplierPaymentWorkspaceData {
  return {
    settlementAccounts: [{
      id: SETTLEMENT_ID,
      accountingAccountId: ASSET_ACCOUNT_ID,
      accountCode: "1101",
      accountName: "الخزينة الرئيسية",
      kind: "cash",
      currency: "YER",
      displayName: "الخزينة الرئيسية",
    }],
    suppliers: [{ id: SUPPLIER_ID, name: "المورد التجريبي" }],
    openReceipts: [{
      receiptId: RECEIPT_ID,
      receiptNumber: "GR-2026-001",
      purchaseOrderNumber: "PO-2026-010",
      supplierId: SUPPLIER_ID,
      supplierName: "المورد التجريبي",
      currency: "YER",
      receiptDate: "2026-12-10",
      sourceJournalEntryId: SOURCE_JOURNAL_ID,
      sourceJournalEntryNumber: "JE-GR-001",
      payableAccountId: PAYABLE_ACCOUNT_ID,
      payableAccountCode: "2101",
      payableAccountName: "ذمم الموردين",
      sourceAmount: "1000.00",
      creditNoteTotal: "0.00",
      reservedPaymentTotal: "0.00",
      postedPaymentTotal: "0.00",
      outstandingPayable: "1000.00",
      availableToAllocate: "1000.00",
    }],
    receiptCount: 1,
    limit: 100,
    offset: 0,
    hasMore: false,
    payments: [],
    asOfDate: "2026-12-13",
  };
}

const accounts = [{
  id: ASSET_ACCOUNT_ID,
  code: "1101",
  name: "الخزينة الرئيسية",
  account_type: "asset",
  is_active: true,
}];

describe("supplier payment operational workflow", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  beforeEach(() => {
    vi.clearAllMocks();
    workspace = initialWorkspace();
    mocks.useAuth.mockReturnValue({
      ready: true,
      sessionRevision: 1,
      user: { id: "finance-user-1", profileId: "finance-profile-1", roles: ["accountant"] },
    });
    mocks.fetchWorkspace.mockImplementation(async () => workspace);
    mocks.fetchActivity.mockResolvedValue({});
    mocks.registerSettlement.mockResolvedValue({
      id: SETTLEMENT_ID,
      accountingAccountId: ASSET_ACCOUNT_ID,
      kind: "cash",
      currency: "YER",
      displayName: "الخزينة الرئيسية",
    });
    mocks.recordPayment.mockImplementation(async () => {
      workspace = { ...workspace, payments: [payment()] };
      return {
        paymentId: PAYMENT_ID,
        paymentNumber: "PAY-0001",
        status: "recorded",
        amount: "100.00",
        currency: "YER",
        replayed: false,
      };
    });
    mocks.reconcilePayment.mockImplementation(async (input: { action: "matched" | "exception"; evidenceReference: string }) => {
      workspace = {
        ...workspace,
        payments: [payment({
          reconciliationStatus: input.action,
          reconciliationReference: input.evidenceReference,
        })],
      };
      return {
        paymentId: PAYMENT_ID,
        action: input.action,
        evidenceReference: input.evidenceReference,
        replayed: false,
      };
    });
    mocks.prepareJournal.mockImplementation(async () => {
      workspace = {
        ...workspace,
        payments: [payment({
          status: "journal_draft_created",
          journalEntryId: JOURNAL_ID,
          journalEntryNumber: "JE-PAY-0001",
          journalStatus: "draft",
          reconciliationStatus: "matched",
          reconciliationReference: "CASH-STATEMENT-001",
        })],
      };
      return {
        paymentId: PAYMENT_ID,
        journalEntryId: JOURNAL_ID,
        journalEntryNumber: "JE-PAY-0001",
        journalStatus: "draft",
        replayed: false,
      };
    });
    mocks.voidPayment.mockResolvedValue({ paymentId: PAYMENT_ID, status: "void", replayed: false });
    mocks.projectVoucher.mockReturnValue({ title: "Supplier payment voucher" });
    let keySequence = 0;
    vi.stubGlobal("crypto", {
      randomUUID: () => `99999999-9999-4999-8999-${String(++keySequence).padStart(12, "0")}`,
    });
  });

  it("records a reserved payment, requires an explicit successful evidence review, and hands off only a draft", async () => {
    const onRefresh = vi.fn(async () => undefined);
    render(createElement(SupplierPaymentWorkspace, { accounts, onRefresh }));

    await screen.findByRole("button", { name: "تحديث بيانات السداد" });
    fireEvent.change(screen.getByLabelText("المورد"), { target: { value: SUPPLIER_ID } });
    fireEvent.change(screen.getByLabelText("العملة"), { target: { value: "YER" } });
    fireEvent.change(screen.getByLabelText("تخصيص الإيصال GR-2026-001"), { target: { value: "100.00" } });
    fireEvent.change(screen.getByLabelText("مرجع أداة السداد"), { target: { value: "CASH-REF-001" } });

    const savePayment = screen.getByRole("button", { name: "حفظ سند السداد والتخصيصات" });
    await waitFor(() => expect(savePayment).toBeEnabled());
    fireEvent.click(savePayment);

    await waitFor(() => expect(mocks.recordPayment).toHaveBeenCalledTimes(1));
    expect(mocks.recordPayment).toHaveBeenCalledWith(expect.objectContaining({
      supplierId: SUPPLIER_ID,
      amount: "100.00",
      currency: "YER",
      method: "cash",
      settlementAccountMappingId: SETTLEMENT_ID,
      paymentReference: "CASH-REF-001",
      allocations: [{ receiptId: RECEIPT_ID, amount: "100.00" }],
      idempotencyKey: expect.any(String),
    }));
    expect(await screen.findByText(/تم حفظ سند سداد المورد رقم PAY-0001/)).toHaveTextContent("لم ينخفض المستحق النهائي بعد");
    expect(screen.queryByRole("button", { name: /إنشاء مسودة القيد في دفتر الأستاذ/ })).not.toBeInTheDocument();
    expect(mocks.fetchActivity).toHaveBeenCalled();
    expect(onRefresh).toHaveBeenCalled();

    fireEvent.click(screen.getByText("تسجيل دليل مستقل للمطابقة"));
    fireEvent.change(screen.getByLabelText("نتيجة المراجعة"), { target: { value: "exception" } });
    fireEvent.change(screen.getByLabelText("مرجع الكشف / الإيصال"), { target: { value: "CASH-EXCEPTION-001" } });
    fireEvent.change(screen.getByLabelText("المبلغ المرصود"), { target: { value: "100.00" } });
    fireEvent.change(screen.getByLabelText("عملة الدليل"), { target: { value: "YER" } });
    fireEvent.change(screen.getByLabelText("سبب الاستثناء"), { target: { value: "فرق في مرجع إثبات الصرف" } });
    fireEvent.click(screen.getByRole("button", { name: "حفظ الاستثناء" }));

    await waitFor(() => expect(mocks.reconcilePayment).toHaveBeenCalledTimes(1));
    expect(mocks.reconcilePayment).toHaveBeenLastCalledWith(expect.objectContaining({
      paymentId: PAYMENT_ID,
      action: "exception",
      evidenceType: "cash_voucher",
      evidenceReference: "CASH-EXCEPTION-001",
      observedAmount: "100.00",
      currency: "YER",
      reason: "فرق في مرجع إثبات الصرف",
    }));
    expect(screen.queryByRole("button", { name: /إنشاء مسودة القيد في دفتر الأستاذ/ })).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("نتيجة المراجعة"), { target: { value: "matched" } });
    fireEvent.change(screen.getByLabelText("مرجع الكشف / الإيصال"), { target: { value: "CASH-STATEMENT-001" } });
    mocks.reconcilePayment.mockRejectedValueOnce(
      new Error("supplier payment reconciliation requires a different finance actor"),
    );
    fireEvent.click(screen.getByRole("button", { name: "تأكيد المطابقة" }));

    expect(await screen.findByText("supplier payment reconciliation requires a different finance actor")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /إنشاء مسودة القيد في دفتر الأستاذ/ })).not.toBeInTheDocument();
    const rejectedEvidenceKey = mocks.reconcilePayment.mock.calls[1][0].idempotencyKey;

    fireEvent.click(screen.getByRole("button", { name: "تأكيد المطابقة" }));
    await waitFor(() => expect(mocks.reconcilePayment).toHaveBeenCalledTimes(3));
    expect(mocks.reconcilePayment).toHaveBeenLastCalledWith(expect.objectContaining({
      action: "matched",
      evidenceReference: "CASH-STATEMENT-001",
      reason: null,
    }));
    expect(mocks.reconcilePayment.mock.calls[2][0].idempotencyKey).toBe(rejectedEvidenceKey);
    const createDraft = await screen.findByRole("button", { name: /إنشاء مسودة القيد في دفتر الأستاذ/ });
    fireEvent.click(createDraft);

    await waitFor(() => expect(mocks.prepareJournal).toHaveBeenCalledTimes(1));
    expect(mocks.prepareJournal).toHaveBeenCalledWith({
      paymentId: PAYMENT_ID,
      idempotencyKey: expect.any(String),
    });
    expect(await screen.findByText(/أُنشئت مسودة القيد #JE-PAY-0001/)).toBeInTheDocument();
    expect(screen.getByText(/راجعها ورحّلها صراحةً من قائمة قيود الأستاذ/)).toBeInTheDocument();
    expect(screen.queryByText(/القيد مرحّل في دفتر الأستاذ/)).not.toBeInTheDocument();
    await waitFor(() => expect(onRefresh).toHaveBeenCalledTimes(4));
    expect(mocks.fetchActivity).toHaveBeenCalledTimes(4);
  });

  it("reports an unavailable payment contract without sending or implying a payment", async () => {
    mocks.fetchWorkspace.mockRejectedValueOnce(
      new Error("PGRST202: Could not find the function fetch_supplier_payment_workspace"),
    );

    render(createElement(SupplierPaymentWorkspace, { accounts, onRefresh: vi.fn(async () => undefined) }));

    await waitFor(() => {
      expect(screen.getAllByRole("alert").some((item) =>
        item.textContent?.includes("وظيفة سداد الموردين غير متاحة في قاعدة البيانات المتصلة")
      )).toBe(true);
    });
    const alert = screen.getAllByRole("alert").find((item) =>
      item.textContent?.includes("وظيفة سداد الموردين غير متاحة في قاعدة البيانات المتصلة")
    )!;
    expect(alert).toHaveTextContent("لم تُرسل أي عملية");
    expect(alert).toHaveTextContent("التحقق من نشر الترحيل والعقد المعتمدين");
    expect(alert).not.toHaveTextContent(/Bolt New/i);
    expect(mocks.recordPayment).not.toHaveBeenCalled();
    expect(mocks.reconcilePayment).not.toHaveBeenCalled();
    expect(mocks.prepareJournal).not.toHaveBeenCalled();
  });

  it("does not show a completed tenant A payment result after switching to tenant B", async () => {
    const tenantA = initialWorkspace();
    tenantA.suppliers = [{ id: SUPPLIER_ID, name: "مورد المؤسسة أ" }];
    const tenantB = initialWorkspace();
    tenantB.suppliers = [{ id: SUPPLIER_ID, name: "مورد المؤسسة ب" }];
    workspace = tenantA;

    let resolvePayment!: (value: { paymentId: string; paymentNumber: string; status: "recorded"; amount: string; currency: string; replayed: boolean }) => void;
    const paymentResponse = new Promise<{ paymentId: string; paymentNumber: string; status: "recorded"; amount: string; currency: string; replayed: boolean }>((resolve) => {
      resolvePayment = resolve;
    });
    mocks.recordPayment.mockReturnValueOnce(paymentResponse);
    const onRefresh = vi.fn(async () => undefined);
    const view = render(createElement(SupplierPaymentWorkspace, { accounts, onRefresh }));

    await screen.findByRole("button", { name: "تحديث بيانات السداد" });
    fireEvent.change(screen.getByLabelText("المورد"), { target: { value: SUPPLIER_ID } });
    fireEvent.change(screen.getByLabelText("العملة"), { target: { value: "YER" } });
    fireEvent.change(screen.getByLabelText("تخصيص الإيصال GR-2026-001"), { target: { value: "100.00" } });
    fireEvent.change(screen.getByLabelText("مرجع أداة السداد"), { target: { value: "CASH-REF-001" } });
    const savePayment = screen.getByRole("button", { name: "حفظ سند السداد والتخصيصات" });
    await waitFor(() => expect(savePayment).toBeEnabled());
    fireEvent.click(savePayment);
    await waitFor(() => expect(mocks.recordPayment).toHaveBeenCalledTimes(1));

    workspace = tenantB;
    mocks.useAuth.mockReturnValue({
      ready: true,
      sessionRevision: 2,
      user: { id: "finance-user-2", profileId: "finance-profile-2", roles: ["accountant"] },
    });
    view.rerender(createElement(SupplierPaymentWorkspace, { accounts, onRefresh }));
    await screen.findByRole("option", { name: "مورد المؤسسة ب" });

    await act(async () => {
      resolvePayment({
        paymentId: PAYMENT_ID,
        paymentNumber: "PAY-A-SECRET",
        status: "recorded",
        amount: "100.00",
        currency: "YER",
        replayed: false,
      });
      await paymentResponse;
    });

    expect(screen.queryByText(/PAY-A-SECRET/)).not.toBeInTheDocument();
    expect(screen.queryByText(/تم حفظ سند سداد المورد رقم/)).not.toBeInTheDocument();
    expect(onRefresh).not.toHaveBeenCalled();
    expect(mocks.fetchActivity).not.toHaveBeenCalled();
  });

  it("clears tenant-scoped supplier finance data and ignores a delayed read after an A-to-B session switch", async () => {
    const tenantA = initialWorkspace();
    tenantA.suppliers = [{ id: SUPPLIER_ID, name: "مورد المؤسسة أ" }];
    const tenantB = initialWorkspace();
    tenantB.suppliers = [{ id: SUPPLIER_ID, name: "مورد المؤسسة ب" }];
    workspace = tenantA;

    const view = render(createElement(SupplierPaymentWorkspace, { accounts, onRefresh: vi.fn(async () => undefined) }));
    await screen.findByRole("option", { name: "مورد المؤسسة أ" });
    await waitFor(() => expect(mocks.fetchWorkspace).toHaveBeenCalledTimes(2));

    let resolveStaleRead!: (value: SupplierPaymentWorkspaceData) => void;
    const staleRead = new Promise<SupplierPaymentWorkspaceData>((resolve) => {
      resolveStaleRead = resolve;
    });
    mocks.fetchWorkspace.mockImplementationOnce(() => staleRead);
    fireEvent.click(screen.getByRole("button", { name: "تحديث بيانات السداد" }));
    await waitFor(() => expect(mocks.fetchWorkspace).toHaveBeenCalledTimes(3));

    workspace = tenantB;
    mocks.useAuth.mockReturnValue({
      ready: true,
      sessionRevision: 2,
      user: { id: "finance-user-2", profileId: "finance-profile-2", roles: ["accountant"] },
    });
    view.rerender(createElement(SupplierPaymentWorkspace, { accounts, onRefresh: vi.fn(async () => undefined) }));

    // The first render after an auth scope change must not paint tenant A data,
    // even before the reset effect and tenant B read have completed.
    expect(screen.queryByRole("option", { name: "مورد المؤسسة أ" })).not.toBeInTheDocument();
    await screen.findByRole("option", { name: "مورد المؤسسة ب" });
    expect(screen.queryByRole("option", { name: "مورد المؤسسة أ" })).not.toBeInTheDocument();

    await act(async () => {
      resolveStaleRead(tenantA);
      await staleRead;
    });
    expect(screen.getByRole("option", { name: "مورد المؤسسة ب" })).toBeInTheDocument();
    expect(screen.queryByRole("option", { name: "مورد المؤسسة أ" })).not.toBeInTheDocument();
  });

  it("does not load or expose supplier payment commands to an operations staff role", () => {
    mocks.useAuth.mockReturnValue({
      ready: true,
      user: { id: "staff-user-1", profileId: "staff-profile-1", roles: ["staff"] },
    });

    render(createElement(SupplierPaymentWorkspace, { accounts, onRefresh: vi.fn(async () => undefined) }));

    expect(screen.getByText("سداد الموردين متاح للمحاسب والمدير والمسؤول المخوّلين فقط.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "حفظ سند السداد والتخصيصات" })).not.toBeInTheDocument();
    expect(mocks.fetchWorkspace).not.toHaveBeenCalled();
    expect(mocks.recordPayment).not.toHaveBeenCalled();
    expect(mocks.reconcilePayment).not.toHaveBeenCalled();
    expect(mocks.prepareJournal).not.toHaveBeenCalled();
  });
});
