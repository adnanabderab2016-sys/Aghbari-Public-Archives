import { supabase } from "@/lib/supabase";
import {
  compareCustomerReturnHistoryTimestampsExact,
  readCustomerReturnHistoryPage,
  type CustomerReturnHistoryCursor,
  type CustomerReturnHistoryRecord,
} from "@/lib/customer-returns";

export const CUSTOMER_RETURN_EXPORT_PAGE_SIZE = 50;
export const CUSTOMER_RETURN_EXPORT_MAX_RECORDS = 5000;
const MAX_EXPORT_PAGES = CUSTOMER_RETURN_EXPORT_MAX_RECORDS / CUSTOMER_RETURN_EXPORT_PAGE_SIZE;

export type CustomerReturnHistoryPageArgs = {
  p_after_created_at: string | null;
  p_after_id: string | null;
  p_limit: number;
  p_search: string | null;
  p_status: string | null;
};

type CollectInput = {
  expectedUserId: string;
  search?: string;
  status?: string;
  readUser: () => Promise<string | null>;
  readPage: (args: CustomerReturnHistoryPageArgs) => Promise<unknown>;
};

function isStrictlyBeforeCursor(
  record: CustomerReturnHistoryRecord,
  cursor: CustomerReturnHistoryCursor,
): boolean {
  const timestampOrder = compareCustomerReturnHistoryTimestampsExact(record.request.created_at, cursor.created_at);
  return timestampOrder < 0 ||
    (timestampOrder === 0 && record.request.id.toLowerCase() < cursor.id.toLowerCase());
}

/**
 * Loads every matching customer return page or fails closed. The caller receives
 * no records until the full keyset walk, count checks and session revalidation pass.
 */
export async function collectCustomerReturnHistoryForExport(
  input: CollectInput,
): Promise<{ records: CustomerReturnHistoryRecord[]; totalCount: number }> {
  const assertSameUser = async () => {
    const currentUserId = await input.readUser();
    if (!input.expectedUserId || currentUserId !== input.expectedUserId) {
      throw new Error("تغير حساب العميل أو انتهت جلسته أثناء تجهيز التصدير؛ لم يُنشأ ملف.");
    }
  };

  await assertSameUser();

  const search = (input.search ?? "").trim().slice(0, 120);
  const status = (input.status ?? "").trim();
  const records: CustomerReturnHistoryRecord[] = [];
  const seenIds = new Set<string>();
  let cursor: CustomerReturnHistoryCursor | null = null;
  let expectedTotal: number | null = null;

  for (let pageNumber = 0; pageNumber < MAX_EXPORT_PAGES; pageNumber += 1) {
    const parsed = readCustomerReturnHistoryPage(await input.readPage({
      p_after_created_at: cursor?.created_at ?? null,
      p_after_id: cursor?.id ?? null,
      p_limit: CUSTOMER_RETURN_EXPORT_PAGE_SIZE,
      p_search: search || null,
      p_status: status || null,
    }));

    if (parsed.page_size !== CUSTOMER_RETURN_EXPORT_PAGE_SIZE) {
      throw new Error("أعاد الخادم حجم صفحة غير متوقع؛ أوقفنا التصدير لمنع ملف ناقص.");
    }
    if (expectedTotal === null) {
      expectedTotal = parsed.total_count;
      if (expectedTotal > CUSTOMER_RETURN_EXPORT_MAX_RECORDS) {
        throw new Error("يتجاوز سجل المرتجعات حد التصدير الآمن البالغ 5000 طلب؛ استخدم مرشحًا أضيق.");
      }
    } else if (parsed.total_count !== expectedTotal) {
      throw new Error("تغير عدد المرتجعات أثناء التصدير؛ حدّث السجل وأعد المحاولة.");
    }

    if (records.length + parsed.requests.length > expectedTotal) {
      throw new Error("تجاوزت صفحات المرتجعات العدد المؤكد من الخادم؛ لم يُنشأ ملف.");
    }

    for (const record of parsed.requests) {
      if (seenIds.has(record.request.id)) {
        throw new Error("تكرر طلب إرجاع بين الصفحات؛ أوقفنا التصدير لمنع ملف غير موثوق.");
      }
      if (cursor && records.length === 0) {
        throw new Error("مؤشر تصدير المرتجعات غير صالح.");
      }
      if (cursor && records.length > 0 && record === parsed.requests[0] &&
          !isStrictlyBeforeCursor(record, cursor)) {
        throw new Error("لم يتقدم مؤشر سجل المرتجعات إلى سجلات أقدم؛ لم يُنشأ ملف.");
      }
      seenIds.add(record.request.id);
      records.push(record);
    }

    if (!parsed.has_more) {
      if (records.length !== expectedTotal) {
        throw new Error("لم تكتمل صفحات سجل المرتجعات؛ لم يُنشأ ملف جزئي.");
      }
      await assertSameUser();
      return { records, totalCount: expectedTotal };
    }

    if (!parsed.next_cursor || parsed.requests.length !== CUSTOMER_RETURN_EXPORT_PAGE_SIZE) {
      throw new Error("أعاد الخادم مؤشرًا غير مكتمل لصفحة المرتجعات التالية.");
    }
    if (cursor) {
      const nextOrder = compareCustomerReturnHistoryTimestampsExact(parsed.next_cursor.created_at, cursor.created_at);
      if (nextOrder > 0 ||
          (nextOrder === 0 && parsed.next_cursor.id.toLowerCase() >= cursor.id.toLowerCase())) {
        throw new Error("لم يتقدم مؤشر سجل المرتجعات إلى سجلات أقدم؛ أوقفنا التصدير.");
      }
    }
    cursor = parsed.next_cursor;
  }

  throw new Error("تجاوز سجل المرتجعات عدد الصفحات الآمن؛ استخدم مرشحًا أضيق.");
}

export async function exportAllCustomerReturns(input: {
  expectedUserId: string;
  search?: string;
  status?: string;
}): Promise<{ records: CustomerReturnHistoryRecord[]; totalCount: number }> {
  return collectCustomerReturnHistoryForExport({
    ...input,
    readUser: async () => {
      const { data, error } = await supabase.auth.getSession();
      if (error) return null;
      return data.session?.user.id ?? null;
    },
    readPage: async (args) => {
      const { data, error } = await supabase.rpc("list_my_customer_return_history", args);
      if (error) {
        throw new Error("تعذر تحميل صفحات سجل المرتجعات؛ لم يُنشأ ملف جزئي.");
      }
      return data;
    },
  });
}
