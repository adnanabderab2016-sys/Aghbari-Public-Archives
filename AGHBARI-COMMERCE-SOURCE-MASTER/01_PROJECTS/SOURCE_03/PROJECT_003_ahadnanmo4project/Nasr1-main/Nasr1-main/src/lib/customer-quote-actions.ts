import { supabase } from "@/lib/supabase";

export type CustomerSalesQuoteLineInput = {
  product_id: string;
  quantity: number;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function normalizeQuoteLines(lines: readonly CustomerSalesQuoteLineInput[]): CustomerSalesQuoteLineInput[] {
  if (!Array.isArray(lines) || lines.length < 1 || lines.length > 100) {
    throw new Error("يجب أن يحتوي طلب عرض السعر على صنف واحد إلى 100 صنف.");
  }

  const seen = new Set<string>();
  return lines.map((line) => {
    if (!line || typeof line !== "object" || !UUID.test(line.product_id) ||
        !Number.isSafeInteger(line.quantity) || line.quantity < 1 || line.quantity > 10000) {
      throw new Error("تحقق من معرّف كل صنف وكمية طلب عرض السعر.");
    }
    const productId = line.product_id.toLowerCase();
    if (seen.has(productId)) throw new Error("لا يمكن تكرار الصنف نفسه في طلب عرض سعر واحد.");
    seen.add(productId);
    return { product_id: productId, quantity: line.quantity };
  });
}

export async function requestCustomerSalesQuote(input: {
  lines: readonly CustomerSalesQuoteLineInput[];
  notes?: string;
}): Promise<string> {
  const lines = normalizeQuoteLines(input.lines);
  const notes = (input.notes ?? "").trim();
  if (notes.length > 1000) throw new Error("ملاحظات عرض السعر تتجاوز 1000 حرف.");

  let result: Awaited<ReturnType<typeof supabase.rpc<"request_sales_quote">>>;
  try {
    result = await supabase.rpc("request_sales_quote", {
      p_lines: lines,
      p_notes: notes,
    });
  } catch {
    throw new Error("تعذر تأكيد وصول طلب عرض السعر. قد يكون الخادم استلمه؛ حدّث سجل عروضك قبل إعادة الإرسال لتجنب التكرار.");
  }

  if (result.error) {
    if (result.error.message.includes("approved customer")) {
      throw new Error("حسابك التجاري بانتظار الاعتماد قبل طلب عرض سعر.");
    }
    throw new Error("تعذر إرسال طلب عرض السعر: " + result.error.message);
  }
  if (typeof result.data !== "string" || !UUID.test(result.data)) {
    throw new Error("لم يؤكد الخادم معرّف طلب عرض سعر صالحًا. حدّث سجل عروضك قبل إعادة الإرسال لتجنب التكرار.");
  }
  return result.data;
}

export async function respondToCustomerSalesQuote(quoteId: string, accept: boolean): Promise<void> {
  if (!UUID.test(quoteId) || typeof accept !== "boolean") {
    throw new Error("معرّف عرض السعر أو قرار العميل غير صالح.");
  }

  let result: Awaited<ReturnType<typeof supabase.rpc<"customer_respond_to_quote">>>;
  try {
    result = await supabase.rpc("customer_respond_to_quote", {
      p_quote_id: quoteId.toLowerCase(),
      p_accept: accept,
    });
  } catch {
    throw new Error("تعذر تأكيد ردك على العرض. حدّث سجل عروضك وتحقق من حالة العرض قبل اتخاذ رد آخر.");
  }

  if (result.error) throw new Error("تعذر تحديث العرض: " + result.error.message);
}
