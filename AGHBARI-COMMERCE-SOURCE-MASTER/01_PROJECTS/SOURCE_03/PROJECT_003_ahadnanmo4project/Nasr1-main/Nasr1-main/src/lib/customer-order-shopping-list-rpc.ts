import { supabase } from "@/lib/supabase";
import { fetchCustomerShoppingLists, type ShoppingListLineInput } from "@/lib/customer-shopping-lists";

export type SaveCustomerOrderShoppingListInput = {
  sourceOrderId: string;
  name: string;
  items: readonly ShoppingListLineInput[];
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function normalizeOrderListItems(items: readonly ShoppingListLineInput[]): ShoppingListLineInput[] {
  if (!Array.isArray(items) || items.length < 1 || items.length > 100) {
    throw new Error("يجب أن تضم القائمة من صنف واحد إلى 100 صنف.");
  }

  const seen = new Set<string>();
  return items.map((line) => {
    if (!line || typeof line !== "object" ||
        typeof line.product_id !== "string" || !UUID.test(line.product_id) ||
        !Number.isSafeInteger(line.quantity) || line.quantity < 1 || line.quantity > 10000 ||
        !Number.isSafeInteger(line.base_units_per_unit) || line.base_units_per_unit < 1 || line.base_units_per_unit > 1000000 ||
        typeof line.unit_name !== "string" || !line.unit_name.trim() ||
        line.unit_name !== line.unit_name.trim() || line.unit_name.length > 40 ||
        line.quantity * line.base_units_per_unit > 10000) {
      throw new Error("تحقق من معرّف الصنف والكمية والوحدة ومعامل التحويل قبل حفظ القائمة.");
    }

    const productId = line.product_id.toLowerCase();
    if (seen.has(productId)) throw new Error("لا يمكن تكرار الصنف نفسه في قائمة مشتريات واحدة.");
    seen.add(productId);
    return {
      product_id: productId,
      quantity: line.quantity,
      unit_name: line.unit_name,
      base_units_per_unit: line.base_units_per_unit,
    };
  });
}

/**
 * Creates or replays the one shopping list bound to a historical customer order.
 * The server owns tenant/order authorization, fingerprinting, idempotency and audit.
 */
export async function saveCustomerOrderShoppingList(
  input: SaveCustomerOrderShoppingListInput,
): Promise<string> {
  if (!input || typeof input !== "object" || !UUID.test(input.sourceOrderId)) {
    throw new Error("معرّف الطلب الأصلي غير صالح؛ لم تُحفظ القائمة.");
  }
  if (typeof input.name !== "string") throw new Error("اسم قائمة المشتريات غير صالح.");
  const name = input.name.trim();
  if (name.length < 2 || name.length > 100) {
    throw new Error("اسم قائمة المشتريات مطلوب من حرفين إلى 100 حرف.");
  }

  const items = normalizeOrderListItems(input.items);
  const { data, error } = await supabase.rpc("save_customer_order_shopping_list", {
    p_source_order_id: input.sourceOrderId.toLowerCase(),
    p_name: name,
    p_items: items,
  });

  if (error) {
    if (error.code === "23505") {
      throw new Error("هذا الطلب مرتبط بالفعل بقائمة مشتريات بمحتوى مختلف؛ حدّث القائمة قبل إعادة المحاولة.");
    }
    throw new Error("تعذر حفظ قائمة المشتريات المرتبطة بالطلب: " + error.message);
  }

  if (typeof data !== "string" || !UUID.test(data)) {
    throw new Error("لم يؤكد الخادم معرّف قائمة مشتريات صالحًا؛ لم نعرض نجاحًا غير مؤكد.");
  }

  // A successful RPC response is not enough for the UI to announce completion.
  // Read the tenant-scoped list projection and verify that this exact list is visible.
  let persistedLists: Awaited<ReturnType<typeof fetchCustomerShoppingLists>>;
  try {
    persistedLists = await fetchCustomerShoppingLists();
  } catch {
    throw new Error("أعاد الخادم معرّف القائمة، لكن تعذرت إعادة قراءتها للتثبت من ظهورها. أعد المحاولة من الطلب نفسه؛ سيعيد الخادم النتيجة نفسها دون إنشاء قائمة مكررة.");
  }
  if (!persistedLists.some((list) => list.id.toLowerCase() === data.toLowerCase())) {
    throw new Error("أعاد الخادم معرّف القائمة، لكنها لم تظهر في قراءة قوائم المشتريات؛ لم نعلن نجاحًا غير مؤكد. أعد المحاولة من الطلب نفسه للتحقق دون إنشاء قائمة مكررة.");
  }
  return data;
}
