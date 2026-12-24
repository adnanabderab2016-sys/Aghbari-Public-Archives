import type { CustomerServicePortalCase } from "./customer-service-portal";

const TYPE_LABELS: Record<CustomerServicePortalCase["caseType"], string> = {
  complaint: "شكوى",
  inquiry: "استفسار",
  service_request: "طلب خدمة",
  delivery_issue: "مشكلة تسليم",
  other: "أخرى",
};
const PRIORITY_LABELS: Record<CustomerServicePortalCase["priority"], string> = {
  low: "منخفضة",
  medium: "متوسطة",
  high: "عالية",
  urgent: "عاجلة",
};
const STATUS_LABELS: Record<CustomerServicePortalCase["status"], string> = {
  open: "مفتوحة",
  in_progress: "قيد المعالجة",
  waiting_customer: "بانتظار ردك",
  resolved: "تم الحل",
  closed: "مغلقة",
};

function csvCell(value: string): string {
  const formulaCandidate = value.replace(/^[\s\u200B\uFEFF]+/u, "");
  const safeValue = /^[=+\-@\t\r]/u.test(formulaCandidate) ? "'" + value : value;
  return '"' + safeValue.replace(/"/g, '""') + '"';
}

/** Export only the public, customer-scoped projection; internal keys and notes are never accepted. */
export function buildCustomerServicePortalCasesCsv(cases: readonly CustomerServicePortalCase[]): string {
  if (cases.length > 5000) throw new Error("قسّم سجل الحالات إلى دفعات؛ الحد الأقصى للتصدير 5000 حالة.");
  const rows: string[][] = [[
    "رقم الحالة",
    "النوع",
    "الأولوية",
    "الحالة",
    "الموضوع",
    "التفاصيل",
    "تاريخ الفتح",
    "آخر تحديث",
    "موعد الاستجابة",
    "أول استجابة",
    "موعد الحل المستهدف",
    "تاريخ الحل",
    "تاريخ الإغلاق",
    "المراسلات الظاهرة للعميل",
  ]];

  for (const item of cases) {
    if (!item.caseCode.trim() || !item.subject.trim() || !item.description.trim() ||
        !TYPE_LABELS[item.caseType] || !PRIORITY_LABELS[item.priority] || !STATUS_LABELS[item.status] ||
        !Array.isArray(item.messages)) {
      throw new Error("بيانات إحدى حالات الخدمة غير مكتملة؛ لم يُنشأ ملف غير موثوق.");
    }
    const conversation = item.messages.map((message) => {
      if (!message.message.trim() || !message.authorName.trim() ||
          (message.authorSide !== "customer" && message.authorSide !== "staff") ||
          !Number.isFinite(Date.parse(message.createdAt))) {
        throw new Error("تحتوي إحدى الحالات على رسالة عامة غير صالحة؛ لم يُنشأ الملف.");
      }
      const author = message.authorSide === "staff" ? "فريق الأغبري" : message.authorName;
      const safeMessage = message.message.split(/\r?\n/u).map((line) => {
        const candidate = line.replace(/^[\s\u200B\uFEFF]+/u, "");
        return /^[=+\-@\t\r]/u.test(candidate) ? "'" + line : line;
      }).join("\n");
      return author + " — " + message.createdAt + "\n" + safeMessage;
    }).join("\n\n");
    rows.push([
      item.caseCode,
      TYPE_LABELS[item.caseType],
      PRIORITY_LABELS[item.priority],
      STATUS_LABELS[item.status],
      item.subject,
      item.description,
      item.createdAt,
      item.updatedAt,
      item.responseDueAt,
      item.firstResponseAt ?? "",
      item.resolutionDueAt,
      item.resolvedAt ?? "",
      item.closedAt ?? "",
      conversation,
    ]);
  }

  return "\uFEFF" + rows.map((row) => row.map(csvCell).join(",")).join("\r\n") + "\r\n";
}
