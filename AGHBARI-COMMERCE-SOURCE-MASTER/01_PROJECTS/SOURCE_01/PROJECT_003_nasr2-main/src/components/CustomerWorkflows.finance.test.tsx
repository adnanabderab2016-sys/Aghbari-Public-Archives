import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { rpcMock } = vi.hoisted(() => ({ rpcMock: vi.fn() }));

vi.mock("@/lib/supabase", () => ({
  supabase: { rpc: rpcMock },
  getCurrentTenantScope: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  useAuth: () => ({
    user: {
      id: "auth-user-accountant",
      profileId: "profile-accountant",
      email: "archive-3b34672b1072@example.invalid",
      name: "محاسب اختبار",
      roles: ["accountant"],
      isStaff: true,
    },
    ready: true,
    loading: false,
  }),
}));

import { StaffFinancePage } from "./CustomerWorkflows";

const INVOICE_ID = "11111111-1111-4111-8111-111111111111";
const AMBIGUOUS_PAYMENT_FAILURE = {
  data: null,
  error: { message: "network response was lost" },
};
const AMBIGUOUS_PAYMENT_SUCCESS = {
  data: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
  error: null,
};

const FINANCE_DATA = {
  invoices: [
    {
      id: INVOICE_ID,
      invoice_number: "INV-2026-001",
      order_id: "22222222-2222-4222-8222-222222222222",
      customer_id: "33333333-3333-4333-8333-333333333333",
      status: "partially_paid",
      issued_at: "2026-10-15T09:00:00.000Z",
      due_at: "2026-10-30T00:00:00.000Z",
      currency: "YER",
      subtotal: "100.00",
      tax_amount: "0.00",
      total_amount: "100.00",
      paid_amount: "25.00",
      credit_memo_amount: "25.00",
      outstanding_amount: "50.00",
    },
  ],
  total_invoices: 1,
  limit: 200,
  has_more: false,
};


async function defaultFinanceRpcImplementation(name: string) {
  if (name === "fetch_staff_finance_invoice_page") {
    return { data: FINANCE_DATA, error: null };
  }
  if (name === "record_customer_payment") {
    return AMBIGUOUS_PAYMENT_SUCCESS;
  }
  if (name === "fetch_staff_receivables_aging") {
    return {
      data: {
        as_of_utc: "2026-10-20T00:00:00.000Z",
        total_open_invoices: 1,
        summary: [],
        items: [],
        has_more: false,
        limit: 50,
        offset: 0,
      },
      error: null,
    };
  }
  if (name === "get_finance_document_print_options") {
    return {
      data: {
        organization_name: "شركة الاختبار",
        customers: [],
        customers_has_more: false,
        invoices: [],
        invoices_has_more: false,
        credit_memos: [],
        credit_memos_has_more: false,
        limit: 100,
      },
      error: null,
    };
  }
  return { data: null, error: { message: "Unexpected RPC in test" } };
}


function firstInvoicePageResponse() {
  return {
    data: { ...FINANCE_DATA, total_invoices: 2, has_more: true },
    error: null,
  };
}

function nextInvoicePageResponse(secondInvoice: typeof FINANCE_DATA.invoices[number]) {
  return {
    data: { invoices: [secondInvoice], total_invoices: 2, limit: 200, has_more: false },
    error: null,
  };
}

let container: HTMLDivElement;
let root: Root;

function setNativeValue(element: HTMLInputElement | HTMLSelectElement, value: string) {
  const prototype = element instanceof HTMLSelectElement
    ? HTMLSelectElement.prototype
    : HTMLInputElement.prototype;
  const setter = Object.getOwnPropertyDescriptor(prototype, "value")?.set;
  if (!setter) throw new Error("Native form value setter is unavailable");
  setter.call(element, value);
  element.dispatchEvent(new Event("input", { bubbles: true }));
  element.dispatchEvent(new Event("change", { bubbles: true }));
}

async function renderFinancePage() {
  await act(async () => {
    root.render(<StaffFinancePage />);
    await Promise.resolve();
    await Promise.resolve();
  });
}

async function selectPrimaryInvoiceForReceipt() {
  const invoiceSelect = Array.from(container.querySelectorAll("select")).find((select) =>
    Array.from(select.options).some((option) => option.value === INVOICE_ID),
  );
  const form = invoiceSelect?.closest("form");
  const amountInput = form?.querySelector<HTMLInputElement>('input[type="number"]');
  if (!invoiceSelect || !amountInput) throw new Error("Primary invoice controls did not render");
  await act(async () => {
    setNativeValue(invoiceSelect, INVOICE_ID);
    setNativeValue(amountInput, "20.00");
    await Promise.resolve();
  });
}

async function submitPayment(amount: string) {
  const invoiceSelect = Array.from(container.querySelectorAll("select")).find((select) =>
    Array.from(select.options).some((option) => option.value === INVOICE_ID),
  );
  const form = invoiceSelect?.closest("form");
  const amountInput = form?.querySelector<HTMLInputElement>('input[type="number"]');
  if (!invoiceSelect || !amountInput || !form) {
    throw new Error("Finance payment form did not render");
  }

  await act(async () => {
    if (invoiceSelect.value !== INVOICE_ID) {
      setNativeValue(invoiceSelect, INVOICE_ID);
    }
    setNativeValue(amountInput, amount);
    form.requestSubmit();
    await Promise.resolve();
    await Promise.resolve();
  });
}

describe("StaffFinancePage payment amount guard", () => {
  beforeEach(() => {
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
    rpcMock.mockReset();
    rpcMock.mockImplementation(defaultFinanceRpcImplementation);

    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(async () => {
    await act(async () => {
      root.unmount();
    });
    container.remove();
    vi.unstubAllGlobals();
  });

  it("uses stable cursor pagination and server-computed invoice totals", async () => {
    const secondInvoice = {
      ...FINANCE_DATA.invoices[0],
      id: "44444444-4444-4444-8444-444444444444",
      invoice_number: "INV-2026-002",
      total_amount: "200.00",
      paid_amount: "100.00",
      credit_memo_amount: "0.00",
      outstanding_amount: "100.00",
    };
    const defaultImplementation = rpcMock.getMockImplementation();
    rpcMock.mockImplementation(async (name: string, args?: Record<string, unknown>) => {
      if (name === "fetch_staff_finance_invoice_page") {
        return args?.p_before_id == null
          ? firstInvoicePageResponse()
          : nextInvoicePageResponse(secondInvoice);
      }
      return defaultImplementation
        ? defaultImplementation(name)
        : { data: null, error: { message: "Unexpected RPC in pagination test" } };
    });

    await renderFinancePage();

    expect(rpcMock).toHaveBeenCalledWith("fetch_staff_finance_invoice_page", {
      p_limit: 200,
      p_before_issued_at: null,
      p_before_id: null,
    });
    const loadMore = Array.from(container.querySelectorAll("button")).find((button) =>
      (button.textContent ?? "").includes("تحميل المزيد من الفواتير"),
    );
    expect(loadMore).toBeTruthy();

    await act(async () => {
      loadMore?.click();
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(container.textContent).toContain("INV-2026-002");
    expect(rpcMock).toHaveBeenCalledWith("fetch_staff_finance_invoice_page", {
      p_limit: 200,
      p_before_issued_at: FINANCE_DATA.invoices[0].issued_at,
      p_before_id: INVOICE_ID,
    });
    const firstInvoiceRow = Array.from(container.querySelectorAll("table tbody tr")).find((row) =>
      row.textContent?.includes("INV-2026-001"),
    );
    expect(firstInvoiceRow?.querySelectorAll("td")[3]?.textContent).not.toBe("");
  });

  it("uses the server-computed balance after posted credits to reject excess payments", async () => {
    await renderFinancePage();
    await submitPayment("50.01");

    expect(container.textContent).toContain("المبلغ يتجاوز المتبقي على الفاتورة بعد احتساب الإشعارات الدائنة المرحّلة.");
    expect(
      rpcMock.mock.calls.some(([name]) => name === "record_customer_payment"),
    ).toBe(false);
  });

  it("reuses the same idempotency key after an ambiguous failure and exact-payload retry", async () => {
    vi.stubGlobal("crypto", {
      randomUUID: vi.fn().mockReturnValue("aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa"),
    });
    const defaultImplementation = rpcMock.getMockImplementation();
    if (!defaultImplementation) throw new Error("Finance RPC test mock is not configured");
    let paymentAttempts = 0;
    rpcMock.mockImplementation(async (name: string, ...args: unknown[]) => {
      if (name === "record_customer_payment") {
        paymentAttempts += 1;
        if (paymentAttempts === 1) {
          return AMBIGUOUS_PAYMENT_FAILURE;
        }
        return AMBIGUOUS_PAYMENT_SUCCESS;
      }
      return defaultImplementation(name, ...args);
    });

    await renderFinancePage();
    await submitPayment("20.00");
    expect(container.textContent).toContain("أعد المحاولة بالقيم نفسها");
    await submitPayment("20.00");

    const calls = rpcMock.mock.calls.filter(([name]) => name === "record_customer_payment");
    expect(calls).toHaveLength(2);
    expect(calls[0][1].p_idempotency_key).toBe("aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa");
    expect(calls[1][1].p_idempotency_key).toBe(calls[0][1].p_idempotency_key);
    expect(calls[1][1].p_amount).toBe(20);
    expect(container.textContent).toContain("تم تسجيل الدفعة وتحديث حالة الفاتورة.");
  });

  it("generates a new idempotency key when a retry changes the request payload", async () => {
    const keys = ["aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", "cccccccc-cccc-4ccc-8ccc-cccccccccccc"];
    vi.stubGlobal("crypto", {
      randomUUID: vi.fn(() => {
        const key = keys.shift();
        if (!key) throw new Error("Unexpected UUID generation in test");
        return key;
      }),
    });
    const defaultImplementation = rpcMock.getMockImplementation();
    if (!defaultImplementation) throw new Error("Finance RPC test mock is not configured");
    let paymentAttempts = 0;
    rpcMock.mockImplementation(async (name: string, ...args: unknown[]) => {
      if (name === "record_customer_payment") {
        paymentAttempts += 1;
        if (paymentAttempts === 1) {
          return AMBIGUOUS_PAYMENT_FAILURE;
        }
        return AMBIGUOUS_PAYMENT_SUCCESS;
      }
      return defaultImplementation(name, ...args);
    });

    await renderFinancePage();
    await submitPayment("20.00");
    await submitPayment("21.00");
    const calls = rpcMock.mock.calls.filter(([name]) => name === "record_customer_payment");
    expect(calls).toHaveLength(2);
    expect(calls[0][1].p_idempotency_key).toBe("aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa");
    expect(calls[1][1].p_idempotency_key).toBe("cccccccc-cccc-4ccc-8ccc-cccccccccccc");
    expect(calls[1][1].p_amount).toBe(21);
  });

  it("keeps each unresolved payment key when the user switches payload after an ambiguous result", async () => {
    const keys = ["aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", "cccccccc-cccc-4ccc-8ccc-cccccccccccc"];
    vi.stubGlobal("crypto", {
      randomUUID: vi.fn(() => {
        const key = keys.shift();
        if (!key) throw new Error("Unexpected UUID generation in test");
        return key;
      }),
    });
    const defaultImplementation = rpcMock.getMockImplementation();
    if (!defaultImplementation) throw new Error("Finance RPC test mock is not configured");
    const responses = [
      { data: null, error: { message: "network response was lost" } },
      { data: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb", error: null },
      { data: "dddddddd-dddd-4ddd-8ddd-dddddddddddd", error: null },
    ];
    let paymentAttempts = 0;
    rpcMock.mockImplementation(async (name: string, ...args: unknown[]) => {
      if (name === "record_customer_payment") {
        const response = responses[paymentAttempts++];
        if (!response) throw new Error("Unexpected payment RPC attempt");
        return response;
      }
      return defaultImplementation(name, ...args);
    });

    await renderFinancePage();
    await submitPayment("20.00");
    expect(container.textContent).toContain("أعد المحاولة بالقيم نفسها");
    await submitPayment("21.00");
    await submitPayment("20.00");

    const calls = rpcMock.mock.calls.filter(([name]) => name === "record_customer_payment");
    expect(calls).toHaveLength(3);
    expect(calls.map(([, args]) => args.p_idempotency_key)).toEqual([
      "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
      "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
    ]);
    expect(calls.map(([, args]) => args.p_amount)).toEqual([20, 21, 20]);
    expect(container.textContent).toContain("تم تسجيل الدفعة وتحديث حالة الفاتورة.");
  });

  it("retains the retry key until the RPC acknowledges a valid payment UUID", async () => {
    vi.stubGlobal("crypto", {
      randomUUID: vi.fn().mockReturnValue("aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa"),
    });
    const defaultImplementation = rpcMock.getMockImplementation();
    if (!defaultImplementation) throw new Error("Finance RPC test mock is not configured");
    const responses = [
      { data: null, error: null },
      { data: "not-a-payment-uuid", error: null },
      { data: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb", error: null },
    ];
    let paymentAttempts = 0;
    rpcMock.mockImplementation(async (name: string, ...args: unknown[]) => {
      if (name === "record_customer_payment") {
        const response = responses[paymentAttempts++];
        if (!response) throw new Error("Unexpected payment RPC attempt");
        return response;
      }
      return defaultImplementation(name, ...args);
    });

    await renderFinancePage();
    await submitPayment("20.00");
    expect(container.textContent).toContain("استجابة الخادم لم تتضمن معرف دفعة صالحًا");
    await submitPayment("20.00");
    expect(container.textContent).toContain("استجابة الخادم لم تتضمن معرف دفعة صالحًا");
    await submitPayment("20.00");

    const calls = rpcMock.mock.calls.filter(([name]) => name === "record_customer_payment");
    expect(calls).toHaveLength(3);
    expect(calls.map(([, args]) => args.p_idempotency_key)).toEqual([
      "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
    ]);
    expect(container.textContent).toContain("تم تسجيل الدفعة وتحديث حالة الفاتورة.");
  });

  it("submits an amount equal to the remaining balance", async () => {
    await renderFinancePage();
    await submitPayment("50.00");

    expect(container.textContent).toContain("تم تسجيل الدفعة وتحديث حالة الفاتورة.");
    expect(rpcMock).toHaveBeenCalledWith("record_customer_payment", {
      p_invoice_id: INVOICE_ID,
      p_amount: 50,
      p_payment_method: "cash",
      p_idempotency_key: expect.stringMatching(
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
      ),
      p_reference: null,
      p_notes: null,
    });
  });

  it("records one same-currency receipt across two invoices and reuses its idempotency key after an ambiguous response", async () => {
    vi.stubGlobal("crypto", {
      randomUUID: vi.fn().mockReturnValue("eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee"),
    });
    const secondInvoice = {
      ...FINANCE_DATA.invoices[0],
      id: "44444444-4444-4444-8444-444444444444",
      invoice_number: "INV-2026-002",
      total_amount: "200.00",
      paid_amount: "100.00",
      credit_memo_amount: "0.00",
      outstanding_amount: "100.00",
    };
    const defaultImplementation = rpcMock.getMockImplementation();
    if (!defaultImplementation) throw new Error("Finance RPC test mock is not configured");
    let attempts = 0;
    rpcMock.mockImplementation(async (name: string, ...args: unknown[]) => {
      if (name === "fetch_staff_finance_invoice_page") {
        return { data: { ...FINANCE_DATA, invoices: [...FINANCE_DATA.invoices, secondInvoice], total_invoices: 2 }, error: null };
      }
      if (name === "record_customer_payment_allocation") {
        attempts += 1;
        if (attempts === 1) return { data: null, error: { message: "receipt response was lost" } };
        return {
          data: {
            receipt_id: "ffffffff-ffff-4fff-8fff-ffffffffffff",
            total_amount: "35.25",
            currency: "YER",
            allocation_count: 2,
            replayed: true,
          },
          error: null,
        };
      }
      return defaultImplementation(name, ...args);
    });

    await renderFinancePage();
    await selectPrimaryInvoiceForReceipt();
    const splitToggle = Array.from(container.querySelectorAll('input[type="checkbox"]')).find((input) =>
      input.closest("label")?.textContent?.includes("توزيع سند قبض واحد"),
    ) as HTMLInputElement | undefined;
    expect(splitToggle).toBeTruthy();
    expect(splitToggle?.disabled).toBe(false);

    await act(async () => {
      splitToggle?.click();
      await Promise.resolve();
    });
    const invoiceToggle = container.querySelector<HTMLInputElement>(
      'input[aria-label="تخصيص على الفاتورة INV-2026-002"]',
    );
    expect(invoiceToggle).toBeTruthy();
    await act(async () => {
      invoiceToggle?.click();
      await Promise.resolve();
    });
    const allocationInput = container.querySelector<HTMLInputElement>(
      'input[aria-label="مبلغ التخصيص على الفاتورة INV-2026-002"]',
    );
    expect(allocationInput).toBeTruthy();
    await act(async () => {
      setNativeValue(allocationInput as HTMLInputElement, "15.25");
    });

    await submitPayment("20.00");
    expect(container.textContent).toContain("أعد المحاولة بالقيم نفسها");
    await submitPayment("20.00");

    const calls = rpcMock.mock.calls.filter(([name]) => name === "record_customer_payment_allocation");
    expect(calls).toHaveLength(2);
    expect(calls[0][1]).toEqual({
      p_allocations: [
        { invoice_id: INVOICE_ID, amount: "20.00" },
        { invoice_id: secondInvoice.id, amount: "15.25" },
      ],
      p_payment_method: "cash",
      p_idempotency_key: "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee",
      p_reference: null,
      p_notes: null,
    });
    expect(calls[1][1].p_idempotency_key).toBe(calls[0][1].p_idempotency_key);
    expect(container.textContent).toContain("تم تسجيل سند القبض وتوزيعه على 2 فواتير");
  });

  it("does not offer cross-customer or cross-currency invoices for one receipt", async () => {
    const foreignCustomerInvoice = {
      ...FINANCE_DATA.invoices[0],
      id: "55555555-5555-4555-8555-555555555555",
      invoice_number: "INV-OTHER-CUSTOMER",
      customer_id: "66666666-6666-4666-8666-666666666666",
    };
    const foreignCurrencyInvoice = {
      ...FINANCE_DATA.invoices[0],
      id: "77777777-7777-4777-8777-777777777777",
      invoice_number: "INV-USD",
      currency: "USD",
    };
    const defaultImplementation = rpcMock.getMockImplementation();
    if (!defaultImplementation) throw new Error("Finance RPC test mock is not configured");
    rpcMock.mockImplementation(async (name: string, ...args: unknown[]) => {
      if (name === "fetch_staff_finance_invoice_page") {
        return {
          data: {
            ...FINANCE_DATA,
            invoices: [...FINANCE_DATA.invoices, foreignCustomerInvoice, foreignCurrencyInvoice],
            total_invoices: 3,
          },
          error: null,
        };
      }
      return defaultImplementation(name, ...args);
    });

    await renderFinancePage();
    await selectPrimaryInvoiceForReceipt();
    const splitToggle = Array.from(container.querySelectorAll('input[type="checkbox"]')).find((input) =>
      input.closest("label")?.textContent?.includes("توزيع سند قبض واحد"),
    ) as HTMLInputElement | undefined;
    expect(splitToggle).toBeTruthy();
    expect(splitToggle?.disabled).toBe(true);
    expect(container.querySelector('input[aria-label="تخصيص على الفاتورة INV-OTHER-CUSTOMER"]')).toBeNull();
    expect(container.querySelector('input[aria-label="تخصيص على الفاتورة INV-USD"]')).toBeNull();
  });

});
