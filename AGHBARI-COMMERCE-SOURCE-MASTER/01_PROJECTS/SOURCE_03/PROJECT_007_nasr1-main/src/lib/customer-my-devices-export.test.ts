import { describe, expect, it } from "vitest";
import { buildCustomerMyDevicesCsv, type CustomerMyDeviceExportRow } from "./customer-my-devices-export";

const device: CustomerMyDeviceExportRow = {
  asset_name: 'ثلاجة "عرض"',
  manufacturer: "شركة التبريد",
  model: "R-22",
  serial_number: "SER-001",
  status_label: "يعمل",
  product_name: "ثلاجة عرض",
  item_code: "FR-001",
  order_number: "SO-2026-001",
  invoice_number: "INV-2026-001",
  purchase_date: "2026-11-01",
  warranty_provider: "المورد",
  warranty_reference: "WR-001",
  warranty_start_date: "2026-11-01",
  warranty_end_date: "2027-11-01",
  coverage_reference: "COV-001",
  coverage_start_date: "2026-11-01",
  coverage_end_date: "2027-05-01",
};

describe("buildCustomerMyDevicesCsv", () => {
  it("exports customer-readable product and source document references without internal IDs", () => {
    const csv = buildCustomerMyDevicesCsv([device]);
    expect(csv.startsWith("\uFEFF\"الأصل\"")).toBe(true);
    expect(csv).toContain('"SO-2026-001"');
    expect(csv).toContain('"INV-2026-001"');
    expect(csv).toContain('"FR-001"');
    expect(csv).toContain('"WR-001"');
    expect(csv).not.toContain("source_order_id");
    expect(csv).not.toContain("source_invoice_id");
    expect(csv).not.toMatch(/customer_id|organization_id|profile_id|asset_id|رصيد|تكلفة|هامش|سعر بيع/);
    expect(csv).toContain('"ثلاجة ""عرض"""');
    expect(csv).toContain("\r\n");
  });

  it("neutralizes formula injection after spaces, BOM and zero-width characters", () => {
    const risky = {
      ...device,
      asset_name: "  =HYPERLINK(\"https://example.invalid\")",
      serial_number: "\uFEFF+SUM(1,1)",
      item_code: "\u200B@malicious",
    };
    const csv = buildCustomerMyDevicesCsv([risky]);
    expect(csv).toContain(`"'  =HYPERLINK(""https://example.invalid"")"`);
    expect(csv).toContain(`"'﻿+SUM(1,1)"`);
    expect(csv).toContain(`"'​@malicious"`);
  });

  it("exports the currently filtered set and supports an empty-result header", () => {
    const filtered = buildCustomerMyDevicesCsv([device]);
    expect(filtered).toContain('"SO-2026-001"');
    const empty = buildCustomerMyDevicesCsv([]);
    expect(empty.split("\r\n")).toHaveLength(2);
  });

  it("rejects malformed rows and unreasonable export size", () => {
    expect(() => buildCustomerMyDevicesCsv([{ ...device, asset_name: "" }])).toThrow(/غير مكتملة/);
    expect(() => buildCustomerMyDevicesCsv(Array.from({ length: 5001 }, () => device))).toThrow(/5000/);
  });
});
