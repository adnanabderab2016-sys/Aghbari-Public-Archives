import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/supabase", () => ({
  supabase: {
    auth: { getSession: vi.fn() },
    rpc: vi.fn(),
  },
}));

import {
  collectCustomerReturnHistoryForExport,
  type CustomerReturnHistoryPageArgs,
} from "./customer-returns-export-data";
import { buildCustomerReturnsFullCsv } from "./customer-returns-export";
import type { CustomerReturnHistoryRecord } from "./customer-returns";

const USER_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const AS_OF = "2026-12-14T00:00:00.000Z";

function makeRecord(index: number): CustomerReturnHistoryRecord {
  const createdAt = new Date(Date.UTC(2026, 11, 12, 12, 0, 0) - index * 60_000).toISOString();
  const suffix = String(index + 1).padStart(12, "0");
  return {
    order_id: "11111111-1111-4111-8111-" + suffix,
    order_number: "SO-" + String(index + 1).padStart(4, "0"),
    order_status: "delivered",
    order_created_at: "2026-12-01T10:00:00.000Z",
    request: {
      id: "22222222-2222-4222-8222-" + suffix,
      request_number: "RET-" + String(index + 1).padStart(4, "0"),
      status: "submitted",
      reason: "other",
      notes: null,
      review_note: null,
      customer_cancelled_at: null,
      customer_cancellation_reason: null,
      created_at: createdAt,
      items: [{
        order_item_id: "33333333-3333-4333-8333-" + suffix,
        item_code: "ITEM-" + (index + 1),
        product_name: "صنف " + (index + 1),
        unit: "كرتون",
        requested_quantity: 1,
      }],
    },
  };
}

function rawPage(
  records: CustomerReturnHistoryRecord[],
  totalCount: number,
  hasMore: boolean,
) {
  const last = records[records.length - 1];
  return {
    as_of: AS_OF,
    total_count: totalCount,
    page_size: 50,
    has_more: hasMore,
    next_cursor: hasMore && last
      ? { created_at: last.request.created_at, id: last.request.id }
      : null,
    requests: records,
    side_effects: "NONE",
  };
}

function twoPageReader(totalCountOnSecondPage = 51, secondPage?: CustomerReturnHistoryRecord[]) {
  const all = Array.from({ length: 51 }, (_, index) => makeRecord(index));
  const calls: CustomerReturnHistoryPageArgs[] = [];
  const readPage = vi.fn(async (args: CustomerReturnHistoryPageArgs) => {
    calls.push(args);
    if (args.p_after_id === null) return rawPage(all.slice(0, 50), 51, true);
    return rawPage(secondPage ?? all.slice(50), totalCountOnSecondPage, false);
  });
  return { readPage, calls, all };
}

describe("collectCustomerReturnHistoryForExport", () => {
  beforeEach(() => vi.clearAllMocks());

  it("collects every keyset page, preserves search filters and returns no page-limited export", async () => {
    const { readPage, calls, all } = twoPageReader();
    const result = await collectCustomerReturnHistoryForExport({
      expectedUserId: USER_ID,
      search: "RET-",
      status: "submitted",
      readUser: async () => USER_ID,
      readPage,
    });

    expect(result.totalCount).toBe(51);
    expect(result.records.map((record) => record.request.id)).toEqual(all.map((record) => record.request.id));
    expect(calls).toHaveLength(2);
    expect(calls[0]).toMatchObject({
      p_after_created_at: null,
      p_after_id: null,
      p_limit: 50,
      p_search: "RET-",
      p_status: "submitted",
    });
    expect(calls[1]).toMatchObject({
      p_after_created_at: all[49].request.created_at,
      p_after_id: all[49].request.id,
      p_limit: 50,
      p_search: "RET-",
      p_status: "submitted",
    });
    const csv = buildCustomerReturnsFullCsv(result.records);
    expect(csv).toContain('"RET-0051"');
    expect(csv).toContain('"SO-0051"');
    expect(csv).toContain('"ITEM-51"');
    expect(csv).not.toContain(all[0].request.id);
    expect(csv).not.toMatch(/مبلغ|إجمالي|رصيد|سعر/);
  });

  it("orders PostgreSQL microsecond timestamps before the UUID tie-breaker", async () => {
    const { all } = twoPageReader();
    all[49].request.created_at = "2026-12-12T11:11:00.123456Z";
    all[49].request.id = "22222222-2222-4222-8222-000000000052";
    all[50].request.created_at = "2026-12-12T11:11:00.123455Z";
    all[50].request.id = "22222222-2222-4222-8222-ffffffffffff";
    const readPage = vi.fn(async (args: CustomerReturnHistoryPageArgs) =>
      args.p_after_id === null
        ? rawPage(all.slice(0, 50), 51, true)
        : rawPage(all.slice(50), 51, false),
    );

    const result = await collectCustomerReturnHistoryForExport({
      expectedUserId: USER_ID,
      readUser: async () => USER_ID,
      readPage,
    });

    expect(result.records).toHaveLength(51);
    expect(result.records[50].request.id).toBe(all[50].request.id);
  });

  it("aborts without returning partial rows when the source count changes between pages", async () => {
    const { readPage } = twoPageReader(52);
    await expect(collectCustomerReturnHistoryForExport({
      expectedUserId: USER_ID,
      readUser: async () => USER_ID,
      readPage,
    })).rejects.toThrow(/تغير عدد المرتجعات/);
  });

  it("rejects duplicate request IDs across pages instead of exporting a corrupt file", async () => {
    const { all } = twoPageReader();
    const duplicatePage = [all[49]];
    const readPage = vi.fn(async (args: CustomerReturnHistoryPageArgs) =>
      args.p_after_id === null
        ? rawPage(all.slice(0, 50), 51, true)
        : rawPage(duplicatePage, 51, false),
    );
    await expect(collectCustomerReturnHistoryForExport({
      expectedUserId: USER_ID,
      readUser: async () => USER_ID,
      readPage,
    })).rejects.toThrow(/تكرر طلب إرجاع/);
  });

  it("aborts when the authenticated customer changes before the completed export is returned", async () => {
    const { readPage } = twoPageReader();
    let sessionReads = 0;
    await expect(collectCustomerReturnHistoryForExport({
      expectedUserId: USER_ID,
      readUser: async () => (++sessionReads === 1 ? USER_ID : "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb"),
      readPage,
    })).rejects.toThrow(/تغير حساب العميل/);
    expect(sessionReads).toBe(2);
  });

  it("rejects a short page that still claims more records exist", async () => {
    const { all } = twoPageReader();
    await expect(collectCustomerReturnHistoryForExport({
      expectedUserId: USER_ID,
      readUser: async () => USER_ID,
      readPage: async () => rawPage(all.slice(0, 49), 51, true),
    })).rejects.toThrow(/عدد عناصر صفحة المرتجعات/);
  });
});
