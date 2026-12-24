// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";

const mocks = vi.hoisted(() => ({
  user: {
    id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
    profileId: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
    name: "عميل اختبار",
    isStaff: false,
    roles: ["customer"],
  },
  rpc: vi.fn(),
  getSession: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  useAuth: () => ({ user: mocks.user, ready: true, sessionRevision: 1 }),
}));
vi.mock("@/components/Login", () => ({ Login: () => <div>تسجيل الدخول</div> }));
vi.mock("@tanstack/react-router", () => ({
  Link: ({ to, children, ...props }: { to: string; children: ReactNode; [key: string]: unknown }) =>
    <a href={to} {...props}>{children}</a>,
}));
vi.mock("@/lib/supabase", () => ({
  supabase: {
    rpc: mocks.rpc,
    auth: { getSession: mocks.getSession },
  },
}));

import { CustomerReturnsPage } from "./CustomerReturnsPage";
import type { CustomerReturnHistoryRecord } from "@/lib/customer-returns";

const USER_ID = mocks.user.id;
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

function rawPage(records: CustomerReturnHistoryRecord[], hasMore: boolean) {
  const last = records[records.length - 1];
  return {
    as_of: AS_OF,
    total_count: 51,
    page_size: 50,
    has_more: hasMore,
    next_cursor: hasMore && last
      ? { created_at: last.request.created_at, id: last.request.id }
      : null,
    requests: records,
    side_effects: "NONE",
  };
}

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("CustomerReturnsPage full CSV export", () => {
  it("downloads all 51 server-filtered return requests across keyset pages", async () => {
    const all = Array.from({ length: 51 }, (_, index) => makeRecord(index));
    const rpcArgs: Array<Record<string, unknown>> = [];
    mocks.rpc.mockImplementation(async (name: string, args: Record<string, unknown>) => {
      expect(name).toBe("list_my_customer_return_history");
      rpcArgs.push(args);
      return args.p_after_id === null
        ? { data: rawPage(all.slice(0, 50), true), error: null }
        : { data: rawPage(all.slice(50), false), error: null };
    });
    mocks.getSession.mockResolvedValue({
      data: { session: { user: { id: USER_ID } } },
      error: null,
    });

    const originalCreate = Object.getOwnPropertyDescriptor(URL, "createObjectURL");
    const originalRevoke = Object.getOwnPropertyDescriptor(URL, "revokeObjectURL");
    const originalAnchorClick = HTMLAnchorElement.prototype.click;
    const blobs: Blob[] = [];
    const createObjectURL = vi.fn((blob: Blob) => {
      blobs.push(blob);
      return "blob:customer-returns-full-export";
    });
    const revokeObjectURL = vi.fn();
    const anchorClick = vi.fn();
    Object.defineProperty(URL, "createObjectURL", { configurable: true, value: createObjectURL });
    Object.defineProperty(URL, "revokeObjectURL", { configurable: true, value: revokeObjectURL });
    HTMLAnchorElement.prototype.click = anchorClick;

    try {
      render(<CustomerReturnsPage />);
      await screen.findByRole("heading", { name: "مرتجعاتي" });
      await waitFor(() => expect(mocks.rpc).toHaveBeenCalledTimes(1));
      const exportButton = await screen.findByRole("button", { name: "تصدير السجل الكامل CSV" });
      expect(exportButton).toBeEnabled();
      fireEvent.click(exportButton);

      await waitFor(() => expect(blobs).toHaveLength(1));
      expect(anchorClick).toHaveBeenCalledTimes(1);
      expect(mocks.getSession).toHaveBeenCalledTimes(2);
      expect(mocks.rpc).toHaveBeenCalledTimes(3);
      expect(rpcArgs[1]).toMatchObject({
        p_after_created_at: null,
        p_after_id: null,
        p_limit: 50,
      });
      expect(rpcArgs[2]).toMatchObject({
        p_after_created_at: all[49].request.created_at,
        p_after_id: all[49].request.id,
        p_limit: 50,
      });

      const csv = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result ?? ""));
        reader.onerror = () => reject(reader.error);
        reader.readAsText(blobs[0], "utf-8");
      });
      expect(csv).toContain('"RET-0051"');
      expect(csv).toContain('"SO-0051"');
      expect(csv).toContain('"ITEM-51"');
      expect(csv).not.toContain(all[0].request.id);
      expect(csv).not.toMatch(/مبلغ|إجمالي|رصيد|سعر/);
      expect(await screen.findByText(/تم تصدير .*طلب إرجاع/)).toBeInTheDocument();
    } finally {
      HTMLAnchorElement.prototype.click = originalAnchorClick;
      if (originalCreate) Object.defineProperty(URL, "createObjectURL", originalCreate);
      else Reflect.deleteProperty(URL, "createObjectURL");
      if (originalRevoke) Object.defineProperty(URL, "revokeObjectURL", originalRevoke);
      else Reflect.deleteProperty(URL, "revokeObjectURL");
    }
  });

  it("does not download when the authenticated customer changes before completion", async () => {
    const all = Array.from({ length: 51 }, (_, index) => makeRecord(index));
    let calls = 0;
    mocks.rpc.mockImplementation(async (_name: string, args: Record<string, unknown>) => {
      calls += 1;
      if (calls === 1) return { data: rawPage(all.slice(0, 50), true), error: null };
      if (calls === 2) return { data: rawPage(all.slice(0, 50), true), error: null };
      return { data: rawPage(all.slice(50), false), error: null };
    });
    let sessionReads = 0;
    mocks.getSession.mockImplementation(async () => ({
      data: { session: { user: { id: ++sessionReads === 1 ? USER_ID : "cccccccc-cccc-4ccc-8ccc-cccccccccccc" } } },
      error: null,
    }));

    const originalCreate = Object.getOwnPropertyDescriptor(URL, "createObjectURL");
    const createObjectURL = vi.fn(() => "blob:must-not-download");
    Object.defineProperty(URL, "createObjectURL", { configurable: true, value: createObjectURL });

    try {
      render(<CustomerReturnsPage />);
      await screen.findByRole("heading", { name: "مرتجعاتي" });
      fireEvent.click(await screen.findByRole("button", { name: "تصدير السجل الكامل CSV" }));
      expect(await screen.findByRole("alert")).toHaveTextContent(/تغير حساب العميل/);
      expect(createObjectURL).not.toHaveBeenCalled();
    } finally {
      if (originalCreate) Object.defineProperty(URL, "createObjectURL", originalCreate);
      else Reflect.deleteProperty(URL, "createObjectURL");
    }
  });

  it("keeps raw PostgREST details out of the customer export error and creates no partial file", async () => {
    const all = Array.from({ length: 51 }, (_, index) => makeRecord(index));
    let calls = 0;
    mocks.rpc.mockImplementation(async () => {
      calls += 1;
      if (calls <= 2) return { data: rawPage(all.slice(0, 50), true), error: null };
      return { data: null, error: { message: "permission denied: internal schema and policy diagnostics" } };
    });
    mocks.getSession.mockResolvedValue({
      data: { session: { user: { id: USER_ID } } },
      error: null,
    });
    const originalCreate = Object.getOwnPropertyDescriptor(URL, "createObjectURL");
    const createObjectURL = vi.fn(() => "blob:must-not-download");
    Object.defineProperty(URL, "createObjectURL", { configurable: true, value: createObjectURL });

    try {
      render(<CustomerReturnsPage />);
      await screen.findByRole("heading", { name: "مرتجعاتي" });
      const exportButton = await screen.findByRole("button", { name: "تصدير السجل الكامل CSV" });
      await waitFor(() => expect(exportButton).toBeEnabled());
      fireEvent.click(exportButton);

      const alert = await screen.findByRole("alert");
      expect(alert).toHaveTextContent("تعذر تحميل صفحات سجل المرتجعات؛ لم يُنشأ ملف جزئي.");
      expect(alert).not.toHaveTextContent("permission denied");
      expect(createObjectURL).not.toHaveBeenCalled();
    } finally {
      if (originalCreate) Object.defineProperty(URL, "createObjectURL", originalCreate);
      else Reflect.deleteProperty(URL, "createObjectURL");
    }
  });

  it("keeps raw PostgREST details private when loading the customer return history", async () => {
    mocks.rpc.mockResolvedValue({
      data: null,
      error: { message: "permission denied: internal schema and policy diagnostics" },
    });

    render(<CustomerReturnsPage />);
    await screen.findByRole("heading", { name: "مرتجعاتي" });
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("تعذر تحميل سجل المرتجعات من حسابك.");
    expect(alert).not.toHaveTextContent("permission denied");
  });
});
