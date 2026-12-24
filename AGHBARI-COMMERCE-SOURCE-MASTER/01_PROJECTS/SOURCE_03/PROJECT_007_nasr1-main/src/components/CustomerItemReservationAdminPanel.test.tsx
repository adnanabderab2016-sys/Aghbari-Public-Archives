// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";

const mocks = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock("@/lib/supabase", () => ({ supabase: { rpc: mocks.rpc } }));

import { CustomerItemReservationAdminPanel } from "./CustomerItemReservationAdminPanel";

const customerId = "50000000-0000-4000-8000-000000000001";
const branchId = "60000000-0000-4000-8000-000000000001";
const key = "reservation-admin-key-00000001";

const workspace = {
  customer_id: customerId,
  branches: [{
    branch_id: branchId,
    branch_name: "فرع صنعاء",
    policy_enabled: false,
    hold_duration_minutes: null,
    policy_revision: null,
    assigned_to_customer: false,
  }],
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal("crypto", { randomUUID: vi.fn(() => key) });
  mocks.rpc.mockResolvedValue({ data: workspace, error: null });
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("CustomerItemReservationAdminPanel", () => {
  it("loads tenant-scoped branches and saves a server-confirmed policy", async () => {
    mocks.rpc.mockResolvedValueOnce({ data: workspace, error: null })
      .mockResolvedValueOnce({
        data: {
          branch_id: branchId,
          enabled: true,
          hold_duration_minutes: 45,
          policy_revision: 2,
        },
        error: null,
      });

    render(<CustomerItemReservationAdminPanel customerId={customerId} />);
    expect(await screen.findByText("فرع صنعاء")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("checkbox", { name: "تفعيل سياسة حجز الأصناف في هذا الفرع" }));
    fireEvent.change(screen.getByLabelText("مدة الحجز بالدقائق — فرع صنعاء"), {
      target: { value: "45" },
    });
    fireEvent.click(screen.getByRole("button", { name: "حفظ سياسة الفرع" }));

    await waitFor(() => expect(mocks.rpc).toHaveBeenCalledWith(
      "set_customer_item_reservation_policy",
      {
        p_branch_id: branchId,
        p_enabled: true,
        p_hold_duration_minutes: 45,
        p_idempotency_key: key,
      },
    ));
    expect(await screen.findByRole("status")).toHaveTextContent("تم حفظ سياسة الحجز للفرع فرع صنعاء");
    expect(screen.getByText("إصدار السياسة 2")).toBeInTheDocument();
  });

  it("replays a branch assignment after a lost response with the same idempotency key", async () => {
    let attempts = 0;
    mocks.rpc.mockImplementation(async (name: string) => {
      if (name === "get_admin_customer_item_reservation_settings") {
        return { data: workspace, error: null };
      }
      if (name === "set_customer_item_reservation_branch_access") {
        attempts += 1;
        if (attempts === 1) return { data: null, error: { message: "network lost" } };
        return {
          data: { customer_id: customerId, branch_id: branchId, enabled: true },
          error: null,
        };
      }
      throw new Error("Unexpected RPC: " + name);
    });

    render(<CustomerItemReservationAdminPanel customerId={customerId} />);
    await screen.findByText("فرع صنعاء");
    fireEvent.click(screen.getByRole("checkbox", { name: "السماح لهذا العميل بالحجز من الفرع" }));
    const save = screen.getByRole("button", { name: "حفظ إسناد العميل" });

    fireEvent.click(save);
    expect(await screen.findByRole("alert")).toHaveTextContent("network lost");
    fireEvent.click(save);

    await waitFor(() => expect(attempts).toBe(2));
    const accessCalls = mocks.rpc.mock.calls.filter((call) =>
      call[0] === "set_customer_item_reservation_branch_access");
    expect(accessCalls).toHaveLength(2);
    expect(accessCalls[0][1].p_idempotency_key).toBe(accessCalls[1][1].p_idempotency_key);
    expect(await screen.findByRole("status")).toHaveTextContent("تم إسناد الفرع فرع صنعاء إلى العميل.");
  });

  it("replays a policy change after a lost response with the same idempotency key", async () => {
    let attempts = 0;
    mocks.rpc.mockImplementation(async (name: string) => {
      if (name === "get_admin_customer_item_reservation_settings") {
        return { data: workspace, error: null };
      }
      if (name === "set_customer_item_reservation_policy") {
        attempts += 1;
        if (attempts === 1) return { data: null, error: { message: "network lost" } };
        return {
          data: {
            branch_id: branchId,
            enabled: true,
            hold_duration_minutes: 45,
            policy_revision: 2,
          },
          error: null,
        };
      }
      throw new Error("Unexpected RPC: " + name);
    });

    render(<CustomerItemReservationAdminPanel customerId={customerId} />);
    await screen.findByText("فرع صنعاء");
    fireEvent.click(screen.getByRole("checkbox", { name: "تفعيل سياسة حجز الأصناف في هذا الفرع" }));
    fireEvent.change(screen.getByLabelText("مدة الحجز بالدقائق — فرع صنعاء"), {
      target: { value: "45" },
    });
    const save = screen.getByRole("button", { name: "حفظ سياسة الفرع" });
    fireEvent.click(save);
    expect(await screen.findByRole("alert")).toHaveTextContent("network lost");
    fireEvent.click(save);

    await waitFor(() => expect(attempts).toBe(2));
    const policyCalls = mocks.rpc.mock.calls.filter((call) =>
      call[0] === "set_customer_item_reservation_policy");
    expect(policyCalls).toHaveLength(2);
    expect(policyCalls[0][1].p_idempotency_key).toBe(policyCalls[1][1].p_idempotency_key);
    expect(await screen.findByRole("status")).toHaveTextContent("تم حفظ سياسة الحجز للفرع فرع صنعاء");
  });

  it("hides the admin panel when the server denies the reservation capability", async () => {
    mocks.rpc.mockResolvedValue({
      data: null,
      error: { code: "42501", message: "permission denied" },
    });

    render(<CustomerItemReservationAdminPanel customerId={customerId} />);
    await waitFor(() => expect(
      screen.queryByRole("region", { name: "إعدادات حجز الأصناف للعميل" }),
    ).not.toBeInTheDocument());
  });

  it("shows paged, server-backed reservation history with the exact customer cursor", async () => {
    const firstCursor = {
      created_at: "2026-12-11T10:00:00.000Z",
      id: "90000000-0000-4000-8000-000000000011",
    };
    let pageCalls = 0;
    mocks.rpc.mockImplementation(async (name: string, args: Record<string, unknown>) => {
      if (name === "get_admin_customer_item_reservation_settings") {
        return { data: workspace, error: null };
      }
      if (name === "get_admin_customer_item_reservations") {
        pageCalls += 1;
        if (pageCalls === 1) {
          return {
            data: {
              customer_id: customerId,
              reservations: [{
                reservation_id: "90000000-0000-4000-8000-000000000010",
                product_id: "70000000-0000-4000-8000-000000000001",
                product_name: "منتج اختبار الحجز",
                item_code: "RES-001",
                branch_id: branchId,
                branch_name: "فرع صنعاء",
                quantity: 3,
                unit_name: "حبة",
                status: "converted",
                created_at: "2026-12-11T10:01:00.000Z",
                expires_at: "2026-12-11T10:31:00.000Z",
                finished_at: "2026-12-11T10:02:00.000Z",
                linked_order_id: "91000000-0000-4000-8000-000000000010",
                order_number: "RES-ORDER-10",
              }],
              has_more: true,
              next_cursor: firstCursor,
            },
            error: null,
          };
        }
        return {
          data: {
            customer_id: customerId,
            reservations: [{
              reservation_id: "90000000-0000-4000-8000-000000000009",
              product_id: "70000000-0000-4000-8000-000000000001",
              product_name: "منتج اختبار الحجز",
              item_code: "RES-001",
              branch_id: branchId,
              branch_name: "فرع صنعاء",
              quantity: 1,
              unit_name: "حبة",
              status: "expired",
              created_at: "2026-12-11T09:00:00.000Z",
              expires_at: "2026-12-11T09:30:00.000Z",
              finished_at: "2026-12-11T09:30:00.000Z",
              linked_order_id: null,
              order_number: null,
            }],
            has_more: false,
            next_cursor: null,
          },
          error: null,
        };
      }
      throw new Error("Unexpected RPC: " + name + " " + JSON.stringify(args));
    });

    render(<CustomerItemReservationAdminPanel customerId={customerId} />);
    await screen.findByText("فرع صنعاء");
    fireEvent.click(screen.getByRole("button", { name: "عرض سجل حجوزات العميل" }));

    expect(await screen.findByText("منتج اختبار الحجز")).toBeInTheDocument();
    expect(screen.getByText("مرتبط بطلب")).toBeInTheDocument();
    expect(screen.getByText("رقم الطلب: RES-ORDER-10")).toBeInTheDocument();

    const loadMore = await screen.findByRole("button", { name: "تحميل المزيد من الحجوزات" });
    fireEvent.click(loadMore);
    expect(await screen.findByText("منتهي")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "تحميل المزيد من الحجوزات" })).not.toBeInTheDocument();

    const calls = mocks.rpc.mock.calls.filter((call) => call[0] === "get_admin_customer_item_reservations");
    expect(pageCalls).toBe(2);
    expect(calls[0][1]).toEqual({
      p_customer_id: customerId,
      p_limit: 25,
      p_before_created_at: null,
      p_before_id: null,
    });
    expect(calls[1][1]).toEqual({
      p_customer_id: customerId,
      p_limit: 25,
      p_before_created_at: firstCursor.created_at,
      p_before_id: firstCursor.id,
    });
  });

  it("rejects reservation history returned for a different customer", async () => {
    mocks.rpc.mockImplementation(async (name: string) => {
      if (name === "get_admin_customer_item_reservation_settings") {
        return { data: workspace, error: null };
      }
      if (name === "get_admin_customer_item_reservations") {
        return {
          data: {
            customer_id: "50000000-0000-4000-8000-000000000099",
            reservations: [],
            has_more: false,
            next_cursor: null,
          },
          error: null,
        };
      }
      throw new Error("Unexpected RPC: " + name);
    });

    render(<CustomerItemReservationAdminPanel customerId={customerId} />);
    await screen.findByText("فرع صنعاء");
    fireEvent.click(screen.getByRole("button", { name: "عرض سجل حجوزات العميل" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("لا تخص العميل الحالي");
    expect(screen.queryByText("منتج اختبار الحجز")).not.toBeInTheDocument();
  });

  it("rejects a readback for a different customer instead of rendering foreign branch data", async () => {
    mocks.rpc.mockResolvedValue({
      data: { ...workspace, customer_id: "50000000-0000-4000-8000-000000000099" },
      error: null,
    });

    render(<CustomerItemReservationAdminPanel customerId={customerId} />);
    expect(await screen.findByRole("alert")).toHaveTextContent("لا تخص هذا العميل");
    expect(screen.queryByText("فرع صنعاء")).not.toBeInTheDocument();
  });
});
