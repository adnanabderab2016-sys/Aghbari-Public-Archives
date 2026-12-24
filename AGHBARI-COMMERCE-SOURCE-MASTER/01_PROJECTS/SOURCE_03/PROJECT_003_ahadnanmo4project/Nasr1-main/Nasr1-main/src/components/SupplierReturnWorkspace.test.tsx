// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { SupplierReturnWorkspaceData } from "@/lib/supplier-returns";

const mocks = vi.hoisted(() => ({
  useAuth: vi.fn(),
  fetchReturns: vi.fn(),
}));
vi.mock("@/lib/auth", () => ({ useAuth: mocks.useAuth }));
vi.mock("@/lib/supplier-returns", () => ({
  fetchSupplierReturns: mocks.fetchReturns,
  createSupplierReturn: vi.fn(),
  postSupplierReturn: vi.fn(),
}));
vi.mock("@/components/SupplierReturnDocumentActions", () => ({
  SupplierReturnDocumentActions: () => null,
}));

import { SupplierReturnWorkspace } from "@/components/SupplierReturnWorkspace";

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((res) => { resolve = res; });
  return { promise, resolve };
}
function auth(id: string, revision: number) {
  return { ready: true, sessionRevision: revision, user: { id, profileId: "profile-" + id, roles: ["manager"] } };
}
function workspace(returnNumber: string): SupplierReturnWorkspaceData {
  return {
    receipts: [],
    returns: [{
      id: "return-" + returnNumber,
      returnNumber,
      sourceReceiptId: "receipt-" + returnNumber,
      sourceReceiptNumber: "GRN-" + returnNumber,
      purchaseOrderId: "po-" + returnNumber,
      purchaseOrderNumber: "PO-" + returnNumber,
      supplierId: "supplier-" + returnNumber,
      supplierName: "Supplier " + returnNumber,
      warehouseId: "warehouse-" + returnNumber,
      warehouseName: "Warehouse",
      currency: "YER",
      status: "draft",
      reason: "Damaged goods",
      notes: null,
      totalCost: 25,
      createdAt: "2026-12-15T00:00:00Z",
      postedAt: null,
      postedBy: null,
      items: [],
    }],
  };
}
describe("supplier return workspace session isolation", () => {
  afterEach(() => cleanup());
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.useAuth.mockReturnValue(auth("tenant-a-user", 1));
  });

  it("clears tenant A returns before tenant B paints and rejects delayed A data", async () => {
    const lateA = deferred<SupplierReturnWorkspaceData>();
    const tenantB = deferred<SupplierReturnWorkspaceData>();
    mocks.fetchReturns
      .mockResolvedValueOnce(workspace("RET-A"))
      .mockReturnValueOnce(lateA.promise)
      .mockReturnValueOnce(tenantB.promise);
    const view = render(<SupplierReturnWorkspace />);

    expect(await screen.findByText("RET-A")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "تحديث البيانات" }));
    await waitFor(() => expect(mocks.fetchReturns).toHaveBeenCalledTimes(2));

    mocks.useAuth.mockReturnValue(auth("tenant-b-user", 2));
    view.rerender(<SupplierReturnWorkspace />);
    expect(screen.queryByText("RET-A")).not.toBeInTheDocument();
    await waitFor(() => expect(mocks.fetchReturns).toHaveBeenCalledTimes(3));

    await act(async () => { tenantB.resolve(workspace("RET-B")); await tenantB.promise; });
    expect(await screen.findByText("RET-B")).toBeInTheDocument();
    await act(async () => { lateA.resolve(workspace("RET-A delayed")); await lateA.promise; });
    await waitFor(() => expect(screen.queryByText("RET-A delayed")).not.toBeInTheDocument());
    expect(screen.getByText("RET-B")).toBeInTheDocument();
  });
});
