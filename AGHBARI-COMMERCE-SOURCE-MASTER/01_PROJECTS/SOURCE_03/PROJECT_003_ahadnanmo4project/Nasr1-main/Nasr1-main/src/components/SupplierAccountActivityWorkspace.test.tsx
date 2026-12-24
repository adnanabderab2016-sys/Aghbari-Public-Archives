// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { SupplierAccountActivityPayload } from "@/lib/supplier-account-activity";

const mocks = vi.hoisted(() => ({
  useAuth: vi.fn(),
  fetchActivity: vi.fn(),
}));
vi.mock("@/lib/auth", () => ({ useAuth: mocks.useAuth }));
vi.mock("@/lib/supplier-account-activity", () => ({ fetchSupplierAccountActivity: mocks.fetchActivity }));

import { SupplierAccountActivityWorkspace } from "@/components/SupplierAccountActivityWorkspace";

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((res) => { resolve = res; });
  return { promise, resolve };
}
function auth(id: string, revision: number) {
  return { ready: true, sessionRevision: revision, user: { id, profileId: "profile-" + id, roles: ["manager"] } };
}
function statement(supplierName: string): SupplierAccountActivityPayload {
  return {
    suppliers: [{
      supplierId: supplierName, supplierName, currency: "YER", activityCount: 1,
      debitTotal: 0, creditTotal: 12, netCreditMovement: 12, lastActivityDate: null,
      remainingPayable: null, pendingPaymentAmount: null, availableToAllocate: null,
      balanceComplete: false,
    }],
    currencyTotals: [{
      currency: "YER", debitTotal: 0, creditTotal: 12, netCreditMovement: 12,
      activityCount: 1, remainingPayable: null, pendingPaymentAmount: null,
      availableToAllocate: null, balanceComplete: false,
    }],
    entries: [],
    entryCount: 1, limit: 50, offset: 0, hasMore: false,
    asOfDate: "2026-12-15", settlementIncluded: true,
  };
}

describe("supplier account activity session isolation", () => {
  afterEach(() => cleanup());
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.useAuth.mockReturnValue(auth("tenant-a-user", 1));
  });

  it("clears tenant A before tenant B renders and ignores a late A statement response", async () => {
    const lateA = deferred<SupplierAccountActivityPayload>();
    const tenantB = deferred<SupplierAccountActivityPayload>();
    mocks.fetchActivity
      .mockResolvedValueOnce(statement("Supplier A"))
      .mockReturnValueOnce(lateA.promise)
      .mockReturnValueOnce(tenantB.promise);

    const view = render(<SupplierAccountActivityWorkspace />);
    expect(await screen.findByText("Supplier A")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "تحديث الكشف" }));
    expect(mocks.fetchActivity).toHaveBeenCalledTimes(2);

    mocks.useAuth.mockReturnValue(auth("tenant-b-user", 2));
    view.rerender(<SupplierAccountActivityWorkspace />);
    expect(screen.queryByText("Supplier A")).not.toBeInTheDocument();
    expect(mocks.fetchActivity).toHaveBeenCalledTimes(3);

    await act(async () => {
      tenantB.resolve(statement("Supplier B"));
      await tenantB.promise;
    });
    expect(await screen.findByText("Supplier B")).toBeInTheDocument();

    await act(async () => {
      lateA.resolve(statement("Supplier A delayed"));
      await lateA.promise;
    });
    expect(screen.queryByText("Supplier A delayed")).not.toBeInTheDocument();
    expect(screen.getByText("Supplier B")).toBeInTheDocument();
  });
});
