// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { SupplierQuote } from "@/lib/supplier-quotes";

const mocks = vi.hoisted(() => ({
  useAuth: vi.fn(),
  fetchQuotes: vi.fn(),
  fetchSuppliers: vi.fn(),
  fetchProducts: vi.fn(),
  fetchWarehouses: vi.fn(),
}));
vi.mock("@/lib/auth", () => ({ useAuth: mocks.useAuth }));
vi.mock("@/lib/supplier-quotes", () => ({
  fetchSupplierQuotes: mocks.fetchQuotes,
  createSupplierQuote: vi.fn(),
  awardSupplierQuote: vi.fn(),
}));
vi.mock("@/lib/api", () => ({
  fetchSuppliers: mocks.fetchSuppliers,
  fetchProducts: mocks.fetchProducts,
  fetchActiveInventoryWarehouses: mocks.fetchWarehouses,
}));
vi.mock("@/components/SupplierQuoteComparisonPrintSheet", () => ({
  SupplierQuoteComparisonPrintSheet: () => null,
}));

import { SupplierQuoteWorkspace } from "@/components/SupplierQuoteWorkspace";

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((res) => { resolve = res; });
  return { promise, resolve };
}
function auth(id: string, revision: number) {
  return { ready: true, sessionRevision: revision, user: { id, profileId: "profile-" + id, roles: ["manager"] } };
}
function quote(supplierName: string): SupplierQuote {
  return {
    id: "quote-" + supplierName,
    supplier_id: "supplier-" + supplierName,
    supplier_name: supplierName,
    supplier_code: "SUP-" + supplierName,
    quote_number: "Q-" + supplierName,
    supplier_reference: null,
    currency: "YER",
    valid_until: null,
    delivery_days: null,
    payment_terms: null,
    notes: null,
    status: "received",
    purchase_order_id: null,
    created_at: "2026-12-15T00:00:00Z",
    updated_at: "2026-12-15T00:00:00Z",
    items: [{
      id: "line-" + supplierName,
      product_id: "product-" + supplierName,
      item_code: "SKU-" + supplierName,
      product_name: "Product " + supplierName,
      unit: "carton",
      quantity_quoted: 2,
      unit_cost: 3,
      line_total: 6,
    }],
  };
}
describe("supplier quote workspace session isolation", () => {
  afterEach(() => cleanup());
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.useAuth.mockReturnValue(auth("tenant-a-user", 1));
    mocks.fetchSuppliers.mockResolvedValue([]);
    mocks.fetchProducts.mockResolvedValue([]);
    mocks.fetchWarehouses.mockResolvedValue([]);
  });

  it("clears tenant A quotes before tenant B paints and ignores delayed A operational data", async () => {
    const lateA = deferred<SupplierQuote[]>();
    const tenantB = deferred<SupplierQuote[]>();
    mocks.fetchQuotes
      .mockResolvedValueOnce([quote("A")])
      .mockReturnValueOnce(lateA.promise)
      .mockReturnValueOnce(tenantB.promise);
    const view = render(<SupplierQuoteWorkspace />);

    expect(await screen.findByText("Q-A")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "تحديث العروض" }));
    await waitFor(() => expect(mocks.fetchQuotes).toHaveBeenCalledTimes(2));

    mocks.useAuth.mockReturnValue(auth("tenant-b-user", 2));
    view.rerender(<SupplierQuoteWorkspace />);
    expect(screen.queryByText("Q-A")).not.toBeInTheDocument();
    await waitFor(() => expect(mocks.fetchQuotes).toHaveBeenCalledTimes(3));

    await act(async () => { tenantB.resolve([quote("B")]); await tenantB.promise; });
    expect(await screen.findByText("Q-B")).toBeInTheDocument();
    await act(async () => { lateA.resolve([quote("A delayed")]); await lateA.promise; });
    await waitFor(() => expect(screen.queryByText("Q-A delayed")).not.toBeInTheDocument());
    expect(screen.getByText("Q-B")).toBeInTheDocument();
  });
});
