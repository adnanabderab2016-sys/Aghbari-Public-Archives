import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  rpc: vi.fn(),
}));

vi.mock("@/lib/supabase", () => ({
  supabase: { rpc: (...args: unknown[]) => mocks.rpc(...args) },
}));

import { updateCompanyMemberRole } from "./customer-company-members";

const memberProfileId = "20000000-0000-4000-8000-000000000004";
const membershipId = "50000000-0000-4000-8000-000000000001";
const updatedAt = "2026-12-09T10:15:00.000Z";

function result(previousRole: string, memberRole: string, changed: boolean) {
  return {
    membership_id: membershipId,
    member_profile_id: memberProfileId,
    previous_role: previousRole,
    member_role: memberRole,
    status: "active",
    changed,
    updated_at: updatedAt,
  };
}

describe("updateCompanyMemberRole", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("calls the owner-only RPC and accepts a confirmed role change", async () => {
    mocks.rpc.mockResolvedValue({ data: result("buyer", "finance", true), error: null });

    await expect(updateCompanyMemberRole(memberProfileId, "finance")).resolves.toEqual({
      membership_id: membershipId,
      member_profile_id: memberProfileId,
      previous_role: "buyer",
      member_role: "finance",
      status: "active",
      changed: true,
      updated_at: updatedAt,
    });

    expect(mocks.rpc).toHaveBeenCalledTimes(1);
    expect(mocks.rpc).toHaveBeenCalledWith("update_customer_company_member_role", {
      p_profile_id: memberProfileId,
      p_member_role: "finance",
    });
  });

  it("accepts a confirmed same-role no-op without pretending a change occurred", async () => {
    mocks.rpc.mockResolvedValue({ data: result("viewer", "viewer", false), error: null });

    await expect(updateCompanyMemberRole(memberProfileId, "viewer")).resolves.toMatchObject({
      previous_role: "viewer",
      member_role: "viewer",
      changed: false,
    });
  });

  it("rejects invalid profile ids and disallowed role values before any RPC call", async () => {
    await expect(updateCompanyMemberRole("not-a-profile", "finance")).rejects.toThrow(/معرّف العضو/);
    await expect(updateCompanyMemberRole(memberProfileId, "admin" as never)).rejects.toThrow(/دور عضو الشركة/);
    expect(mocks.rpc).not.toHaveBeenCalled();
  });

  it("fails closed when the server response does not match the requested member or role", async () => {
    mocks.rpc.mockResolvedValue({
      data: { ...result("buyer", "buyer", true), member_profile_id: "20000000-0000-4000-8000-000000000005" },
      error: null,
    });
    await expect(updateCompanyMemberRole(memberProfileId, "finance")).rejects.toThrow(/لم يؤكد الخادم/);

    mocks.rpc.mockResolvedValue({
      data: result("buyer", "viewer", true),
      error: null,
    });
    await expect(updateCompanyMemberRole(memberProfileId, "finance")).rejects.toThrow(/لم يؤكد الخادم/);

    mocks.rpc.mockResolvedValue({
      data: result("buyer", "finance", false),
      error: null,
    });
    await expect(updateCompanyMemberRole(memberProfileId, "finance")).rejects.toThrow(/لم يؤكد الخادم/);
  });

  it("surfaces server authorization errors and never fabricates a successful result", async () => {
    mocks.rpc.mockResolvedValue({
      data: null,
      error: { message: "permission denied" },
    });
    await expect(updateCompanyMemberRole(memberProfileId, "finance")).rejects.toThrow(/permission denied/);
  });
});
