// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  user: null as null | { id: string; profileId: string; isStaff: boolean; roles: string[] },
  ready: true,
  sessionRevision: 1,
  fetchWallet: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  useAuth: () => ({ user: mocks.user, ready: mocks.ready, sessionRevision: mocks.sessionRevision }),
}));
vi.mock("@/components/Login", () => ({ Login: () => <div>تسجيل الدخول</div> }));
vi.mock("@tanstack/react-router", () => ({
  Link: ({ to, children, ...props }: { to: string; children: ReactNode; [key: string]: unknown }) =>
    <a href={to} {...props}>{children}</a>,
}));
vi.mock("@/lib/customer-loyalty-wallet", () => ({
  fetchMyCustomerLoyaltyWallet: mocks.fetchWallet,
}));

import { CustomerLoyaltyWalletPage, formatCustomerLoyaltyPoints } from "./CustomerLoyaltyWalletPage";

const CUSTOMER = { id: "auth-customer", profileId: "profile-customer", isStaff: false, roles: ["customer"] };
const AVAILABLE_WALLET = {
  status: "AVAILABLE" as const,
  reason: null,
  sourceMode: "APP_ONLY" as const,
  sourceAsOf: "2026-12-11T00:00:00.000Z",
  wallets: [
    { currency: "YER", pointsBalance: "1200.2500", pointsEarned: "1500.5000", entryCount: 3 },
    { currency: "USD", pointsBalance: "22.75", pointsEarned: "30.00", entryCount: 2 },
  ],
  history: [{
    currency: "YER",
    eventType: "payment_recorded" as const,
    pointsDelta: "1200.2500",
    occurredAt: "2026-12-10T12:00:00.000Z",
    description: "نقاط مقابل فاتورة مسددة",
  }, {
    currency: "YER",
    eventType: "credit_memo_posted" as const,
    pointsDelta: "-100.0000",
    occurredAt: "2026-12-10T13:00:00.000Z",
    description: "تسوية نقاط بسبب مرتجع معتمد",
  }],
  redemptionEnabled: false as const,
  asOf: "2026-12-11T01:00:00.000Z",
};
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("customer loyalty wallet page", () => {
  beforeEach(() => {
    mocks.user = CUSTOMER;
    mocks.ready = true;
    mocks.sessionRevision = 1;
    mocks.fetchWallet.mockReset().mockResolvedValue(AVAILABLE_WALLET);
  });

  it("displays separate server balances and immutable financial-event history per currency", async () => {
    render(<CustomerLoyaltyWalletPage />);
    expect(await screen.findByRole("heading", { name: "محفظة نقاط الولاء" })).toBeInTheDocument();
    expect(screen.getByText("محفظة YER")).toBeInTheDocument();
    expect(screen.getByText("محفظة USD")).toBeInTheDocument();
    expect(screen.getByLabelText("رصيد النقاط YER")).toHaveTextContent(formatCustomerLoyaltyPoints("1200.2500"));
    expect(screen.getByLabelText("رصيد النقاط USD")).toHaveTextContent(formatCustomerLoyaltyPoints("22.75"));
    expect(screen.getAllByText("نقاط مقابل فاتورة مسددة")).toHaveLength(2);
    expect(screen.getAllByText("تسوية نقاط بسبب مرتجع معتمد")).toHaveLength(2);
    expect(screen.getByText("−١٠٠")).toBeInTheDocument();
    expect(screen.getByText(/استبدال النقاط غير متاح حالياً/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /استبدال|استخدام النقاط/ })).not.toBeInTheDocument();
    expect(mocks.fetchWallet).toHaveBeenCalledTimes(1);
  });

  it("never displays a wallet balance when the configured financial source is unavailable or stale", async () => {
    mocks.fetchWallet.mockResolvedValue({
      ...AVAILABLE_WALLET,
      status: "STALE",
      reason: "EXTERNAL_SOURCE_STALE",
      sourceMode: "ONYX",
      wallets: [],
      history: [],
    });
    render(<CustomerLoyaltyWalletPage />);
    expect(await screen.findByText(/آخر مزامنة للمصدر الخارجي قديمة/)).toBeInTheDocument();
    expect(screen.queryByText("1200.2500")).not.toBeInTheDocument();
    expect(screen.queryByText("22.75")).not.toBeInTheDocument();
  });

  it("does not fetch the wallet for staff or non-customer identities", async () => {
    mocks.user = { ...CUSTOMER, isStaff: true, roles: ["admin"] };
    render(<CustomerLoyaltyWalletPage />);
    expect(screen.getByRole("alert")).toHaveTextContent("لا تملك صلاحية عرض محفظة نقاط العميل");
    expect(mocks.fetchWallet).not.toHaveBeenCalled();
  });

  it("requires authentication and keeps a truthful failure with retry", async () => {
    mocks.user = null;
    const { rerender } = render(<CustomerLoyaltyWalletPage />);
    expect(screen.getByText("تسجيل الدخول")).toBeInTheDocument();

    mocks.user = CUSTOMER;
    mocks.fetchWallet.mockRejectedValueOnce(new Error("تعذر الوصول إلى محفظة النقاط"))
      .mockResolvedValueOnce(AVAILABLE_WALLET);
    rerender(<CustomerLoyaltyWalletPage />);
    expect(await screen.findByRole("alert")).toHaveTextContent("تعذر الوصول إلى محفظة النقاط");
    fireEvent.click(screen.getByRole("button", { name: "إعادة المحاولة" }));
    await waitFor(() => expect(screen.getByText("محفظة YER")).toBeInTheDocument());
    expect(mocks.fetchWallet).toHaveBeenCalledTimes(2);
  });

  it("formats large decimal point totals without floating-point rounding", () => {
    expect(formatCustomerLoyaltyPoints("123456789012345678.1250")).toBe("١٢٣٬٤٥٦٬٧٨٩٬٠١٢٬٣٤٥٬٦٧٨٫١٢٥");
    expect(formatCustomerLoyaltyPoints("0.0001")).toBe("٠٫٠٠٠١");
    expect(formatCustomerLoyaltyPoints("-100.0000")).toBe("−١٠٠");
  });

  it("clears the previous customer's wallet and reloads on an authenticated profile switch", async () => {
    const first = { ...AVAILABLE_WALLET, wallets: [AVAILABLE_WALLET.wallets[0]], history: [] };
    const second = { ...AVAILABLE_WALLET, wallets: [AVAILABLE_WALLET.wallets[1]], history: [] };
    mocks.fetchWallet.mockResolvedValueOnce(first).mockResolvedValueOnce(second);
    const { rerender } = render(<CustomerLoyaltyWalletPage />);
    expect(await screen.findByText("محفظة YER")).toBeInTheDocument();
    expect(screen.queryByText("محفظة USD")).not.toBeInTheDocument();

    mocks.user = { ...CUSTOMER, id: "auth-customer-b", profileId: "profile-customer-b" };
    mocks.sessionRevision = 2;
    rerender(<CustomerLoyaltyWalletPage />);

    expect(await screen.findByText("محفظة USD")).toBeInTheDocument();
    expect(screen.queryByText("محفظة YER")).not.toBeInTheDocument();
    expect(mocks.fetchWallet).toHaveBeenCalledTimes(2);
  });

  it("does not call the wallet RPC while authentication is unresolved", () => {
    mocks.ready = false;
    render(<CustomerLoyaltyWalletPage />);
    expect(screen.getByRole("status")).toHaveTextContent("جار التحقق من الحساب");
    expect(mocks.fetchWallet).not.toHaveBeenCalled();
  });

  it("shows a policy-not-configured state without fabricating a zero balance", async () => {
    mocks.fetchWallet.mockResolvedValue({
      ...AVAILABLE_WALLET,
      status: "UNAVAILABLE",
      reason: "LOYALTY_POLICY_NOT_CONFIGURED",
      wallets: [],
      history: [],
    });
    render(<CustomerLoyaltyWalletPage />);
    expect(await screen.findByText(/لم تُفعّل المنشأة برنامج نقاط/)).toBeInTheDocument();
    expect(screen.queryByText("٠")).not.toBeInTheDocument();
  });


  it("downloads only the recent server-returned history with its honest scope disclosure", async () => {
    const originalCreate = Object.getOwnPropertyDescriptor(URL, "createObjectURL");
    const originalRevoke = Object.getOwnPropertyDescriptor(URL, "revokeObjectURL");
    const createObjectURL = vi.fn((_blob: Blob) => "blob:customer-loyalty-history");
    const revokeObjectURL = vi.fn();
    Object.defineProperty(URL, "createObjectURL", { configurable: true, value: createObjectURL });
    Object.defineProperty(URL, "revokeObjectURL", { configurable: true, value: revokeObjectURL });
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => undefined);

    try {
      render(<CustomerLoyaltyWalletPage />);
      const exportButton = await screen.findByRole("button", { name: "تصدير أحدث 50 حركة CSV" });
      expect(exportButton).toBeEnabled();
      fireEvent.click(exportButton);

      await waitFor(() => expect(createObjectURL).toHaveBeenCalledTimes(1));
      expect(click).toHaveBeenCalledTimes(1);
      const blob = createObjectURL.mock.calls[0][0];
      expect(blob).toBeInstanceOf(Blob);
      expect(blob.type).toContain("text/csv");
      const buffer = await new Promise<ArrayBuffer>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          if (reader.result instanceof ArrayBuffer) resolve(reader.result);
          else reject(new Error("تعذر قراءة بايتات ملف CSV."));
        };
        reader.onerror = () => reject(reader.error ?? new Error("تعذر قراءة ملف CSV."));
        reader.readAsArrayBuffer(blob);
      });
      const bytes = new Uint8Array(buffer);
      expect(Array.from(bytes.slice(0, 3))).toEqual([0xef, 0xbb, 0xbf]);
      const csv = new TextDecoder("utf-8").decode(bytes.slice(3));
      expect(csv).toContain('"دفتر متجر الأغبري"');
      expect(csv).toContain('"نقاط مقابل فاتورة مسددة"');
      expect(csv).toContain('"تسوية نقاط بسبب مرتجع معتمد"');
      expect(csv).toContain("ليس كشفاً كاملاً للدفتر");
      expect(csv).not.toContain("invoice_id");
      await waitFor(() => expect(revokeObjectURL).toHaveBeenCalledWith("blob:customer-loyalty-history"));
      expect(await screen.findByText(/تم تصدير أحدث ٢ حركة/)).toBeInTheDocument();
    } finally {
      if (originalCreate) Object.defineProperty(URL, "createObjectURL", originalCreate);
      else Reflect.deleteProperty(URL, "createObjectURL");
      if (originalRevoke) Object.defineProperty(URL, "revokeObjectURL", originalRevoke);
      else Reflect.deleteProperty(URL, "revokeObjectURL");
    }
  });

  it("keeps the recent-history download disabled when the server returns no movements", async () => {
    mocks.fetchWallet.mockResolvedValue({ ...AVAILABLE_WALLET, history: [] });
    render(<CustomerLoyaltyWalletPage />);
    const exportButton = await screen.findByRole("button", { name: "تصدير أحدث 50 حركة CSV" });
    expect(exportButton).toBeDisabled();
  });

});
