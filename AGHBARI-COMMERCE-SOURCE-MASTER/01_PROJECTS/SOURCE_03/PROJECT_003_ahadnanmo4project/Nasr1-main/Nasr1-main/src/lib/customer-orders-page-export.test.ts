import { describe, expect, it } from "vitest";
import { buildCustomerOrdersPageCsv, type CustomerOrdersPageExportRow } from "./customer-orders-page-export";

const row: CustomerOrdersPageExportRow = {
  order_number: "PO-2026-001",
  created_at: "2026-12-08T10:00:00.000Z",
  total_items: 4,
  status_label: "بانتظار المراجعة",
  quantity_review_required: true,
  payment_update_requested: false,
};

describe("buildCustomerOrdersPageCsv", () => {
  it("exports only order status and operating context, never internal or financial fields", () => {
    const csv = buildCustomerOrdersPageCsv([row]);
    expect(csv.startsWith("\uFEFF\"رقم الطلب\"")).toBe(true);
    expect(csv).toContain('"PO-2026-001"');
    expect(csv).toContain('"بانتظار المراجعة"');
    expect(csv).toContain('"مطلوبة"');
    expect(csv).not.toMatch(/total_amount|unit_price|margin|cost|رصيد|تكلفة|هامش|مبلغ/);
    expect(csv).toContain("\r\n");
  });

  it("neutralizes spreadsheet formula injection in order numbers and quotes text", () => {
    const csv = buildCustomerOrdersPageCsv([{
      ...row,
      order_number: '  =HYPERLINK("https://example.invalid")',
      status_label: 'حالة "مراجعة"',
    }]);
    expect(csv).toContain(`"'  =HYPERLINK(""https://example.invalid"")"`);
    expect(csv).toContain('"حالة ""مراجعة"""');
  });

  it("rejects malformed rows and over-sized pages rather than exporting partial assumptions", () => {
    expect(() => buildCustomerOrdersPageCsv([{ ...row, total_items: 1.5 }])).toThrow(/غير صالحة/);
    expect(() => buildCustomerOrdersPageCsv([{ ...row, order_number: "" }])).toThrow(/غير صالحة/);
    expect(() => buildCustomerOrdersPageCsv(Array.from({ length: 26 }, () => row))).toThrow(/25/);
  });

  it("exports a header-only file when the current page has no orders", () => {
    expect(buildCustomerOrdersPageCsv([]).split("\r\n")).toHaveLength(2);
  });
});
