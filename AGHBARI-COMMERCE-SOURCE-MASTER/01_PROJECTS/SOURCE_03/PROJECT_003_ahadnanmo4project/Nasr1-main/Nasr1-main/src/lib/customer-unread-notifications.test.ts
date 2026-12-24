import { afterEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getCurrentTenantScope: vi.fn(),
  from: vi.fn(),
  query: { select: vi.fn(), eq: vi.fn() },
}));

vi.mock("@/lib/supabase", () => ({
  getCurrentTenantScope: mocks.getCurrentTenantScope,
  supabase: { from: mocks.from },
}));

import { fetchMyUnreadCustomerNotificationCount } from "./customer-unread-notifications";

afterEach(() => {
  vi.clearAllMocks();
});

describe("customer unread notification count", () => {
  it("uses the current organization and profile and returns the exact unread count", async () => {
    mocks.getCurrentTenantScope.mockResolvedValue({
      organizationId: "verified-org",
      profileId: "verified-profile",
    });
    mocks.from.mockReturnValue(mocks.query);
    mocks.query.select.mockReturnValue(mocks.query);
    mocks.query.eq
      .mockReturnValueOnce(mocks.query)
      .mockReturnValueOnce(mocks.query)
      .mockResolvedValueOnce({ count: 7, error: null });

    await expect(fetchMyUnreadCustomerNotificationCount()).resolves.toBe(7);
    expect(mocks.from).toHaveBeenCalledWith("notifications");
    expect(mocks.query.select).toHaveBeenCalledWith("id", { count: "exact", head: true });
    expect(mocks.query.eq).toHaveBeenNthCalledWith(1, "organization_id", "verified-org");
    expect(mocks.query.eq).toHaveBeenNthCalledWith(2, "profile_id", "verified-profile");
    expect(mocks.query.eq).toHaveBeenNthCalledWith(3, "is_read", false);
    expect(mocks.query.eq).toHaveBeenCalledTimes(3);
  });

  it("propagates tenant-scoped read failures", async () => {
    const failure = new Error("notification query denied");
    mocks.getCurrentTenantScope.mockResolvedValue({
      organizationId: "verified-org",
      profileId: "verified-profile",
    });
    mocks.from.mockReturnValue(mocks.query);
    mocks.query.select.mockReturnValue(mocks.query);
    mocks.query.eq
      .mockReturnValueOnce(mocks.query)
      .mockReturnValueOnce(mocks.query)
      .mockResolvedValueOnce({ count: null, error: failure });

    await expect(fetchMyUnreadCustomerNotificationCount()).rejects.toBe(failure);
  });

  it("does not convert an unknown count into zero", async () => {
    mocks.getCurrentTenantScope.mockResolvedValue({
      organizationId: "verified-org",
      profileId: "verified-profile",
    });
    mocks.from.mockReturnValue(mocks.query);
    mocks.query.select.mockReturnValue(mocks.query);
    mocks.query.eq
      .mockReturnValueOnce(mocks.query)
      .mockReturnValueOnce(mocks.query)
      .mockResolvedValueOnce({ count: null, error: null });

    await expect(fetchMyUnreadCustomerNotificationCount()).rejects.toThrow("تعذر التحقق من عدد التنبيهات غير المقروءة.");
  });
});
