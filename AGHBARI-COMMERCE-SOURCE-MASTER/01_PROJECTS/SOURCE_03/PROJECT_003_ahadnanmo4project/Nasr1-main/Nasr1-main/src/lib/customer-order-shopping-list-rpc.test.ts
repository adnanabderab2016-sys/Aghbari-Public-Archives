import { beforeEach, describe, expect, it, vi } from "vitest";
import { saveCustomerOrderShoppingList } from "@/lib/customer-order-shopping-list-rpc";
import { supabase } from "@/lib/supabase";

vi.mock("@/lib/supabase", () => ({ supabase: { rpc: vi.fn() } }));

const orderId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const productId = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const listId = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
const persistedList = {
  id: listId,
  name: "إعادة طلب الأسبوع",
  category: "custom",
  is_draft: false,
  status: "active",
  recurrence: "none",
  next_run_on: null,
  timezone: "Asia/Aden",
  created_at: "2026-12-10T00:00:00.000Z",
  updated_at: "2026-12-10T00:00:00.000Z",
  created_by_profile_id: "dddddddd-dddd-4ddd-8ddd-dddddddddddd",
  can_edit: true,
  items: [],
  shares: [],
  runs: [],
};

const validLine = {
  product_id: productId.toUpperCase(),
  quantity: 3,
  unit_name: "كرتون",
  base_units_per_unit: 4,
};

beforeEach(() => vi.mocked(supabase.rpc).mockReset());

describe("customer order -> shopping list RPC client contract", () => {
  it("calls the idempotent server RPC with normalized validated lines and returns the persisted list ID", async () => {
    vi.mocked(supabase.rpc)
      .mockResolvedValueOnce({ data: listId, error: null } as never)
      .mockResolvedValueOnce({ data: [persistedList], error: null } as never);

    await expect(saveCustomerOrderShoppingList({
      sourceOrderId: orderId.toUpperCase(),
      name: "  إعادة طلب الأسبوع  ",
      items: [validLine],
    })).resolves.toBe(listId);

    expect(supabase.rpc).toHaveBeenCalledWith("save_customer_order_shopping_list", {
      p_source_order_id: orderId,
      p_name: "إعادة طلب الأسبوع",
      p_items: [{
        product_id: productId,
        quantity: 3,
        unit_name: "كرتون",
        base_units_per_unit: 4,
      }],
    });
  });

  it("rejects malformed source order IDs before calling the backend", async () => {
    await expect(saveCustomerOrderShoppingList({
      sourceOrderId: "not-an-order",
      name: "قائمة",
      items: [validLine],
    })).rejects.toThrow("معرّف الطلب الأصلي");
    expect(supabase.rpc).not.toHaveBeenCalled();
  });

  it("rejects duplicate products and invalid unit factors before calling the backend", async () => {
    await expect(saveCustomerOrderShoppingList({
      sourceOrderId: orderId,
      name: "قائمة الطلب",
      items: [validLine, { ...validLine, product_id: productId }],
    })).rejects.toThrow("تكرار الصنف");
    await expect(saveCustomerOrderShoppingList({
      sourceOrderId: orderId,
      name: "قائمة الطلب",
      items: [{ ...validLine, base_units_per_unit: 0 }],
    })).rejects.toThrow("معرّف الصنف والكمية");
    expect(supabase.rpc).not.toHaveBeenCalled();
  });

  it("surfaces the server's conflicting replay instead of creating a duplicate list", async () => {
    vi.mocked(supabase.rpc).mockResolvedValueOnce({
      data: null,
      error: { code: "23505", message: "source order payload differs" },
    } as never);

    await expect(saveCustomerOrderShoppingList({
      sourceOrderId: orderId,
      name: "قائمة الطلب",
      items: [validLine],
    })).rejects.toThrow("محتوى مختلف");
  });

  it("never treats a malformed RPC response as a successful save", async () => {
    vi.mocked(supabase.rpc).mockResolvedValueOnce({ data: null, error: null } as never);
    await expect(saveCustomerOrderShoppingList({
      sourceOrderId: orderId,
      name: "قائمة الطلب",
      items: [validLine],
    })).rejects.toThrow("لم يؤكد الخادم");
  });

  it("does not report success until the saved list is visible in the tenant-scoped readback", async () => {
    vi.mocked(supabase.rpc)
      .mockResolvedValueOnce({ data: listId, error: null } as never)
      .mockResolvedValueOnce({ data: [], error: null } as never);

    await expect(saveCustomerOrderShoppingList({
      sourceOrderId: orderId,
      name: "قائمة الطلب السابق",
      items: [validLine],
    })).rejects.toThrow("لم تظهر في قراءة قوائم المشتريات");

    expect(supabase.rpc).toHaveBeenNthCalledWith(1, "save_customer_order_shopping_list", expect.any(Object));
    expect(supabase.rpc).toHaveBeenNthCalledWith(2, "list_customer_shopping_lists");
  });

  it("allows a safe same-order retry after an uncertain readback and verifies the replayed list", async () => {
    vi.mocked(supabase.rpc)
      .mockResolvedValueOnce({ data: listId, error: null } as never)
      .mockResolvedValueOnce({ data: [], error: null } as never)
      .mockResolvedValueOnce({ data: listId, error: null } as never)
      .mockResolvedValueOnce({ data: [persistedList], error: null } as never);

    const input = {
      sourceOrderId: orderId,
      name: "قائمة الطلب السابق",
      items: [validLine],
    };
    await expect(saveCustomerOrderShoppingList(input)).rejects.toThrow("أعد المحاولة");
    await expect(saveCustomerOrderShoppingList(input)).resolves.toBe(listId);

    const firstSave = vi.mocked(supabase.rpc).mock.calls[0];
    const retrySave = vi.mocked(supabase.rpc).mock.calls[2];
    expect(firstSave).toEqual(retrySave);
    expect(supabase.rpc).toHaveBeenCalledTimes(4);
  });

  it("does not announce a saved list when the server-side list readback fails", async () => {
    vi.mocked(supabase.rpc)
      .mockResolvedValueOnce({ data: listId, error: null } as never)
      .mockResolvedValueOnce({ data: null, error: { message: "temporary read failure" } } as never);

    await expect(saveCustomerOrderShoppingList({
      sourceOrderId: orderId,
      name: "قائمة الطلب السابق",
      items: [validLine],
    })).rejects.toThrow("تعذرت إعادة قراءتها");
  });

});
