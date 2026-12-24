// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  useAuth: vi.fn(),
  fetchWorkspace: vi.fn(),
}));
vi.mock("@/lib/auth", () => ({ useAuth: mocks.useAuth }));
vi.mock("@/lib/supplier-credit-notes", () => ({ fetchSupplierCreditNoteWorkspace: mocks.fetchWorkspace }));
vi.mock("@/components/SupplierCreditNoteDocumentActions", () => ({
  SupplierCreditNoteDocumentActions: () => null,
}));

import { SupplierCreditNoteWorkspace } from "@/components/SupplierCreditNoteWorkspace";
import type { SupplierCreditNoteWorkspaceData } from "@/lib/supplier-credit-notes";

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((res) => { resolve = res; });
  return { promise, resolve };
}
function auth(id: string, revision: number) {
  return { ready: true, sessionRevision: revision, user: { id, profileId: "profile-" + id, roles: ["manager"] } };
}
function workspace(supplierName: string): SupplierCreditNoteWorkspaceData {
  return {
    accounts: [],
    returns: [{
      returnId: "return-" + supplierName,
      returnNumber: "RET-" + supplierName,
      sourceReceiptId: "receipt-" + supplierName,
      sourceReceiptNumber: "GRN-" + supplierName,
      purchaseOrderNumber: "PO-" + supplierName,
      supplierId: "supplier-" + supplierName,
      supplierName,
      postedAt: "2026-12-14T10:00:00Z",
      sourceAmount: 100,
      currency: "YER",
      creditNoteId: null,
      supplierCreditNoteNumber: null,
      creditNoteIssuedOn: null,
      actualAmount: null,
      varianceAmount: null,
      creditNoteStatus: null,
      varianceReviewReason: null,
      reviewHistory: [],
      sourceJournalEntryId: null,
      sourceJournalEntryNumber: null,
      sourceJournalStatus: null,
      inventoryAccountId: null,
      payableAccountId: null,
      journalEntryId: null,
      journalEntryNumber: null,
      journalStatus: null,
      varianceAccountId: null,
    }],
  };
}

describe("supplier credit-note workspace session isolation", () => {
  afterEach(() => cleanup());
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.useAuth.mockReturnValue(auth("tenant-a-user", 1));
  });

  it("clears tenant A rows on B and rejects a late A workspace response", async () => {
    const lateA = deferred<SupplierCreditNoteWorkspaceData>();
    const tenantB = deferred<SupplierCreditNoteWorkspaceData>();
    mocks.fetchWorkspace
      .mockResolvedValueOnce(workspace("Supplier A"))
      .mockReturnValueOnce(lateA.promise)
      .mockReturnValueOnce(tenantB.promise);

    const view = render(<SupplierCreditNoteWorkspace />);
    expect(await screen.findByText("مرتجع RET-Supplier A — Supplier A")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "تحديث القائمة" }));
    expect(mocks.fetchWorkspace).toHaveBeenCalledTimes(2);

    mocks.useAuth.mockReturnValue(auth("tenant-b-user", 2));
    view.rerender(<SupplierCreditNoteWorkspace />);
    expect(screen.queryByText("مرتجع RET-Supplier A — Supplier A")).not.toBeInTheDocument();
    expect(mocks.fetchWorkspace).toHaveBeenCalledTimes(3);

    await act(async () => {
      tenantB.resolve(workspace("Supplier B"));
      await tenantB.promise;
    });
    expect(await screen.findByText("مرتجع RET-Supplier B — Supplier B")).toBeInTheDocument();

    await act(async () => {
      lateA.resolve(workspace("Supplier A delayed"));
      await lateA.promise;
    });
    expect(screen.queryByText("مرتجع RET-Supplier A delayed — Supplier A delayed")).not.toBeInTheDocument();
    expect(screen.getByText("مرتجع RET-Supplier B — Supplier B")).toBeInTheDocument();
  });
});
