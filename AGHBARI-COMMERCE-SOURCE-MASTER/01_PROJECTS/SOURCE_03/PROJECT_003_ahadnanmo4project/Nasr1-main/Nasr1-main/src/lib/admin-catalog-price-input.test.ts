import { describe, expect, it } from "vitest";
import {
  isValidAdminCatalogPriceAmount,
  parseAdminCatalogPriceDraft,
  parseAdminCatalogPriceInput,
} from "@/lib/admin-catalog-price-input";

describe("admin catalog price entry", () => {
  it("requires each price to be entered explicitly while preserving a genuine zero price", () => {
    expect(parseAdminCatalogPriceDraft({
      base_price: "0",
      price_wholesale_of_wholesale: "0.00",
      price_wholesale: "12.50",
      price_retail: "0.29",
    })).toEqual({
      base_price: 0,
      price_wholesale_of_wholesale: 0,
      price_wholesale: 12.5,
      price_retail: 0.29,
    });
  });

  it.each(["", " ", "\t", undefined, null])("rejects an absent price (%s) instead of coercing it to zero", (value) => {
    expect(() => parseAdminCatalogPriceInput(value, "سعر التجزئة")).toThrow("أدخل قيمة صريحة");
  });

  it.each(["-1", "1.234", "1e3", "Infinity", "NaN", "999999999999.01", "1,25"])(
    "rejects malformed or out-of-range prices: %s",
    (value) => {
      expect(() => parseAdminCatalogPriceInput(value, "السعر الأساسي")).toThrow();
    },
  );

  it("accepts exact decimal cents commonly affected by binary floating-point representation", () => {
    expect(parseAdminCatalogPriceInput("0.29", "سعر الجملة")).toBe(0.29);
    expect(isValidAdminCatalogPriceAmount(0.29)).toBe(true);
    expect(isValidAdminCatalogPriceAmount(1.005)).toBe(false);
  });

  it("rejects negative, non-finite, excessive and over-precision numeric amounts", () => {
    for (const value of [-0.01, Number.NaN, Number.POSITIVE_INFINITY, 1.005, 999999999999.01]) {
      expect(isValidAdminCatalogPriceAmount(value)).toBe(false);
    }
    expect(isValidAdminCatalogPriceAmount(999999999999)).toBe(true);
    expect(isValidAdminCatalogPriceAmount(0)).toBe(true);
  });
});
