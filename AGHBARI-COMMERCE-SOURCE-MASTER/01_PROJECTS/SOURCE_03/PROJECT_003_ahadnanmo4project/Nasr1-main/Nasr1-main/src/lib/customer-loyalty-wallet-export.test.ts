import { describe, expect, it } from "vitest";
import type { CustomerLoyaltyWallet } from "./customer-loyalty-wallet";
import { buildCustomerLoyaltyHistoryCsv } from "./customer-loyalty-wallet-export";

const wallet: CustomerLoyaltyWallet = {
  status: "AVAILABLE",
  reason: null,
  sourceMode: "APP_ONLY",
  sourceAsOf: "2026-12-11T00:00:00.000Z",
  wallets: [{ currency: "YER", pointsBalance: "125.5000", pointsEarned: "150.5000", entryCount: 2 }],
  history: [{
    currency: "YER",
    eventType: "payment_recorded",
    pointsDelta: "150.5000",
    occurredAt: "2026-12-10T12:00:00.000Z",
    description: "نقاط مقابل فاتورة مسددة",
  }, {
    currency: "YER",
    eventType: "credit_memo_posted",
    pointsDelta: "-25.0000",
    occurredAt: "2026-12-10T13:00:00.000Z",
    description: "تسوية نقاط بسبب مرتجع معتمد",
  }],
  redemptionEnabled: false,
  asOf: "2026-12-11T01:00:00.000Z",
};

describe("buildCustomerLoyaltyHistoryCsv", () => {
  it("exports source timestamps, explicit scope and only the server-provided recent ledger events", () => {
    const csv = buildCustomerLoyaltyHistoryCsv(wallet);
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).toContain('"دفتر متجر الأغبري"');
    expect(csv).toContain('"2026-12-11T00:00:00.000Z"');
    expect(csv).toContain('"أحدث 2 حركة أعادها الخادم؛ ليس كشفاً كاملاً للدفتر"');
    expect(csv).toContain('"2026-12-10T12:00:00.000Z","YER","نقاط مقابل فاتورة مسددة","150.5000"');
    expect(csv).toContain('"2026-12-10T13:00:00.000Z","YER","تسوية نقاط بسبب مرتجع معتمد","\'-25.0000"');
    expect(csv).toContain("\r\n");
    expect(csv).not.toContain("customer_id");
    expect(csv).not.toContain("organization_id");
    expect(csv).not.toContain("invoice_id");
  });

  it("neutralizes spreadsheet formulas after whitespace and BOM prefixes in public descriptions", () => {
    const risky: CustomerLoyaltyWallet = {
      ...wallet,
      history: [{ ...wallet.history[0], description: "\uFEFF =HYPERLINK(\"https://example.invalid\")" }],
    };
    const csv = buildCustomerLoyaltyHistoryCsv(risky);
    expect(csv).toContain("'\uFEFF =HYPERLINK(");
  });

  it("rejects unavailable, stale, external-source and oversized wallets", () => {
    expect(() => buildCustomerLoyaltyHistoryCsv({ ...wallet, status: "STALE", wallets: [], history: [] }))
      .toThrow(/غير متاح أو غير مكتمل/);
    expect(() => buildCustomerLoyaltyHistoryCsv({ ...wallet, sourceMode: "ONYX" }))
      .toThrow(/غير متاح أو غير مكتمل/);
    expect(() => buildCustomerLoyaltyHistoryCsv({
      ...wallet,
      history: Array.from({ length: 51 }, () => wallet.history[0]),
    })).toThrow(/غير متاح أو غير مكتمل/);
  });

  it("rejects malformed point deltas and dates rather than creating misleading exports", () => {
    expect(() => buildCustomerLoyaltyHistoryCsv({
      ...wallet,
      history: [{ ...wallet.history[0], pointsDelta: "NaN" }],
    })).toThrow(/بيانات غير صالحة/);
    expect(() => buildCustomerLoyaltyHistoryCsv({
      ...wallet,
      history: [{ ...wallet.history[0], occurredAt: "not-a-date" }],
    })).toThrow(/بيانات غير صالحة/);
  });
});
