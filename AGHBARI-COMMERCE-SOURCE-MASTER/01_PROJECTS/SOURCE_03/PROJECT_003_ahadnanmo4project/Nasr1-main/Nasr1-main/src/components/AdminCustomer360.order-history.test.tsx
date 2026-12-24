// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";

const mocks = vi.hoisted(() => ({ fetchPage: vi.fn() }));
vi.mock("@/lib/api", () => ({ fetchStaffCustomerOrderHistoryPage: mocks.fetchPage }));
vi.mock("@/lib/supabase", () => ({
  supabase: { rpc: vi.fn() },
  getCurrentTenantScope: vi.fn(),
}));
vi.mock("@/components/AdminPages", () => ({
  Button: ({ children, disabled, onClick, type = "button", variant }: {
    children: ReactNode; disabled?: boolean; onClick?: () => void; type?: "button" | "submit" | "reset"; variant?: string;
  }) => <button type={type} disabled={disabled} onClick={onClick} data-variant={variant}>{children}</button>,
  Empty: ({ text }: { text: string }) => <p role="status">{text}</p>,
  ErrorBox: ({ message }: { message: string }) => <p role="alert">{message}</p>,
  Loading: () => <p role="status">جار التحميل</p>,
  Modal: () => null,
  TableWrap: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));

import { Customer360OrderHistory } from "@/components/AdminCustomer360";

const CUSTOMER_ID = "10000000-0000-4000-8000-000000000001";
const FIRST_ID = "20000000-0000-4000-8000-000000000001";
const SECOND_ID = "20000000-0000-4000-8000-000000000002";
const FIRST_CURSOR = { created_at: "2026-12-12T10:00:00.000Z", id: FIRST_ID };

function order(id: string, orderNumber: string) {
  return {
    id,
    order_number: orderNumber,
    status: "confirmed",
    total_amount: 1200,
    total_items: 3,
    created_at: "2026-12-12T10:00:00.000Z",
  };
}

afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });
beforeEach(() => vi.clearAllMocks());


describe("Customer360OrderHistory pagination", () => {
  it("appends the next order page and removes the latest-20 display cap", async () => {
    mocks.fetchPage
      .mockResolvedValueOnce({
        records: [order(FIRST_ID, "ORD-1001")],
        hasMore: true,
        nextCursor: FIRST_CURSOR,
      })
      .mockResolvedValueOnce({
        records: [order(SECOND_ID, "ORD-1002")],
        hasMore: false,
        nextCursor: null,
      });

    render(<Customer360OrderHistory customerId={CUSTOMER_ID} totalCount={2} />);

    expect(await screen.findByText("ORD-1001")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "تحميل 20 طلبًا إضافيًا" }));

    expect(await screen.findByText("ORD-1002")).toBeInTheDocument();
    expect(mocks.fetchPage).toHaveBeenNthCalledWith(1, CUSTOMER_ID, 20, null);
    expect(mocks.fetchPage).toHaveBeenNthCalledWith(2, CUSTOMER_ID, 20, FIRST_CURSOR);
    expect(screen.getAllByText("ORD-1001")).toHaveLength(1);
    expect(screen.getAllByText("ORD-1002")).toHaveLength(1);
    expect(screen.getByText(/تم تحميل .* من .* طلبًا محفوظًا/)).toBeInTheDocument();
    expect(screen.getByText(/وصلت إلى نهاية سجل الطلبات/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "تحميل 20 طلبًا إضافيًا" })).not.toBeInTheDocument();
  });

  it("keeps existing orders visible after a lost response and safely retries the same cursor", async () => {
    mocks.fetchPage
      .mockResolvedValueOnce({
        records: [order(FIRST_ID, "ORD-1001")],
        hasMore: true,
        nextCursor: FIRST_CURSOR,
      })
      .mockRejectedValueOnce(new Error("انقطع الاتصال"))
      .mockResolvedValueOnce({
        records: [order(SECOND_ID, "ORD-1002")],
        hasMore: false,
        nextCursor: null,
      });

    render(<Customer360OrderHistory customerId={CUSTOMER_ID} totalCount={2} />);

    expect(await screen.findByText("ORD-1001")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "تحميل 20 طلبًا إضافيًا" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("انقطع الاتصال");
    expect(screen.getByText("ORD-1001")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "تحميل 20 طلبًا إضافيًا" }));
    expect(await screen.findByText("ORD-1002")).toBeInTheDocument();
    expect(mocks.fetchPage).toHaveBeenNthCalledWith(3, CUSTOMER_ID, 20, FIRST_CURSOR);
    await waitFor(() => expect(screen.queryByRole("alert")).not.toBeInTheDocument());
  });

  it("discards a late page from the previous customer after the Customer 360 selection changes", async () => {
    const nextCustomerId = "10000000-0000-4000-8000-000000000002";
    type Page = {
      records: ReturnType<typeof order>[];
      hasMore: boolean;
      nextCursor: typeof FIRST_CURSOR | null;
    };
    let resolvePrevious: ((page: Page) => void) | null = null;

    mocks.fetchPage.mockImplementation((requestedCustomerId: string) => {
      if (requestedCustomerId === CUSTOMER_ID) {
        return new Promise<Page>((resolve) => { resolvePrevious = resolve; });
      }
      return Promise.resolve({
        records: [order(SECOND_ID, "ORD-B-2001")],
        hasMore: false,
        nextCursor: null,
      } satisfies Page);
    });

    const view = render(<Customer360OrderHistory customerId={CUSTOMER_ID} totalCount={1} />);
    await waitFor(() => expect(mocks.fetchPage).toHaveBeenCalledWith(CUSTOMER_ID, 20, null));

    view.rerender(<Customer360OrderHistory customerId={nextCustomerId} totalCount={1} />);
    expect(await screen.findByText("ORD-B-2001")).toBeInTheDocument();

    await act(async () => {
      resolvePrevious?.({
        records: [order(FIRST_ID, "ORD-A-1001")],
        hasMore: false,
        nextCursor: null,
      });
    });

    expect(screen.getByText("ORD-B-2001")).toBeInTheDocument();
    expect(screen.queryByText("ORD-A-1001")).not.toBeInTheDocument();
  });


  it("exports every server page only after count verification and neutralizes spreadsheet formulas", async () => {
    const firstHundred = Array.from({ length: 100 }, (_value, index) => order(
      "20000000-0000-4000-8000-" + String(index + 1).padStart(12, "0"),
      index === 0 ? '=HYPERLINK("https://evil.invalid","open")' : "ORD-" + String(index + 1).padStart(4, "0"),
    ));
    const firstPageCursor = {
      created_at: firstHundred[19]!.created_at,
      id: firstHundred[19]!.id,
    };
    const exportCursor = {
      created_at: firstHundred[99]!.created_at,
      id: firstHundred[99]!.id,
    };
    const finalOrder = order("20000000-0000-4000-8000-000000000101", "ORD-0101");
    mocks.fetchPage
      .mockResolvedValueOnce({
        records: firstHundred.slice(0, 20),
        hasMore: true,
        nextCursor: firstPageCursor,
      })
      .mockResolvedValueOnce({
        records: firstHundred,
        hasMore: true,
        nextCursor: exportCursor,
      })
      .mockResolvedValueOnce({
        records: [finalOrder],
        hasMore: false,
        nextCursor: null,
      });

    class CapturedCsvBlob {
      readonly content: string;

      constructor(parts: BlobPart[]) {
        this.content = parts.map((part) => typeof part === "string" ? part : "").join("");
      }

      async text(): Promise<string> {
        return this.content;
      }
    }
    vi.stubGlobal("Blob", CapturedCsvBlob);
    const createObjectURL = vi.fn((_blob: Blob) => "blob:customer-order-history");
    const revokeObjectURL = vi.fn();
    vi.stubGlobal("URL", { createObjectURL, revokeObjectURL });
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});

    render(<Customer360OrderHistory customerId={CUSTOMER_ID} totalCount={101} />);

    expect(await screen.findByText(firstHundred[0]!.order_number)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "تنزيل سجل الطلبات الكامل CSV" }));

    expect(await screen.findByText(/تم تنزيل سجل الطلبات الكامل:.*طلب/)).toBeInTheDocument();
    expect(mocks.fetchPage).toHaveBeenNthCalledWith(1, CUSTOMER_ID, 20, null);
    expect(mocks.fetchPage).toHaveBeenNthCalledWith(2, CUSTOMER_ID, 100, null);
    expect(mocks.fetchPage).toHaveBeenNthCalledWith(3, CUSTOMER_ID, 100, exportCursor);
    expect(click).toHaveBeenCalledOnce();
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:customer-order-history");

    const blob = createObjectURL.mock.calls[0]?.[0];
    expect(blob).toBeInstanceOf(CapturedCsvBlob);
    const csv = await blob!.text();
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    expect(csv).toContain(`'=HYPERLINK(""https://evil.invalid"",""open"")`);
    expect(csv).toContain("ORD-0101");
    expect(csv).toContain("تاريخ الطلب");
    expect(csv).not.toContain("cost_price");
    expect(csv).not.toContain("margin");
  });

  it("rejects a repeated order across export pages without creating a partial download", async () => {
    const repeated = order(FIRST_ID, "ORD-1001");
    mocks.fetchPage
      .mockResolvedValueOnce({
        records: [repeated],
        hasMore: true,
        nextCursor: FIRST_CURSOR,
      })
      .mockResolvedValueOnce({
        records: [repeated],
        hasMore: true,
        nextCursor: FIRST_CURSOR,
      })
      .mockResolvedValueOnce({
        records: [repeated],
        hasMore: false,
        nextCursor: null,
      });
    const createObjectURL = vi.fn((_blob: Blob) => "blob:should-not-exist");
    vi.stubGlobal("URL", {
      createObjectURL,
      revokeObjectURL: vi.fn(),
    });

    render(<Customer360OrderHistory customerId={CUSTOMER_ID} totalCount={2} />);
    expect(await screen.findByText("ORD-1001")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "تنزيل سجل الطلبات الكامل CSV" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("مكرراً بين صفحات السجل");
    expect(mocks.fetchPage).toHaveBeenNthCalledWith(2, CUSTOMER_ID, 100, null);
    expect(mocks.fetchPage).toHaveBeenNthCalledWith(3, CUSTOMER_ID, 100, FIRST_CURSOR);
    expect(createObjectURL).not.toHaveBeenCalled();
  });

});
