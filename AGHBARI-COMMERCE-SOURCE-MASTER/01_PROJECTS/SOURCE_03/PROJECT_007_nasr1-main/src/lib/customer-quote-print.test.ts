import { describe, expect, it } from "vitest";
import { projectCustomerQuotePrintDocument } from "@/lib/customer-quote-print";

const quote = {
  quote_number: "Q-2026-0042",
  status: "quoted",
  notes: "توريد شهري",
  response_note: "السعر صالح خلال المدة المحددة",
  created_at: "2026-12-01T10:00:00.000Z",
  quoted_at: "2026-12-02T10:00:00.000Z",
  valid_until: "2026-12-31",
};

describe("customer quote print projection", () => {
  it("projects only server-quoted prices and excludes customer target prices and raw fields", () => {
    const document = projectCustomerQuotePrintDocument(quote, [{
      id: "internal-line-id",
      quote_id: "internal-quote-id",
      item_code: "ITEM-001",
      product_name_snapshot: "صنف الجملة",
      unit_snapshot: "كرتون",
      requested_quantity: 5,
      target_unit_price: "999999.0000",
      quoted_unit_price: "1250.0000",
      organization_id: "internal-organization-id",
    }]);

    expect(document).not.toBeNull();
    expect(document?.items).toEqual([{
      itemCode: "ITEM-001",
      productName: "صنف الجملة",
      unit: "كرتون",
      quantity: 5,
      quotedUnitPrice: 1250,
    }]);
    expect(JSON.stringify(document)).not.toContain("target_unit_price");
    expect(JSON.stringify(document)).not.toContain("999999");
    expect(JSON.stringify(document)).not.toContain("organization_id");
    expect(JSON.stringify(document)).not.toContain("internal-line-id");
  });

  it("does not project a request that has not been priced by the server", () => {
    expect(projectCustomerQuotePrintDocument(
      { ...quote, status: "requested" },
      [{
        item_code: "ITEM-001",
        product_name_snapshot: "صنف الجملة",
        unit_snapshot: "كرتون",
        requested_quantity: 5,
        target_unit_price: "999999.0000",
        quoted_unit_price: null,
      }],
    )).toBeNull();
  });

  it("rejects partial or invalid quoted lines instead of exporting incomplete price documents", () => {
    expect(projectCustomerQuotePrintDocument(quote, [{
      item_code: "ITEM-001",
      product_name_snapshot: "صنف الجملة",
      unit_snapshot: "كرتون",
      requested_quantity: 5,
      quoted_unit_price: null,
    }])).toBeNull();

    expect(projectCustomerQuotePrintDocument(quote, [{
      item_code: "ITEM-001",
      product_name_snapshot: "صنف الجملة",
      unit_snapshot: "كرتون",
      requested_quantity: 0,
      quoted_unit_price: 1250,
    }])).toBeNull();
  });
});
