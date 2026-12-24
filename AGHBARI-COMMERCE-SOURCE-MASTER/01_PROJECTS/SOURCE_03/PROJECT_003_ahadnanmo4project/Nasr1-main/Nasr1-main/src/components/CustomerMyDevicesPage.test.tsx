// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  user: {
    id: "auth-customer",
    profileId: "profile-customer",
    name: "عميل اختبار",
    isStaff: false,
    roles: ["customer"],
  },
  tables: {} as Record<string, unknown[]>,
  assetRangeCalls: [] as Array<[number, number]>,
  failAssetOffset: null as number | null,
  sessionUserId: "auth-customer",
  sessionCalls: 0,
  sessionSwitchAfter: 0,
}));

vi.mock("@/lib/auth", () => ({
  useAuth: () => ({ user: mocks.user, ready: true, sessionRevision: 1 }),
}));
vi.mock("@/components/Login", () => ({ Login: () => <div>تسجيل الدخول</div> }));
vi.mock("@/components/CustomerDeviceChangeRequests", () => ({
  CustomerDeviceChangeRequestsPanel: () => null,
}));
vi.mock("@/lib/supabase", () => ({
  supabase: {
    auth: {
      getSession: async () => {
        mocks.sessionCalls += 1;
        const userId = mocks.sessionSwitchAfter > 0 && mocks.sessionCalls >= mocks.sessionSwitchAfter
          ? "other-customer"
          : mocks.sessionUserId;
        return { data: { session: { user: { id: userId } } }, error: null };
      },
    },
    from: (table: string) => {
      let selectedColumn = "id";
      const query: Record<string, (...args: unknown[]) => unknown> = {};
      query.select = () => query;
      query.order = () => query;
      query.range = (start = 0, end = 0) => {
        const offset = Number(start);
        const last = Number(end);
        if (table === "customer_assets") mocks.assetRangeCalls.push([offset, last]);
        if (table === "customer_assets" && mocks.failAssetOffset === offset) {
          return Promise.resolve({ data: null, error: new Error("simulated customer asset page failure"), count: (mocks.tables[table] ?? []).length });
        }
        const rows = mocks.tables[table] ?? [];
        return Promise.resolve({
          data: rows.slice(offset, last + 1),
          error: null,
          count: table === "customer_assets" ? rows.length : rows.length,
        });
      };
      query.in = (column, ids) => {
        selectedColumn = String(column);
        const allowed = new Set(Array.isArray(ids) ? ids.map(String) : []);
        return Promise.resolve({
          data: (mocks.tables[table] ?? []).filter((row) => allowed.has(String((row as Record<string, unknown>)[selectedColumn]))),
          error: null,
        });
      };
      return query;
    },
  },
}));

import { CustomerMyDevicesPage, getCustomerWarrantyPeriodState } from "./CustomerMyDevicesPage";

const assetOneId = "11111111-1111-4111-8111-111111111111";
const assetTwoId = "22222222-2222-4222-8222-222222222222";
const orderOneId = "33333333-3333-4333-8333-333333333333";
const orderTwoId = "44444444-4444-4444-8444-444444444444";
const invoiceOneId = "55555555-5555-4555-8555-555555555555";
const invoiceTwoId = "66666666-6666-4666-8666-666666666666";

function asset(id: string, name: string, serial: string, orderId: string, invoiceId: string) {
  return {
    id,
    product_id: id,
    source_order_id: orderId,
    source_invoice_id: invoiceId,
    asset_name: name,
    manufacturer: "شركة الأجهزة",
    model: "M-100",
    serial_number: serial,
    purchase_date: "2026-11-01",
    warranty_provider: "المورد",
    warranty_reference: "WR-" + serial,
    warranty_start_date: "2026-11-01",
    warranty_end_date: "2027-11-01",
    coverage_reference: "COV-" + serial,
    coverage_start_date: "2026-11-01",
    coverage_end_date: "2027-05-01",
    status: "active",
    created_at: "2026-11-02T10:00:00.000Z",
    updated_at: "2026-11-02T10:00:00.000Z",
  };
}

beforeEach(() => {
  mocks.assetRangeCalls = [];
  mocks.failAssetOffset = null;
  mocks.sessionUserId = "auth-customer";
  mocks.sessionCalls = 0;
  mocks.sessionSwitchAfter = 0;
  mocks.tables = {
    customer_assets: [
      asset(assetOneId, "ثلاجة العرض الأولى", "SER-001", orderOneId, invoiceOneId),
      asset(assetTwoId, "ثلاجة العرض الثانية", "SER-002", orderTwoId, invoiceTwoId),
    ],
    products: [
      { id: assetOneId, name: "ثلاجة A", item_code: "FR-A" },
      { id: assetTwoId, name: "ثلاجة B", item_code: "FR-B" },
    ],
    orders: [
      { id: orderOneId, order_number: "SO-2026-001" },
      { id: orderTwoId, order_number: "SO-2026-002" },
    ],
    customer_invoices: [
      { id: invoiceOneId, invoice_number: "INV-2026-001" },
      { id: invoiceTwoId, invoice_number: "INV-2026-002" },
    ],
    customer_asset_events: [],
  };
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("CustomerMyDevicesPage customer actions", () => {
  it("opens the existing service portal with only the selected asset UUID, not device details", async () => {
    render(<CustomerMyDevicesPage />);
    await screen.findByRole("heading", { name: "أجهزتي وأصولي" });
    const links = await screen.findAllByRole("link", { name: "فتح طلب خدمة لهذا الجهاز" });
    expect(links).toHaveLength(2);
    expect(links[0]).toHaveAttribute(
      "href",
      "/service-cases?request=asset_service&asset_id=" + assetOneId,
    );
    expect(links[0].getAttribute("href")).not.toContain("SER-001");
    expect(links[0].getAttribute("href")).not.toContain("ثلاجة");
  });
});

describe("Customer device warranty and coverage periods", () => {
  const today = new Date(2026, 11, 13, 12, 0, 0);

  it("treats both recorded boundary dates as included and distinguishes expired and upcoming periods", () => {
    expect(getCustomerWarrantyPeriodState("2026-12-13", "2026-12-13", today)).toBe("active");
    expect(getCustomerWarrantyPeriodState("2026-12-01", "2026-12-31", today)).toBe("active");
    expect(getCustomerWarrantyPeriodState("2026-11-01", "2026-12-12", today)).toBe("expired");
    expect(getCustomerWarrantyPeriodState("2026-12-14", "2027-01-31", today)).toBe("upcoming");
  });

  it("does not invent a state when dates are absent, incomplete, invalid or reversed", () => {
    expect(getCustomerWarrantyPeriodState(null, null, today)).toBe("unknown");
    expect(getCustomerWarrantyPeriodState("2026-12-01", null, today)).toBe("incomplete");
    expect(getCustomerWarrantyPeriodState("2026-02-30", "2026-03-31", today)).toBe("invalid");
    expect(getCustomerWarrantyPeriodState("2027-01-01", "2026-12-31", today)).toBe("invalid");
  });

  it("renders separate warranty and coverage states from the customer asset date fields", async () => {
    const dateOffset = (offset: number) => {
      const date = new Date();
      date.setHours(12, 0, 0, 0);
      date.setDate(date.getDate() + offset);
      return [
        date.getFullYear().toString().padStart(4, "0"),
        (date.getMonth() + 1).toString().padStart(2, "0"),
        date.getDate().toString().padStart(2, "0"),
      ].join("-");
    };
    mocks.tables.customer_assets = [
      {
        ...asset(assetOneId, "ثلاجة العرض الأولى", "SER-001", orderOneId, invoiceOneId),
        warranty_start_date: dateOffset(-5),
        warranty_end_date: dateOffset(20),
        coverage_start_date: dateOffset(-20),
        coverage_end_date: dateOffset(-1),
      },
      {
        ...asset(assetTwoId, "ثلاجة العرض الثانية", "SER-002", orderTwoId, invoiceTwoId),
        warranty_start_date: dateOffset(1),
        warranty_end_date: dateOffset(30),
        coverage_start_date: null,
        coverage_end_date: null,
      },
    ];

    render(<CustomerMyDevicesPage />);
    await screen.findByRole("heading", { name: "أجهزتي وأصولي" });

    expect(screen.getByLabelText("حالة الضمان: ساري")).toHaveTextContent("ساري");
    expect(screen.getByLabelText("حالة التغطية: منتهي")).toHaveTextContent("منتهي");
    expect(screen.getByLabelText("حالة الضمان: لم يبدأ بعد")).toHaveTextContent("لم يبدأ بعد");
    expect(screen.getByLabelText("حالة التغطية: غير مسجل")).toHaveTextContent("غير مسجل");
  });
});

describe("CustomerMyDevicesPage CSV export", () => {
  it("exports only filtered, loaded devices with public order/invoice refs and no internal ids", async () => {
    const originalCreate = Object.getOwnPropertyDescriptor(URL, "createObjectURL");
    const originalRevoke = Object.getOwnPropertyDescriptor(URL, "revokeObjectURL");
    const blobs: Blob[] = [];
    const createObjectURL = vi.fn((blob: Blob) => {
      blobs.push(blob);
      return "blob:customer-devices-export";
    });
    const revokeObjectURL = vi.fn();
    Object.defineProperty(URL, "createObjectURL", { configurable: true, value: createObjectURL });
    Object.defineProperty(URL, "revokeObjectURL", { configurable: true, value: revokeObjectURL });

    try {
      render(<CustomerMyDevicesPage />);
      await screen.findByRole("heading", { name: "أجهزتي وأصولي" });
      const search = await screen.findByRole("searchbox", { name: "البحث في أجهزتي" });
      fireEvent.change(search, { target: { value: "SER-002" } });

      expect(screen.getByText("ثلاجة العرض الثانية")).toBeInTheDocument();
      expect(screen.queryByText("ثلاجة العرض الأولى")).not.toBeInTheDocument();
      fireEvent.click(screen.getByRole("button", { name: "تصدير سجل الأجهزة الكامل CSV" }));

      await waitFor(() => expect(blobs).toHaveLength(1));
      const csv = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result ?? ""));
        reader.onerror = () => reject(reader.error);
        reader.readAsText(blobs[0], "utf-8");
      });

      expect(csv).toContain('"SER-002"');
      expect(csv).toContain('"SO-2026-002"');
      expect(csv).toContain('"INV-2026-002"');
      expect(csv).toContain('"FR-B"');
      expect(csv).not.toContain("SER-001");
      expect(csv).not.toContain("SO-2026-001");
      expect(csv).not.toContain("INV-2026-001");
      expect(csv).not.toContain(assetOneId);
      expect(csv).not.toContain(assetTwoId);
      expect(csv).not.toContain(orderOneId);
      expect(csv).not.toContain(orderTwoId);
      expect(csv).not.toContain(invoiceOneId);
      expect(csv).not.toContain(invoiceTwoId);
      expect(csv).not.toMatch(/customer_id|organization_id|profile_id|asset_id|رصيد|تكلفة|هامش/);
    } finally {
      if (originalCreate) Object.defineProperty(URL, "createObjectURL", originalCreate);
      else Reflect.deleteProperty(URL, "createObjectURL");
      if (originalRevoke) Object.defineProperty(URL, "revokeObjectURL", originalRevoke);
      else Reflect.deleteProperty(URL, "revokeObjectURL");
    }
  });

  it("exports matching devices across every RLS page instead of only the first 50", async () => {
    const originalCreate = Object.getOwnPropertyDescriptor(URL, "createObjectURL");
    const originalRevoke = Object.getOwnPropertyDescriptor(URL, "revokeObjectURL");
    const blobs: Blob[] = [];
    const createObjectURL = vi.fn((blob: Blob) => {
      blobs.push(blob);
      return "blob:customer-devices-all-pages";
    });
    const revokeObjectURL = vi.fn();
    Object.defineProperty(URL, "createObjectURL", { configurable: true, value: createObjectURL });
    Object.defineProperty(URL, "revokeObjectURL", { configurable: true, value: revokeObjectURL });

    const ids = Array.from({ length: 52 }, (_, index) =>
      "77777777-7777-4777-8777-" + String(index + 1).padStart(12, "0"));
    mocks.tables.customer_assets = ids.map((id, index) =>
      asset(id, "جهاز " + (index + 1), "SER-" + String(index + 1).padStart(3, "0"),
        "88888888-8888-4888-8888-" + String(index + 1).padStart(12, "0"),
        "99999999-9999-4999-8999-" + String(index + 1).padStart(12, "0")));
    mocks.tables.products = ids.map((id, index) => ({ id, name: "صنف " + (index + 1), item_code: "ITEM-" + (index + 1) }));
    mocks.tables.orders = ids.map((_, index) => ({
      id: "88888888-8888-4888-8888-" + String(index + 1).padStart(12, "0"),
      order_number: "SO-" + String(index + 1).padStart(3, "0"),
    }));
    mocks.tables.customer_invoices = ids.map((_, index) => ({
      id: "99999999-9999-4999-8999-" + String(index + 1).padStart(12, "0"),
      invoice_number: "INV-" + String(index + 1).padStart(3, "0"),
    }));

    try {
      render(<CustomerMyDevicesPage />);
      await screen.findByRole("heading", { name: "أجهزتي وأصولي" });
      await waitFor(() => expect(screen.getByRole("button", { name: "تصدير سجل الأجهزة الكامل CSV" })).toBeEnabled());
      fireEvent.click(screen.getByRole("button", { name: "تصدير سجل الأجهزة الكامل CSV" }));
      await waitFor(() => expect(blobs).toHaveLength(1));
      expect(mocks.assetRangeCalls).toContainEqual([50, 51]);

      const csv = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result ?? ""));
        reader.onerror = () => reject(reader.error);
        reader.readAsText(blobs[0], "utf-8");
      });
      expect(csv).toContain('"SER-052"');
      expect(csv).toContain('"SO-052"');
      expect(csv).toContain('"INV-052"');
      expect(csv).toContain('"ITEM-52"');
    } finally {
      if (originalCreate) Object.defineProperty(URL, "createObjectURL", originalCreate);
      else Reflect.deleteProperty(URL, "createObjectURL");
      if (originalRevoke) Object.defineProperty(URL, "revokeObjectURL", originalRevoke);
      else Reflect.deleteProperty(URL, "revokeObjectURL");
    }
  });

  it("does not download partial assets when a later RLS page fails or the session changes", async () => {
    const originalCreate = Object.getOwnPropertyDescriptor(URL, "createObjectURL");
    const originalRevoke = Object.getOwnPropertyDescriptor(URL, "revokeObjectURL");
    const createObjectURL = vi.fn(() => "blob:must-not-download");
    Object.defineProperty(URL, "createObjectURL", { configurable: true, value: createObjectURL });
    Object.defineProperty(URL, "revokeObjectURL", { configurable: true, value: vi.fn() });

    try {
      const ids = Array.from({ length: 52 }, (_, index) =>
        "77777777-7777-4777-8777-" + String(index + 1).padStart(12, "0"));
      mocks.tables.customer_assets = ids.map((id, index) =>
        asset(id, "جهاز " + (index + 1), "SER-" + (index + 1),
          "88888888-8888-4888-8888-" + String(index + 1).padStart(12, "0"),
          "99999999-9999-4999-8999-" + String(index + 1).padStart(12, "0")));
      mocks.tables.products = [];
      mocks.tables.orders = [];
      mocks.tables.customer_invoices = [];
      render(<CustomerMyDevicesPage />);
      await screen.findByRole("heading", { name: "أجهزتي وأصولي" });
      await waitFor(() => expect(mocks.assetRangeCalls.length).toBeGreaterThan(0));
      mocks.failAssetOffset = 50;
      fireEvent.click(screen.getByRole("button", { name: "تصدير سجل الأجهزة الكامل CSV" }));
      expect(await screen.findByRole("alert")).toHaveTextContent(/تعذر تحميل صفحة كاملة|simulated customer asset page failure/);
      expect(createObjectURL).not.toHaveBeenCalled();
    } finally {
      if (originalCreate) Object.defineProperty(URL, "createObjectURL", originalCreate);
      else Reflect.deleteProperty(URL, "createObjectURL");
      if (originalRevoke) Object.defineProperty(URL, "revokeObjectURL", originalRevoke);
      else Reflect.deleteProperty(URL, "revokeObjectURL");
    }
  });


  it("blocks full device export when the authenticated customer session changes during loading", async () => {
    const originalCreate = Object.getOwnPropertyDescriptor(URL, "createObjectURL");
    const originalRevoke = Object.getOwnPropertyDescriptor(URL, "revokeObjectURL");
    const createObjectURL = vi.fn(() => "blob:wrong-session");
    Object.defineProperty(URL, "createObjectURL", { configurable: true, value: createObjectURL });
    Object.defineProperty(URL, "revokeObjectURL", { configurable: true, value: vi.fn() });
    mocks.sessionCalls = 0;
    mocks.sessionSwitchAfter = 2;

    try {
      render(<CustomerMyDevicesPage />);
      await screen.findByRole("heading", { name: "أجهزتي وأصولي" });
      fireEvent.click(screen.getByRole("button", { name: "تصدير سجل الأجهزة الكامل CSV" }));
      await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent(/تغير حساب العميل|انتهت جلسته/));
      expect(mocks.sessionCalls).toBe(2);
      expect(createObjectURL).not.toHaveBeenCalled();
    } finally {
      if (originalCreate) Object.defineProperty(URL, "createObjectURL", originalCreate);
      else Reflect.deleteProperty(URL, "createObjectURL");
      if (originalRevoke) Object.defineProperty(URL, "revokeObjectURL", originalRevoke);
      else Reflect.deleteProperty(URL, "revokeObjectURL");
    }
  });

});
