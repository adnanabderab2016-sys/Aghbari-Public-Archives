import { describe, expect, it } from "vitest";
import { buildCustomerReturnsPageCsv } from "./customer-returns-export";
import type { CustomerReturnHistoryRecord } from "./customer-returns";

const record: CustomerReturnHistoryRecord = {
  order_id: "11111111-1111-4111-8111-111111111111",
  order_number: "SO-2026-001",
  order_status: "delivered",
  order_created_at: "2026-12-01T10:00:00.000Z",
  request: {
    id: "22222222-2222-4222-8222-222222222222",
    request_number: "RET-2026-001",
    status: "under_review",
    reason: "damaged",
    notes: 'حالة "تلف" بعد الاستلام',
    review_note: "جار التحقق",
    customer_cancelled_at: null,
    customer_cancellation_reason: null,
    created_at: "2026-12-02T10:00:00.000Z",
    items: [{
      order_item_id: "33333333-3333-4333-8333-333333333333",
      item_code: "=IMPORTXML(\"https://example.invalid\")",
      product_name: "صنف اختبار",
      unit: "كرتون",
      requested_quantity: 2,
    }],
  },
};

describe("buildCustomerReturnsPageCsv", () => {
  it("exports request and item details in a readable UTF-8 CSV without internal IDs or money", () => {
    const csv = buildCustomerReturnsPageCsv([record]);

    expect(csv.startsWith("\uFEFF\"رقم طلب الإرجاع\"")).toBe(true);
    expect(csv).toContain('"RET-2026-001"');
    expect(csv).toContain('"SO-2026-001"');
    expect(csv).toContain('"قيد المراجعة"');
    expect(csv).toContain('"الصنف تالف"');
    expect(csv).toContain('"حالة ""تلف"" بعد الاستلام"');
    expect(csv).toContain('"صنف اختبار"');
    expect(csv).toContain('"2"');
    expect(csv).toContain('"كرتون"');
    expect(csv).toContain("\r\n");
    expect(csv).not.toContain(record.order_id);
    expect(csv).not.toContain(record.request.id);
    expect(csv).not.toMatch(/سعر|مبلغ|إجمالي/);
  });

  it("neutralizes spreadsheet formula injection in product codes", () => {
    const csv = buildCustomerReturnsPageCsv([record]);
    expect(csv).toContain(`"'=IMPORTXML(""https://example.invalid"")"`);
  });

  it("exports a header-only file for the current empty page and rejects over-sized pages", () => {
    const empty = buildCustomerReturnsPageCsv([]);
    expect(empty.split("\r\n")).toHaveLength(2);
    expect(() => buildCustomerReturnsPageCsv(Array.from({ length: 51 }, () => record))).toThrow(/50/);
  });
});
