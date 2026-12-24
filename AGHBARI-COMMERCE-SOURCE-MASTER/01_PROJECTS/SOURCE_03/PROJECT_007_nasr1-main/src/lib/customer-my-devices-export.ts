export type CustomerMyDeviceExportRow = {
  asset_name: string;
  manufacturer: string;
  model: string;
  serial_number: string;
  status_label: string;
  product_name: string;
  item_code: string;
  order_number: string;
  invoice_number: string;
  purchase_date: string;
  warranty_provider: string;
  warranty_reference: string;
  warranty_start_date: string;
  warranty_end_date: string;
  coverage_reference: string;
  coverage_start_date: string;
  coverage_end_date: string;
};

function csvCell(value: string): string {
  const formulaCandidate = value.replace(/^[\s\u200B\uFEFF]+/u, "");
  const safeValue = /^[=+\-@\t\r]/u.test(formulaCandidate) ? "'" + value : value;
  return '"' + safeValue.replace(/"/g, '""') + '"';
}

/** Exports the caller-supplied, customer-visible filtered set; no internal ids are accepted. */
export function buildCustomerMyDevicesCsv(rows: readonly CustomerMyDeviceExportRow[]): string {
  if (rows.length > 5000) throw new Error("قسّم قائمة الأجهزة إلى دفعات قبل التصدير؛ الحد الأقصى 5000 جهاز.");
  const data: string[][] = [[
    "الأصل",
    "الشركة المصنعة",
    "الموديل",
    "الرقم التسلسلي",
    "الحالة",
    "الصنف المرتبط",
    "رمز الصنف",
    "رقم الطلب المصدر",
    "رقم الفاتورة المصدر",
    "تاريخ الشراء",
    "مزود الضمان",
    "مرجع الضمان",
    "بداية الضمان",
    "نهاية الضمان",
    "مرجع التغطية",
    "بداية التغطية",
    "نهاية التغطية",
  ]];

  for (const row of rows) {
    if (!row.asset_name.trim() || !row.status_label.trim()) {
      throw new Error("بيانات أحد الأجهزة غير مكتملة؛ لم يُنشأ ملف غير موثوق.");
    }
    data.push([
      row.asset_name,
      row.manufacturer,
      row.model,
      row.serial_number,
      row.status_label,
      row.product_name,
      row.item_code,
      row.order_number,
      row.invoice_number,
      row.purchase_date,
      row.warranty_provider,
      row.warranty_reference,
      row.warranty_start_date,
      row.warranty_end_date,
      row.coverage_reference,
      row.coverage_start_date,
      row.coverage_end_date,
    ]);
  }

  return "\uFEFF" + data.map((row) => row.map(csvCell).join(",")).join("\r\n") + "\r\n";
}
