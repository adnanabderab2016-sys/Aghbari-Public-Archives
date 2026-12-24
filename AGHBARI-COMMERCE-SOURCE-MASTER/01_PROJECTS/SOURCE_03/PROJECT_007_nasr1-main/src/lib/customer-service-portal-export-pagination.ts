export type CustomerServiceExportCursor = {
  created_at: string;
  id: string;
};

export type CustomerServiceExportPage<TCase> = {
  asOf: string;
  totalCount: number;
  pageSize: number;
  hasMore: boolean;
  nextCursor: CustomerServiceExportCursor | null;
  cases: TCase[];
};

export function assertCustomerServiceExportAccess(
  initial: { customerId: string; canRead: boolean },
  current?: { customerId: string; canRead: boolean },
): void {
  if (!initial.canRead) {
    throw new Error("لا تملك صلاحية تصدير سجل حالات خدمة هذه الشركة.");
  }
  if (current && (!current.canRead || current.customerId !== initial.customerId)) {
    throw new Error("تغير حساب العميل أو صلاحياته أثناء التصدير؛ أوقفنا إنشاء الملف.");
  }
}

export async function collectCustomerServiceExportPages<TCase extends { id: string }>(input: {
  fetchPage: (cursor: CustomerServiceExportCursor | null) => Promise<CustomerServiceExportPage<TCase>>;
  maxRecords?: number;
  maxPages?: number;
}): Promise<{ asOf: string; cases: TCase[] }> {
  const maxRecords = input.maxRecords ?? 5000;
  const maxPages = input.maxPages ?? 100;
  const exported: TCase[] = [];
  const seen = new Set<string>();
  let cursor: CustomerServiceExportCursor | null = null;
  let expectedCount: number | null = null;
  let asOf = "";
  let pages = 0;

  do {
    const page = await input.fetchPage(cursor);
    if (expectedCount === null) {
      expectedCount = page.totalCount;
      asOf = page.asOf;
      if (expectedCount > maxRecords) {
        throw new Error("يتجاوز سجل الحالات حد التصدير الآمن البالغ 5000 حالة؛ استخدم مرشحًا أضيق.");
      }
    } else if (page.totalCount !== expectedCount) {
      throw new Error("تغير عدد الحالات أثناء التصدير؛ لم يُنشأ ملف جزئي. حدّث السجل وأعد المحاولة.");
    }

    for (const item of page.cases) {
      if (seen.has(item.id)) throw new Error("تكرر سجل حالة أثناء التصدير؛ لم يُنشأ ملف غير مكتمل.");
      seen.add(item.id);
      exported.push(item);
    }

    if (exported.length > maxRecords) {
      throw new Error("يتجاوز سجل الحالات حد التصدير الآمن البالغ 5000 حالة.");
    }
    if (!page.hasMore) break;
    if (!page.nextCursor) throw new Error("تعذر متابعة صفحات سجل الحالات؛ لم يُنشأ ملف جزئي.");

    const nextKey = page.nextCursor.created_at + "|" + page.nextCursor.id;
    const currentKey = cursor ? cursor.created_at + "|" + cursor.id : null;
    if (nextKey === currentKey) throw new Error("لم يتقدم مؤشر سجل الحالات؛ أوقفنا التصدير لمنع التكرار.");
    cursor = page.nextCursor;
    pages += 1;
    if (pages > maxPages) throw new Error("تجاوز تصدير سجل الحالات عدد الصفحات المسموح.");
  } while (true);

  if (exported.length !== (expectedCount ?? 0)) {
    throw new Error("لم تكتمل صفحات سجل الحالات؛ لم يُنشأ ملف ناقص.");
  }

  return { asOf, cases: exported };
}
