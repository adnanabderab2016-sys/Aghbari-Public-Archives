export type AdminCatalogPriceField =
  | "base_price"
  | "price_wholesale_of_wholesale"
  | "price_wholesale"
  | "price_retail";

export type AdminCatalogPriceDraft = Readonly<Record<AdminCatalogPriceField, string>>;
export type AdminCatalogPrices = Record<AdminCatalogPriceField, number>;

const PRICE_LABELS: Record<AdminCatalogPriceField, string> = {
  base_price: "السعر الأساسي",
  price_wholesale_of_wholesale: "سعر جملة الجملة",
  price_wholesale: "سعر الجملة",
  price_retail: "سعر التجزئة",
};

/** Numeric price validation that is safe from binary floating-point cent drift. */
export function isValidAdminCatalogPriceAmount(value: unknown): value is number {
  return typeof value === "number"
    && Number.isFinite(value)
    && value >= 0
    && value <= 999999999999
    && Number(value.toFixed(2)) === value;
}

/**
 * Prices must be entered explicitly. Zero is valid when the item is genuinely free;
 * an empty value must never be silently converted into zero.
 */
export function parseAdminCatalogPriceInput(value: unknown, label: string): number {
  if (typeof value !== "string" || value.trim() === "") {
    throw new Error("أدخل قيمة صريحة لحقل " + label + "؛ الصفر مسموح فقط عند كونه سعراً فعلياً.");
  }

  const normalized = value.trim();
  if (!/^(?:\d+(?:\.\d{1,2})?|\.\d{1,2})$/.test(normalized)) {
    throw new Error("قيمة " + label + " يجب أن تكون رقماً غير سالب وبحد أقصى منزلتين عشريتين.");
  }

  const amount = Number(normalized);
  if (!isValidAdminCatalogPriceAmount(amount)) {
    throw new Error("قيمة " + label + " خارج النطاق المسموح (0 إلى 999999999999).");
  }
  return amount;
}

export function parseAdminCatalogPriceDraft(draft: AdminCatalogPriceDraft): AdminCatalogPrices {
  return {
    base_price: parseAdminCatalogPriceInput(draft.base_price, PRICE_LABELS.base_price),
    price_wholesale_of_wholesale: parseAdminCatalogPriceInput(
      draft.price_wholesale_of_wholesale,
      PRICE_LABELS.price_wholesale_of_wholesale,
    ),
    price_wholesale: parseAdminCatalogPriceInput(draft.price_wholesale, PRICE_LABELS.price_wholesale),
    price_retail: parseAdminCatalogPriceInput(draft.price_retail, PRICE_LABELS.price_retail),
  };
}
