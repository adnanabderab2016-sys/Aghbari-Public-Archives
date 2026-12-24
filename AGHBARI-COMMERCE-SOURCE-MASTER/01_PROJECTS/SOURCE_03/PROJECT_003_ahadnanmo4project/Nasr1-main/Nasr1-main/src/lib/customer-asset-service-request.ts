export type CustomerAssetServiceContext = {
  assetName: string;
  manufacturer: string | null;
  model: string | null;
  serialNumber: string | null;
  warrantyProvider: string | null;
  warrantyReference: string | null;
  warrantyStartDate: string | null;
  warrantyEndDate: string | null;
};

export type CustomerAssetServiceRequestSearch =
  | { kind: "none" }
  | { kind: "invalid"; message: string }
  | { kind: "valid"; assetId: string };

export type CustomerAssetServiceRequestDraft = {
  subject: string;
  description: string;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const CONTROL_CHARACTERS = /[\u0000-\u001f\u007f]/;

export function readCustomerAssetServiceRequestSearch(search: string): CustomerAssetServiceRequestSearch {
  const params = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  const requests = params.getAll("request");
  const assetIds = params.getAll("asset_id");
  const hasAssetIntent = requests.includes("asset_service") || assetIds.length > 0;
  if (!hasAssetIntent) return { kind: "none" };
  if (requests.length !== 1 || requests[0] !== "asset_service" || assetIds.length !== 1 || !UUID.test(assetIds[0])) {
    return {
      kind: "invalid",
      message: "رابط طلب خدمة الجهاز غير صالح أو غير مكتمل. افتح طلب الخدمة من سجل أجهزتك مرة أخرى.",
    };
  }
  return { kind: "valid", assetId: assetIds[0].toLowerCase() };
}

function safeRequiredText(value: unknown, label: string, maxLength: number): string {
  if (typeof value !== "string") throw new Error("بيانات " + label + " غير صالحة.");
  const normalized = value.trim();
  if (!normalized || normalized.length > maxLength || CONTROL_CHARACTERS.test(normalized)) {
    throw new Error("بيانات " + label + " غير صالحة.");
  }
  return normalized;
}

function safeOptionalText(value: unknown, label: string, maxLength = 160): string | null {
  if (value === null || value === undefined || value === "") return null;
  return safeRequiredText(value, label, maxLength);
}

export function readCustomerAssetServiceContext(value: unknown): CustomerAssetServiceContext {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("لم يُعثر على جهاز مطابق ضمن الأصول المسموح بها لحسابك.");
  }
  const row = value as Record<string, unknown>;
  return {
    assetName: safeRequiredText(row.asset_name, "اسم الجهاز", 160),
    manufacturer: safeOptionalText(row.manufacturer, "الشركة المصنعة"),
    model: safeOptionalText(row.model, "موديل الجهاز"),
    serialNumber: safeOptionalText(row.serial_number, "الرقم التسلسلي"),
    warrantyProvider: safeOptionalText(row.warranty_provider, "مزود الضمان"),
    warrantyReference: safeOptionalText(row.warranty_reference, "مرجع الضمان"),
    warrantyStartDate: safeOptionalText(row.warranty_start_date, "بداية الضمان", 40),
    warrantyEndDate: safeOptionalText(row.warranty_end_date, "نهاية الضمان", 40),
  };
}

export function buildCustomerAssetServiceRequestDraft(asset: CustomerAssetServiceContext): CustomerAssetServiceRequestDraft {
  const lines = [
    ["اسم الجهاز", asset.assetName],
    ["الشركة المصنعة", asset.manufacturer],
    ["الموديل", asset.model],
    ["الرقم التسلسلي", asset.serialNumber],
    ["مزود الضمان", asset.warrantyProvider],
    ["مرجع الضمان", asset.warrantyReference],
    ["بداية الضمان", asset.warrantyStartDate],
    ["نهاية الضمان", asset.warrantyEndDate],
  ].filter((entry): entry is [string, string] => typeof entry[1] === "string" && entry[1].length > 0);
  return {
    subject: ("طلب خدمة للجهاز " + asset.assetName).slice(0, 200),
    description:
      "أرجو فحص الجهاز وتوضيح نتيجة المعاينة والخدمة المناسبة، والتحقق من شروط الضمان قبل أي إصلاح أو استبدال. هذا البلاغ لا يغيّر حالة الأصل أو ملكيته ولا ينشئ مطالبة ضمان أو عملية مالية تلقائيًا.\n\n" +
      "بيانات الجهاز المعروضة من سجل حسابي:\n" +
      lines.map(([label, value]) => label + ": " + value).join("\n"),
  };
}
