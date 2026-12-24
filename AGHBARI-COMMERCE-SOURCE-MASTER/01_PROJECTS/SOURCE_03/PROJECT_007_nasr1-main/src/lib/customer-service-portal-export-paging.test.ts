import { describe, expect, it } from "vitest";
import {
  assertCustomerServiceExportAccess,
  collectCustomerServiceExportPages,
  type CustomerServiceExportPage,
} from "./customer-service-portal-export-pagination";

const customerId = "a0000000-0000-4000-8000-000000000100";

function caseRow(index: number) {
  return {
    id: "b0000000-0000-4000-8000-" + String(index + 1).padStart(12, "0"),
    caseCode: "SRV-2026-" + String(index + 1).padStart(4, "0"),
  };
}

function page(rows: ReturnType<typeof caseRow>[], totalCount: number, hasMore: boolean): CustomerServiceExportPage<ReturnType<typeof caseRow>> {
  const last = rows[rows.length - 1];
  return {
    asOf: "2026-12-11T00:00:00.000Z",
    totalCount,
    pageSize: 50,
    hasMore,
    nextCursor: hasMore && last ? {
      created_at: new Date(Date.UTC(2026, 11, 10, 0, 0, 0) - (Number(last.id.slice(-12)) - 1) * 1000).toISOString(),
      id: last.id,
    } : null,
    cases: rows,
  };
}

describe("customer service export paging", () => {
  it("reads all filtered cursor pages without repeating or skipping rows", async () => {
    const firstRows = Array.from({ length: 50 }, (_, index) => caseRow(index));
    const lastRows = [caseRow(50)];
    const requests: Array<{ created_at: string; id: string } | null> = [];
    const result = await collectCustomerServiceExportPages({
      fetchPage: async (cursor) => {
        requests.push(cursor);
        return cursor === null ? page(firstRows, 51, true) : page(lastRows, 51, false);
      },
    });

    expect(result.cases).toHaveLength(51);
    expect(result.cases[0].caseCode).toBe("SRV-2026-0001");
    expect(result.cases[50].caseCode).toBe("SRV-2026-0051");
    expect(requests).toHaveLength(2);
    expect(requests[0]).toBeNull();
    expect(requests[1]).toEqual({
      created_at: page(firstRows, 51, true).nextCursor?.created_at,
      id: firstRows[49].id,
    });
  });

  it("fails closed when the initial or refreshed customer context cannot read the cases", () => {
    expect(() => assertCustomerServiceExportAccess({ customerId, canRead: false }))
      .toThrow(/لا تملك صلاحية تصدير/);
    expect(() => assertCustomerServiceExportAccess(
      { customerId, canRead: true },
      { customerId, canRead: false },
    )).toThrow(/تغير حساب العميل أو صلاحياته/);
  });

  it("rejects account switching during a long-running export", () => {
    expect(() => assertCustomerServiceExportAccess(
      { customerId, canRead: true },
      { customerId: "a0000000-0000-4000-8000-000000000999", canRead: true },
    )).toThrow(/تغير حساب العميل أو صلاحياته/);
  });

  it("does not return partial pages when the total changes or the cursor is missing", async () => {
    const firstRows = Array.from({ length: 50 }, (_, index) => caseRow(index));
    await expect(collectCustomerServiceExportPages({
      fetchPage: async (cursor) => cursor === null
        ? page(firstRows, 51, true)
        : page([caseRow(50)], 52, false),
    })).rejects.toThrow(/تغير عدد الحالات/);

    await expect(collectCustomerServiceExportPages({
      fetchPage: async () => ({ ...page(firstRows, 51, true), nextCursor: null }),
    })).rejects.toThrow(/لم يُنشأ ملف جزئي/);
  });

  it("rejects duplicate rows, non-advancing cursors and exports over 5000 rows", async () => {
    const first = caseRow(0);
    await expect(collectCustomerServiceExportPages({
      fetchPage: async () => ({
        asOf: "2026-12-11T00:00:00.000Z",
        totalCount: 2,
        pageSize: 50,
        hasMore: false,
        nextCursor: null,
        cases: [first, first],
      }),
    })).rejects.toThrow(/تكرر سجل حالة/);

    const repeatedCursor = { created_at: "2026-12-10T00:00:00.000Z", id: first.id };
    await expect(collectCustomerServiceExportPages({
      fetchPage: async () => ({
        asOf: "2026-12-11T00:00:00.000Z",
        totalCount: 1,
        pageSize: 50,
        hasMore: true,
        nextCursor: repeatedCursor,
        cases: [first],
      }),
    })).rejects.toThrow(/تكرر سجل حالة|لم يُنشأ ملف ناقص|مؤشر/);

    await expect(collectCustomerServiceExportPages({
      fetchPage: async () => ({
        asOf: "2026-12-11T00:00:00.000Z",
        totalCount: 5001,
        pageSize: 50,
        hasMore: false,
        nextCursor: null,
        cases: [],
      }),
    })).rejects.toThrow(/5000/);
  });
});
