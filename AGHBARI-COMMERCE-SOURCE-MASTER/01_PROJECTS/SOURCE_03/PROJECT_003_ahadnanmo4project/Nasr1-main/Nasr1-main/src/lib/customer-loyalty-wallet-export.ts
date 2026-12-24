import type { CustomerLoyaltyWallet, CustomerLoyaltyHistoryEntry } from "./customer-loyalty-wallet";

const SOURCE_LABELS = {
  APP_ONLY: "دفتر متجر الأغبري",
  ONYX: "Onyx Pro",
  MUTAKAMEL: "المتكامل",
} as const;

const EVENT_LABELS: Record<CustomerLoyaltyHistoryEntry["eventType"], string> = {
  payment_recorded: "نقاط مقابل فاتورة مسددة",
  credit_memo_posted: "تسوية نقاط بسبب مرتجع معتمد",
  credit_memo_reversed: "عكس تسوية المرتجع",
};

function csvCell(value: string): string {
  const candidate = value.replace(/^[\s\u200B\uFEFF]+/u, "");
  const safe = /^[=+\-@\t\r]/u.test(candidate) ? "'" + value : value;
  return '"' + safe.replace(/"/g, '""') + '"';
}

/** Exports only the server-returned recent history; it never implies this is the full ledger. */
export function buildCustomerLoyaltyHistoryCsv(wallet: CustomerLoyaltyWallet): string {
  if (wallet.status !== "AVAILABLE" || wallet.redemptionEnabled !== false ||
      wallet.sourceMode !== "APP_ONLY" ||
      (wallet.sourceAsOf !== null && !Number.isFinite(Date.parse(wallet.sourceAsOf))) ||
      !Number.isFinite(Date.parse(wallet.asOf)) ||
      wallet.history.length > 50) {
    throw new Error("لا يمكن تصدير سجل نقاط غير متاح أو غير مكتمل من المصدر المعتمد.");
  }

  const rows: string[][] = [
    ["تقرير محفظة نقاط الولاء", "أحدث الحركات المعتمدة فقط"],
    ["مصدر الحساب", SOURCE_LABELS[wallet.sourceMode]],
    ["وقت لقطة المصدر (UTC)", wallet.sourceAsOf ?? "غير محدد من مصدر الحساب"],
    ["وقت قراءة المحفظة (UTC)", wallet.asOf],
    ["نطاق التقرير", "أحدث " + wallet.history.length + " حركة أعادها الخادم؛ ليس كشفاً كاملاً للدفتر"],
    [],
    ["التاريخ (UTC)", "العملة", "نوع الحركة", "تغير النقاط", "البيان"],
  ];

  for (const entry of wallet.history) {
    if (!EVENT_LABELS[entry.eventType] ||
        !/^[A-Z]{3}$/.test(entry.currency) ||
        !/^-?\d+(?:\.\d{1,4})?$/.test(entry.pointsDelta) ||
        !Number.isFinite(Date.parse(entry.occurredAt)) ||
        !entry.description.trim()) {
      throw new Error("تحتوي لقطة حركات النقاط على بيانات غير صالحة؛ لم يُنشأ الملف.");
    }
    rows.push([
      entry.occurredAt,
      entry.currency,
      EVENT_LABELS[entry.eventType],
      entry.pointsDelta,
      entry.description,
    ]);
  }

  return "\uFEFF" + rows.map((row) => row.map(csvCell).join(",")).join("\r\n") + "\r\n";
}
