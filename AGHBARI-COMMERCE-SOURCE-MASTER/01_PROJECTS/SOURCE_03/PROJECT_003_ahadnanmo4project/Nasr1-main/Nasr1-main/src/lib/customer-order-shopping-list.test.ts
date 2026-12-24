import { describe, expect, it } from "vitest";
import { buildCustomerOrderShoppingListLines } from "./customer-order-shopping-list";

const productA = "11111111-1111-4111-8111-111111111111";
const productB = "22222222-2222-4222-8222-222222222222";

describe("buildCustomerOrderShoppingListLines", () => {
  it("preserves approved integer quantities and the unchanged base unit", () => {
    expect(buildCustomerOrderShoppingListLines([
      { product_id: productA, quantity: 12, approved_quantity: 8, unit_snapshot: "كرتون" },
      { product_id: productB, quantity: 3, unit_snapshot: "حبة" },
    ], {
      [productA]: "كرتون",
      [productB]: "حبة",
    })).toEqual([
      { product_id: productA, quantity: 8, unit_name: "كرتون", base_units_per_unit: 1 },
      { product_id: productB, quantity: 3, unit_name: "حبة", base_units_per_unit: 1 },
    ]);
  });

  it("compares Arabic unit labels after Unicode normalization and casing", () => {
    expect(buildCustomerOrderShoppingListLines([
      { product_id: productA, quantity: 4, unit_snapshot: " صندوق " },
    ], {
      [productA]: "صندوق",
    })[0]).toEqual({
      product_id: productA,
      quantity: 4,
      unit_name: "صندوق",
      base_units_per_unit: 1,
    });
  });

  it("fails closed when the current base unit differs from the order snapshot", () => {
    expect(() => buildCustomerOrderShoppingListLines([
      { product_id: productA, quantity: 4, unit_snapshot: "كرتون" },
    ], {
      [productA]: "حبة",
    })).toThrow(/معامل التحويل التاريخي/);
  });

  it("rejects fractional quantities rather than rounding them", () => {
    expect(() => buildCustomerOrderShoppingListLines([
      { product_id: productA, quantity: 2.5, unit_snapshot: "حبة" },
    ], {
      [productA]: "حبة",
    })).toThrow(/عددًا صحيحًا/);
  });

  it("rejects duplicated products and missing unit metadata", () => {
    expect(() => buildCustomerOrderShoppingListLines([
      { product_id: productA, quantity: 2, unit_snapshot: "حبة" },
      { product_id: productA.toUpperCase(), quantity: 3, unit_snapshot: "حبة" },
    ], {
      [productA]: "حبة",
    })).toThrow(/أكثر من مرة/);

    expect(() => buildCustomerOrderShoppingListLines([
      { product_id: productB, quantity: 2, unit_snapshot: null },
    ], {
      [productB]: "حبة",
    })).toThrow(/وحدة أحد أصناف الطلب/);

    expect(() => buildCustomerOrderShoppingListLines([
      { product_id: productB, quantity: 2 },
    ], {
      [productB]: "حبة",
    })).toThrow(/وحدة أحد أصناف الطلب/);
  });
});
