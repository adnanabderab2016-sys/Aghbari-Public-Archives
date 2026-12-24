import type { CustomerReturnHistoryRecord } from "@/lib/customer-returns";

const ORDER_STATUS: Record<string, string> = {
  pending: "بانتظار المراجعة",
  draft: "مسودة",
  confirmed: "مؤكد",
  processing: "قيد التجهيز",
  prepared: "جاهز للشحن",
  shipped: "تم الشحن",
  delivered: "تم التسليم",
  returned: "معاد للمراجعة",
  needs_customer_amendment: "بانتظار تعديل العميل",
  returned_for_adjustment: "أُعيد للتعديل",
  cancelled: "ملغى",
  rejected: "مرفوض",
};

const RETURN_STATUS: Record<string, string> = {
  submitted: "مرسل للمراجعة",
  under_review: "قيد المراجعة",
  approved: "مقبول — بانتظار الاستلام والفحص",
  rejected: "مرفوض",
  received: "تم استلام المرتجع",
  closed: "مغلق",
  cancelled: "ملغى",
};

const REASON: Record<string, string> = {
  damaged: "الصنف تالف",
  wrong_item: "صنف أو مقاس غير صحيح",
  missing_item: "كمية ناقصة",
  quality: "مشكلة جودة",
  other: "سبب آخر",
};

function csvCell(value: string): string {
  const formulaCandidate = value.replace(/^[\s\u200B\uFEFF]+/u, "");
  const safeValue = /^[=+\-@\t\r]/u.test(formulaCandidate) ? "'" + value : value;
  return '"' + safeValue.replace(/"/g, '""') + '"';
}

function buildCustomerReturnsCsv(records: readonly CustomerReturnHistoryRecord[]): string {
  const rows: string[][] = [[
    "رقم طلب الإرجاع",
    "رقم الطلب الأصلي",
    "حالة طلب الإرجاع",
    "حالة الطلب الأصلي",
    "سبب الإرجاع",
    "تاريخ طلب الإرجاع",
    "ملاحظة العميل",
    "رد المراجعة",
    "تاريخ السحب",
    "سبب السحب",
    "الصنف",
    "رمز الصنف",
    "الكمية المطلوبة",
    "الوحدة",
  ]];

  for (const record of records) {
    const request = record.request;
    const items = request.items.length ? request.items : [null];
    for (const item of items) {
      rows.push([
        request.request_number,
        record.order_number,
        RETURN_STATUS[request.status] ?? request.status,
        ORDER_STATUS[record.order_status] ?? record.order_status,
        REASON[request.reason] ?? request.reason,
        request.created_at,
        request.notes ?? "",
        request.review_note ?? "",
        request.customer_cancelled_at ?? "",
        request.customer_cancellation_reason ?? "",
        item?.product_name ?? "",
        item?.item_code ?? "",
        item ? String(item.requested_quantity) : "",
        item?.unit ?? "",
      ]);
    }
  }

  return "\uFEFF" + rows.map((row) => row.map(csvCell).join(",")).join("\r\n") + "\r\n";
}


/** Exports exactly one already-loaded page. */
export function buildCustomerReturnsPageCsv(records: readonly CustomerReturnHistoryRecord[]): string {
  if (records.length > 50) {
    throw new Error("لا يمكن تصدير أكثر من 50 سجلًا في ملف صفحة واحد.");
  }
  return buildCustomerReturnsCsv(records);
}

/** Exports a complete server-filtered history after the caller verifies every page. */
export function buildCustomerReturnsFullCsv(records: readonly CustomerReturnHistoryRecord[]): string {
  if (records.length > 5000) {
    throw new Error("يتجاوز سجل المرتجعات حد التصدير الآمن البالغ 5000 طلب؛ استخدم مرشحًا أضيق.");
  }
  return buildCustomerReturnsCsv(records);
}
