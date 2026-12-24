// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock("./supabase", () => ({ supabase: { rpc: mocks.rpc } }));

import { addMyCustomerServiceCaseMessage } from "./customer-service-portal";

const CASE_ID = "60000000-0000-4000-8000-000000000001";

beforeEach(() => {
  mocks.rpc.mockReset();
  window.sessionStorage.clear();
});
afterEach(() => {
  window.sessionStorage.clear();
  vi.restoreAllMocks();
});

describe("customer case reply idempotency", () => {
  it("reuses the same key after a lost acknowledgement and clears it only after server confirmation", async () => {
    mocks.rpc
      .mockRejectedValueOnce(new Error("network acknowledgement lost"))
      .mockResolvedValueOnce({ data: { id: "62000000-0000-4000-8000-000000000001" }, error: null })
      .mockResolvedValueOnce({ data: { id: "62000000-0000-4000-8000-000000000002" }, error: null });

    await expect(addMyCustomerServiceCaseMessage(CASE_ID, "تم استلام الرد")).rejects.toThrow("network acknowledgement lost");
    await expect(addMyCustomerServiceCaseMessage(CASE_ID, "تم استلام الرد")).resolves.toBeUndefined();

    const first = mocks.rpc.mock.calls[0]?.[1] as Record<string, unknown>;
    const second = mocks.rpc.mock.calls[1]?.[1] as Record<string, unknown>;
    expect(first).toEqual(second);
    expect(first).toMatchObject({
      p_case_id: CASE_ID,
      p_message: "تم استلام الرد",
    });
    expect(first.p_idempotency_key).toMatch(/^[A-Za-z0-9_-]{16,128}$/);
    expect(window.sessionStorage.length).toBe(0);

    // The same text after a confirmed send is a new deliberate reply, not a replay.
    await addMyCustomerServiceCaseMessage(CASE_ID, "تم استلام الرد");
    const third = mocks.rpc.mock.calls[2]?.[1] as Record<string, unknown>;
    expect(third.p_idempotency_key).not.toBe(first.p_idempotency_key);
  });

  it("uses separate keys when the customer edits a failed reply", async () => {
    mocks.rpc
      .mockRejectedValueOnce(new Error("temporary transport failure"))
      .mockResolvedValueOnce({ data: { id: "62000000-0000-4000-8000-000000000003" }, error: null });

    await expect(addMyCustomerServiceCaseMessage(CASE_ID, "الرد الأول")).rejects.toThrow();
    await addMyCustomerServiceCaseMessage(CASE_ID, "الرد المعدل");

    const first = mocks.rpc.mock.calls[0]?.[1] as Record<string, unknown>;
    const second = mocks.rpc.mock.calls[1]?.[1] as Record<string, unknown>;
    expect(first.p_idempotency_key).not.toBe(second.p_idempotency_key);
    expect(second.p_message).toBe("الرد المعدل");
  });

  it("rejects invalid case/message input before any network call", async () => {
    await expect(addMyCustomerServiceCaseMessage("bad-id", "رد صالح")).rejects.toThrow("معرف الحالة أو نص الرد");
    await expect(addMyCustomerServiceCaseMessage(CASE_ID, "   ")).rejects.toThrow("معرف الحالة أو نص الرد");
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
});
