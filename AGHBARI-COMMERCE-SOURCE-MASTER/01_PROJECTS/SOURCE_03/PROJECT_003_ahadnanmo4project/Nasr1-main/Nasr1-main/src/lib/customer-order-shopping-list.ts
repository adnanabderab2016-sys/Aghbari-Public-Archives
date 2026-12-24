import type { ShoppingListLineInput } from "@/lib/customer-shopping-lists";

export type CustomerOrderShoppingListSourceLine = {
  product_id: string | null;
  quantity: number;
  approved_quantity?: number | null;
  unit_snapshot?: string | null;
};

const PRODUCT_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function normalizeUnit(value: string): string {
  return value.normalize("NFC").trim().toLocaleLowerCase("ar");
}

/**
 * Converts historical order lines only when their stored unit label still
 * equals the product's current base unit. Orders do not persist the historical
 * pack conversion factor, so alternate or changed units are deliberately
 * withheld rather than reconstructed from today's catalogue.
 */
export function buildCustomerOrderShoppingListLines(
  items: readonly CustomerOrderShoppingListSourceLine[],
  currentBaseUnits: Readonly<Record<string, string>>,
): ShoppingListLineInput[] {
  if (items.length < 1 || items.length > 100) {
    throw new Error("لا يمكن حفظ قائمة فارغة أو تحتوي على أكثر من 100 صنف.");
  }

  const seen = new Set<string>();
  return items.map((item) => {
    if (typeof item.product_id !== "string" || !PRODUCT_ID_PATTERN.test(item.product_id)) {
      throw new Error("يوجد صنف في الطلب لا يرتبط بمعرّف منتج صالح؛ لم تُحفظ القائمة.");
    }

    const productId = item.product_id.toLowerCase();
    if (seen.has(productId)) {
      throw new Error("يحتوي الطلب على الصنف نفسه أكثر من مرة؛ راجع البنود قبل حفظ القائمة.");
    }
    seen.add(productId);

    const quantity = item.approved_quantity ?? item.quantity;
    if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > 10000) {
      throw new Error("كمية أحد الأصناف ليست عددًا صحيحًا صالحًا لقائمة المشتريات؛ لم تُحفظ القائمة.");
    }

    if (typeof item.unit_snapshot !== "string" ||
        !item.unit_snapshot.trim() ||
        item.unit_snapshot.length > 40) {
      throw new Error("وحدة أحد أصناف الطلب غير محفوظة بوضوح؛ لم تُحفظ القائمة.");
    }

    const currentBaseUnit = currentBaseUnits[productId];
    if (typeof currentBaseUnit !== "string" ||
        !currentBaseUnit.trim() ||
        currentBaseUnit.length > 40) {
      throw new Error("تعذر التحقق من الوحدة الأساسية الحالية لأحد الأصناف؛ لم تُحفظ القائمة.");
    }

    if (normalizeUnit(item.unit_snapshot) !== normalizeUnit(currentBaseUnit)) {
      throw new Error(
        "تغيرت وحدة أحد الأصناف منذ إنشاء الطلب، ولا يحفظ الطلب معامل التحويل التاريخي؛ لم نُعد تفسير الكمية ولم تُحفظ القائمة.",
      );
    }

    return {
      product_id: productId,
      quantity,
      unit_name: currentBaseUnit,
      base_units_per_unit: 1,
    };
  });
}
