import { supabase } from "@/lib/supabase";
import { buildCustomerMyDevicesCsv, type CustomerMyDeviceExportRow } from "./customer-my-devices-export";

type AssetStatus =
  | "active" | "under_maintenance" | "under_repair" | "replaced" | "retired" | "lost" | "returned";

type CustomerAssetRow = {
  id: string;
  product_id: string | null;
  source_order_id: string | null;
  source_invoice_id: string | null;
  asset_name: string;
  manufacturer: string | null;
  model: string | null;
  serial_number: string | null;
  purchase_date: string | null;
  warranty_provider: string | null;
  warranty_reference: string | null;
  warranty_start_date: string | null;
  warranty_end_date: string | null;
  coverage_reference: string | null;
  coverage_start_date: string | null;
  coverage_end_date: string | null;
  status: AssetStatus;
  created_at: string;
  updated_at: string;
};
type ProductReference = { id: string; name: string; item_code: string | null };
type OrderReference = { id: string; order_number: string };
type InvoiceReference = { id: string; invoice_number: string };

const PAGE_SIZE = 50;
const LOOKUP_BATCH_SIZE = 100;
const ASSET_COLUMNS = [
  "id","product_id","source_order_id","source_invoice_id","asset_name",
  "manufacturer","model","serial_number","purchase_date","warranty_provider",
  "warranty_reference","warranty_start_date","warranty_end_date","coverage_reference",
  "coverage_start_date","coverage_end_date","status","created_at","updated_at",
].join(",");

function uniqueIds(values: Array<string | null>): string[] {
  return Array.from(new Set(values.filter((value): value is string => Boolean(value))));
}

function chunks<T>(values: T[], size: number): T[][] {
  const result: T[][] = [];
  for (let index = 0; index < values.length; index += size) {
    result.push(values.slice(index, index + size));
  }
  return result;
}

async function assertSameAuthenticatedUser(expectedUserId: string): Promise<void> {
  const { data, error } = await supabase.auth.getSession();
  if (error || !expectedUserId || data.session?.user.id !== expectedUserId) {
    throw new Error("تغير حساب العميل أو انتهت جلسته أثناء تجهيز التصدير؛ لم يُنشأ ملف.");
  }
}

async function fetchAllCustomerAssets(): Promise<CustomerAssetRow[]> {
  const first = await supabase
    .from("customer_assets")
    .select(ASSET_COLUMNS, { count: "exact" })
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range(0, PAGE_SIZE - 1);

  if (first.error) throw first.error;
  if (first.count === null || first.count === undefined) {
    throw new Error("تعذر التحقق من اكتمال عدد أصول حسابك؛ لم يُنشأ ملف جزئي.");
  }
  const expectedCount = first.count;
  if (expectedCount > 5000) {
    throw new Error("يتجاوز سجل الأصول حد التصدير الآمن البالغ 5000 جهاز؛ استخدم مرشحًا أضيق.");
  }

  const collected = (first.data ?? []) as unknown as CustomerAssetRow[];
  const seen = new Set(collected.map((asset) => asset.id));
  if (seen.size !== collected.length || collected.length !== Math.min(expectedCount, PAGE_SIZE)) {
    throw new Error("لم تكتمل الصفحة الأولى من سجل الأصول؛ أوقفنا التصدير لمنع ملف ناقص.");
  }

  for (let offset = PAGE_SIZE; offset < expectedCount; offset += PAGE_SIZE) {
    const result = await supabase
      .from("customer_assets")
      .select(ASSET_COLUMNS, { count: "exact" })
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .range(offset, Math.min(offset + PAGE_SIZE - 1, expectedCount - 1));

    if (result.error) throw result.error;
    if (result.count !== expectedCount) {
      throw new Error("تغير عدد الأصول أثناء التصدير؛ حدّث سجل الأجهزة وأعد المحاولة.");
    }

    const page = (result.data ?? []) as unknown as CustomerAssetRow[];
    const expectedPageSize = Math.min(PAGE_SIZE, expectedCount - offset);
    if (page.length !== expectedPageSize) {
      throw new Error("تعذر تحميل صفحة كاملة من سجل الأصول؛ لم يُنشأ ملف جزئي.");
    }
    for (const asset of page) {
      if (seen.has(asset.id)) {
        throw new Error("تكرر أصل أثناء التصدير؛ أوقفنا إنشاء ملف غير مكتمل.");
      }
      seen.add(asset.id);
      collected.push(asset);
    }
  }

  if (collected.length !== expectedCount) {
    throw new Error("لم تكتمل صفحات سجل الأصول؛ لم يُنشأ ملف ناقص.");
  }
  return collected;
}

async function fetchProductReferences(ids: string[]): Promise<Record<string, ProductReference>> {
  const result: Record<string, ProductReference> = {};
  for (const batch of chunks(ids, LOOKUP_BATCH_SIZE)) {
    const response = await supabase.from("products").select("id,name,item_code").in("id", batch);
    if (response.error) throw new Error("تعذر تحميل مراجع أصناف الأجهزة؛ لم يُنشأ ملف جزئي.");
    for (const row of (response.data ?? []) as ProductReference[]) result[row.id] = row;
  }
  return result;
}

async function fetchOrderReferences(ids: string[]): Promise<Record<string, OrderReference>> {
  const result: Record<string, OrderReference> = {};
  for (const batch of chunks(ids, LOOKUP_BATCH_SIZE)) {
    const response = await supabase.from("orders").select("id,order_number").in("id", batch);
    if (response.error) throw new Error("تعذر تحميل مراجع طلبات الأجهزة؛ لم يُنشأ ملف جزئي.");
    for (const row of (response.data ?? []) as OrderReference[]) result[row.id] = row;
  }
  return result;
}

async function fetchInvoiceReferences(ids: string[]): Promise<Record<string, InvoiceReference>> {
  const result: Record<string, InvoiceReference> = {};
  for (const batch of chunks(ids, LOOKUP_BATCH_SIZE)) {
    const response = await supabase.from("customer_invoices").select("id,invoice_number").in("id", batch);
    if (response.error) throw new Error("تعذر تحميل مراجع فواتير الأجهزة؛ لم يُنشأ ملف جزئي.");
    for (const row of (response.data ?? []) as InvoiceReference[]) result[row.id] = row;
  }
  return result;
}

const STATUS_LABELS: Record<AssetStatus, string> = {
  active: "يعمل",
  under_maintenance: "قيد الصيانة",
  under_repair: "قيد الإصلاح",
  replaced: "مستبدل",
  retired: "خارج الخدمة",
  lost: "مفقود",
  returned: "مُعاد",
};

export async function exportAllCustomerMyDevices(input: {
  expectedUserId: string;
  search?: string;
  status?: AssetStatus | "all";
}): Promise<{ csv: string; exportedCount: number; totalCount: number }> {
  await assertSameAuthenticatedUser(input.expectedUserId);
  const assets = await fetchAllCustomerAssets();

  const productIds = uniqueIds(assets.map((asset) => asset.product_id));
  const orderIds = uniqueIds(assets.map((asset) => asset.source_order_id));
  const invoiceIds = uniqueIds(assets.map((asset) => asset.source_invoice_id));
  const [products, orders, invoices] = await Promise.all([
    fetchProductReferences(productIds),
    fetchOrderReferences(orderIds),
    fetchInvoiceReferences(invoiceIds),
  ]);

  const query = (input.search ?? "").trim().slice(0, 120).toLocaleLowerCase();
  const status = input.status ?? "all";
  const filtered = assets.filter((asset) => {
    if (status !== "all" && asset.status !== status) return false;
    if (!query) return true;
    const product = asset.product_id ? products[asset.product_id] : undefined;
    const order = asset.source_order_id ? orders[asset.source_order_id] : undefined;
    const invoice = asset.source_invoice_id ? invoices[asset.source_invoice_id] : undefined;
    return [
      asset.asset_name,
      asset.manufacturer,
      asset.model,
      asset.serial_number,
      product?.name,
      product?.item_code,
      order?.order_number,
      invoice?.invoice_number,
    ].some((value) => (value ?? "").toLocaleLowerCase().includes(query));
  });

  const rows: CustomerMyDeviceExportRow[] = filtered.map((asset) => ({
    asset_name: asset.asset_name,
    manufacturer: asset.manufacturer ?? "",
    model: asset.model ?? "",
    serial_number: asset.serial_number ?? "",
    status_label: STATUS_LABELS[asset.status] ?? "حالة غير معروفة",
    product_name: asset.product_id ? products[asset.product_id]?.name ?? "غير مرتبط بصنف ظاهر" : "غير مرتبط بصنف",
    item_code: asset.product_id ? products[asset.product_id]?.item_code ?? "" : "",
    order_number: asset.source_order_id ? orders[asset.source_order_id]?.order_number ?? "طلب مرتبط؛ مرجعه غير متاح" : "",
    invoice_number: asset.source_invoice_id ? invoices[asset.source_invoice_id]?.invoice_number ?? "فاتورة مرتبطة؛ مرجعها غير متاح" : "",
    purchase_date: asset.purchase_date ?? "",
    warranty_provider: asset.warranty_provider ?? "",
    warranty_reference: asset.warranty_reference ?? "",
    warranty_start_date: asset.warranty_start_date ?? "",
    warranty_end_date: asset.warranty_end_date ?? "",
    coverage_reference: asset.coverage_reference ?? "",
    coverage_start_date: asset.coverage_start_date ?? "",
    coverage_end_date: asset.coverage_end_date ?? "",
  }));

  await assertSameAuthenticatedUser(input.expectedUserId);
  return {
    csv: buildCustomerMyDevicesCsv(rows),
    exportedCount: rows.length,
    totalCount: assets.length,
  };
}
