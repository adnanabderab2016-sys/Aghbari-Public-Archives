export type CustomerOrdersPageExportRow = {
  order_number: string;
  created_at: string;
  total_items: number;
  status_label: string;
  quantity_review_required: boolean;
  payment_update_requested: boolean;
};

function csvCell(value: string): string {
  const formulaCandidate = value.replace(/^[\s\u200B\uFEFF]+/u, "");
  const safeValue = /^[=+\-@\t\r]/u.test(formulaCandidate) ? "'" + value : value;
  return '"' + safeValue.replace(/"/g, '""') + '"';
}

/** Exports only the customer-visible current page; no ids, prices, balances or margin fields. */
export function buildCustomerOrdersPageCsv(rows: readonly CustomerOrdersPageExportRow[]): string {
  if (rows.length > 25) throw new Error("لا يمكن تصدير أكثر من 25 طلبًا في ملف صفحة واحد.");
  const data: string[][] = [[
    "رقم الطلب",
    "تاريخ الطلب",
    "عدد الأصناف",
    "الحالة",
    "مراجعة الكميات",
    "متابعة السداد",
  ]];

  for (const row of rows) {
    if (!row.order_number.trim() || !Number.isSafeInteger(row.total_items) || row.total_items < 0 ||
        !Number.isFinite(Date.parse(row.created_at)) || !row.status_label.trim()) {
      throw new Error("بيانات أحد الطلبات غير صالحة للتصدير.");
    }
    data.push([
      row.order_number,
      row.created_at,
      String(row.total_items),
      row.status_label,
      row.quantity_review_required ? "مطلوبة" : "لا",
      row.payment_update_requested ? "تعليمات السداد مطلوبة" : "لا يوجد طلب متابعة سداد",
    ]);
  }

  return "\uFEFF" + data.map((row) => row.map(csvCell).join(",")).join("\r\n") + "\r\n";
}
