// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock("./supabase", () => ({ supabase: { rpc: mocks.rpc } }));

import {
  configureCustomerLoyaltyPolicy,
  disableCustomerLoyaltyPolicy,
  fetchMyCustomerLoyaltyWallet,
  parseCustomerLoyaltyWallet,
} from "./customer-loyalty-wallet";

const KEY = "60000000-0000-4000-8000-000000000001";

const AVAILABLE = {
  status: "AVAILABLE",
  reason: null,
  source_mode: "APP_ONLY",
  source_as_of: null,
  wallets: [{ currency: "YER", points_balance: "150.0000", points_earned: "150.0000", entry_count: 3 }],
  history: [{
    currency: "YER", event_type: "payment_recorded", points_delta: "150.0000",
    occurred_at: "2026-12-11T00:00:00.000Z", description: "نقاط مقابل فاتورة مسددة",
  }],
  redemption_enabled: false,
  as_of: "2026-12-11T00:00:01.000Z",
};

beforeEach(() => { mocks.rpc.mockReset(); });

describe("customer loyalty wallet contract", () => {
  it("reads and preserves an available APP_ONLY wallet without numeric precision loss", () => {
    const wallet = parseCustomerLoyaltyWallet(AVAILABLE);
    expect(wallet).toMatchObject({
      status: "AVAILABLE",
      sourceMode: "APP_ONLY",
      redemptionEnabled: false,
      wallets: [{ currency: "YER", pointsBalance: "150.0000", entryCount: 3 }],
    });
  });

  it("fails closed for fresh ONYX/MUTAKAMEL sources without a loyalty adapter", () => {
    const wallet = parseCustomerLoyaltyWallet({
      ...AVAILABLE,
      status: "UNAVAILABLE",
      reason: "EXTERNAL_LOYALTY_ADAPTER_UNAVAILABLE",
      source_mode: "ONYX",
      wallets: [],
      history: [],
    });
    expect(wallet.status).toBe("UNAVAILABLE");
    expect(wallet.wallets).toEqual([]);
    expect(wallet.history).toEqual([]);
  });

  it("rejects points returned alongside STALE or UNAVAILABLE source states", () => {
    expect(() => parseCustomerLoyaltyWallet({
      ...AVAILABLE, status: "STALE", source_mode: "ONYX",
    })).toThrow("لا يجوز عرض رصيد نقاط");
  });

  it("requires the server to explicitly confirm that redemption is disabled", () => {
    expect(() => parseCustomerLoyaltyWallet({ ...AVAILABLE, redemption_enabled: true }))
      .toThrow("استبدال النقاط غير مفعّل");
  });

  it("does not substitute a zero balance when the server RPC fails", async () => {
    mocks.rpc.mockResolvedValueOnce({ data: null, error: new Error("temporary RPC failure") });
    await expect(fetchMyCustomerLoyaltyWallet()).rejects.toThrow("temporary RPC failure");
    expect(mocks.rpc).toHaveBeenCalledWith("get_my_customer_loyalty_wallet");
  });

  it("configures an explicit per-currency policy and preserves the request key", async () => {
    mocks.rpc.mockResolvedValueOnce({
      data: { currency: "YER", policy_revision: 1, enabled: true, redemption_enabled: false },
      error: null,
    });
    await expect(configureCustomerLoyaltyPolicy({
      currency: " yer ", pointsPerCurrencyUnit: 1.5, idempotencyKey: KEY,
    })).resolves.toEqual({
      currency: "YER", policyRevision: 1, enabled: true, redemptionEnabled: false,
    });
    expect(mocks.rpc).toHaveBeenCalledWith("configure_customer_loyalty_policy", {
      p_currency: "YER", p_points_per_currency_unit: 1.5, p_idempotency_key: KEY,
    });
  });

  it("rejects an absent/invalid rate before making a policy RPC call", async () => {
    await expect(configureCustomerLoyaltyPolicy({
      currency: "YER", pointsPerCurrencyUnit: 0, idempotencyKey: KEY,
    })).rejects.toThrow("العملة ومعدل النقاط");
    expect(mocks.rpc).not.toHaveBeenCalled();
  });

  it("disables a policy without enabling redemption or changing historical ledger rows", async () => {
    mocks.rpc.mockResolvedValueOnce({
      data: { currency: "YER", policy_revision: 2, enabled: false, redemption_enabled: false },
      error: null,
    });
    await expect(disableCustomerLoyaltyPolicy({ currency: "yer", idempotencyKey: KEY }))
      .resolves.toEqual({ currency: "YER", policyRevision: 2, enabled: false, redemptionEnabled: false });
    expect(mocks.rpc).toHaveBeenCalledWith("disable_customer_loyalty_policy", {
      p_currency: "YER", p_idempotency_key: KEY,
    });
  });
});
