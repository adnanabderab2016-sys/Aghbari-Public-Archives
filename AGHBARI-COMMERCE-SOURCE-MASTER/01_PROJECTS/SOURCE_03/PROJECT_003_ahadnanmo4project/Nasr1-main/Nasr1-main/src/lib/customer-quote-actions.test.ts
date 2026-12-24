import { afterEach, describe, expect, it, vi } from "vitest";
import { requestCustomerSalesQuote, respondToCustomerSalesQuote } from "@/lib/customer-quote-actions";
import { supabase } from "@/lib/supabase";

vi.mock("@/lib/supabase", () => ({ supabase: { rpc: vi.fn() } }));

const quoteId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const productA = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const productB = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";

afterEach(() => vi.clearAllMocks());

describe("customer quote actions", () => {
  it("sends normalized, validated lines and requires a server quote ID", async () => {
    vi.mocked(supabase.rpc).mockResolvedValueOnce({ data: quoteId, error: null } as never);

    await expect(requestCustomerSalesQuote({
      lines: [{ product_id: productA.toUpperCase(), quantity: 4 }, { product_id: productB, quantity: 2 }],
      notes: "  تسعير شهري  ",
    })).resolves.toBe(quoteId);

    expect(supabase.rpc).toHaveBeenCalledWith("request_sales_quote", {
      p_lines: [
        { product_id: productA, quantity: 4 },
        { product_id: productB, quantity: 2 },
      ],
      p_notes: "تسعير شهري",
    });
  });

  it("rejects invalid, duplicate or oversized lines before contacting the server", async () => {
    await expect(requestCustomerSalesQuote({ lines: [] })).rejects.toThrow("صنف واحد إلى 100");
    await expect(requestCustomerSalesQuote({
      lines: [{ product_id: "not-a-uuid", quantity: 1 }],
    })).rejects.toThrow("معرّف كل صنف");
    await expect(requestCustomerSalesQuote({
      lines: [{ product_id: productA, quantity: 10001 }],
    })).rejects.toThrow("كمية طلب عرض السعر");
    await expect(requestCustomerSalesQuote({
      lines: [{ product_id: productA, quantity: 1 }, { product_id: productA.toUpperCase(), quantity: 2 }],
    })).rejects.toThrow("تكرار الصنف");
    await expect(requestCustomerSalesQuote({
      lines: [{ product_id: productA, quantity: 1 }],
      notes: "x".repeat(1001),
    })).rejects.toThrow("1000 حرف");
    expect(supabase.rpc).not.toHaveBeenCalled();
  });

  it("surfaces the account approval gate returned by the server", async () => {
    vi.mocked(supabase.rpc).mockResolvedValueOnce({
      data: null,
      error: { message: "approved customer required" },
    } as never);

    await expect(requestCustomerSalesQuote({
      lines: [{ product_id: productA, quantity: 1 }],
    })).rejects.toThrow("بانتظار الاعتماد");
  });

  it("does not treat a malformed server response as a successful quote request", async () => {
    vi.mocked(supabase.rpc).mockResolvedValueOnce({ data: null, error: null } as never);

    await expect(requestCustomerSalesQuote({
      lines: [{ product_id: productA, quantity: 1 }],
    })).rejects.toThrow("حدّث سجل عروضك قبل إعادة الإرسال");
  });

  it("warns the customer to inspect the quote history after an ambiguous transport failure", async () => {
    vi.mocked(supabase.rpc).mockRejectedValueOnce(new Error("connection lost after request"));

    await expect(requestCustomerSalesQuote({
      lines: [{ product_id: productA, quantity: 1 }],
    })).rejects.toThrow("قد يكون الخادم استلمه");
  });

  it("uses the existing customer quote response RPC for accept and reject", async () => {
    vi.mocked(supabase.rpc)
      .mockResolvedValueOnce({ data: undefined, error: null } as never)
      .mockResolvedValueOnce({ data: undefined, error: null } as never);

    await expect(respondToCustomerSalesQuote(quoteId.toUpperCase(), true)).resolves.toBeUndefined();
    await expect(respondToCustomerSalesQuote(quoteId, false)).resolves.toBeUndefined();

    expect(supabase.rpc).toHaveBeenNthCalledWith(1, "customer_respond_to_quote", {
      p_quote_id: quoteId,
      p_accept: true,
    });
    expect(supabase.rpc).toHaveBeenNthCalledWith(2, "customer_respond_to_quote", {
      p_quote_id: quoteId,
      p_accept: false,
    });
  });

  it("rejects invalid quote response IDs and reports an ambiguous response transport failure", async () => {
    await expect(respondToCustomerSalesQuote("not-a-quote", true)).rejects.toThrow("معرّف عرض السعر");
    expect(supabase.rpc).not.toHaveBeenCalled();

    vi.mocked(supabase.rpc).mockRejectedValueOnce(new Error("connection lost"));
    await expect(respondToCustomerSalesQuote(quoteId, true)).rejects.toThrow("حدّث سجل عروضك");
  });

  it("surfaces server-side errors for quote acceptance instead of reporting success", async () => {
    vi.mocked(supabase.rpc).mockResolvedValueOnce({
      data: undefined,
      error: { message: "quote no longer actionable" },
    } as never);

    await expect(respondToCustomerSalesQuote(quoteId, true)).rejects.toThrow("تعذر تحديث العرض");
  });
});
