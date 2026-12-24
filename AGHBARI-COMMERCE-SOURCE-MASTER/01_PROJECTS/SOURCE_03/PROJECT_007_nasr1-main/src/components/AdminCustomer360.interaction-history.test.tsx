// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";

const mocks = vi.hoisted(() => ({
  fetchPage: vi.fn(),
  recordInteraction: vi.fn(),
  manageFollowUp: vi.fn(),
}));

vi.mock("@/lib/api", () => ({
  fetchCustomerInteractionHistoryPage: mocks.fetchPage,
  recordCustomerInteraction: mocks.recordInteraction,
  manageCustomerInteractionFollowUp: mocks.manageFollowUp,
}));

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

import { Customer360Interactions } from "@/components/AdminCustomer360";

const CUSTOMER_ID = "10000000-0000-4000-8000-000000000001";
const FIRST_ID = "20000000-0000-4000-8000-000000000001";
const SECOND_ID = "20000000-0000-4000-8000-000000000002";
const FIRST_CURSOR = {
  interaction_at: "2026-12-12T10:00:00.000Z",
  created_at: "2026-12-12T10:00:01.000Z",
  id: FIRST_ID,
};

function interaction(id: string, subject: string) {
  return {
    id,
    interaction_type: "call" as const,
    subject,
    details: subject + " details",
    interaction_at: "2026-12-12T10:00:00.000Z",
    next_follow_up_at: null,
    created_at: "2026-12-12T10:00:01.000Z",
    recorded_by_name: "مسؤول المبيعات",
    follow_up_task_id: null,
    follow_up_due_at: null,
    follow_up_status: null,
    follow_up_cancellation_reason: null,
    follow_up_updated_at: null,
  };
}

const FIRST_PAGE = {
  records: [interaction(FIRST_ID, "التواصل الأول")],
  hasMore: true,
  nextCursor: FIRST_CURSOR,
};
const LAST_PAGE = {
  records: [interaction(SECOND_ID, "التواصل الثاني")],
  hasMore: false,
  nextCursor: null,
};

afterEach(() => cleanup());
beforeEach(() => {
  vi.clearAllMocks();
});

describe("Customer360Interactions history pagination", () => {
  it("appends the next server page without duplicating the first page and reports the complete history", async () => {
    mocks.fetchPage
      .mockResolvedValueOnce(FIRST_PAGE)
      .mockResolvedValueOnce(LAST_PAGE);
    const onHistoryState = vi.fn();

    render(<Customer360Interactions customerId={CUSTOMER_ID} onHistoryState={onHistoryState} />);

    expect(await screen.findByText("التواصل الأول")).toBeInTheDocument();
    const more = screen.getByRole("button", { name: "تحميل 50 سجلًا إضافيًا" });
    fireEvent.click(more);

    expect(await screen.findByText("التواصل الثاني")).toBeInTheDocument();
    expect(mocks.fetchPage).toHaveBeenNthCalledWith(1, CUSTOMER_ID, 50, null);
    expect(mocks.fetchPage).toHaveBeenNthCalledWith(2, CUSTOMER_ID, 50, FIRST_CURSOR);
    expect(screen.getAllByText("التواصل الأول")).toHaveLength(1);
    expect(screen.getAllByText("التواصل الثاني")).toHaveLength(1);
    expect(screen.getByText(/تم تحميل .* سجل تواصل/)).toBeInTheDocument();
    expect(screen.getByText(/وصلت إلى نهاية سجل التواصل المحفوظ لهذا العميل/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "تحميل 50 سجلًا إضافيًا" })).not.toBeInTheDocument();
    expect(onHistoryState).toHaveBeenLastCalledWith(
      expect.arrayContaining([
        expect.objectContaining({ id: FIRST_ID }),
        expect.objectContaining({ id: SECOND_ID }),
      ]),
      false,
      "",
    );
  });

  it("keeps the loaded records visible after a page failure and permits a safe retry with the same cursor", async () => {
    mocks.fetchPage
      .mockResolvedValueOnce(FIRST_PAGE)
      .mockRejectedValueOnce(new Error("انقطع الاتصال"))
      .mockResolvedValueOnce(LAST_PAGE);

    render(<Customer360Interactions customerId={CUSTOMER_ID} onHistoryState={vi.fn()} />);

    expect(await screen.findByText("التواصل الأول")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "تحميل 50 سجلًا إضافيًا" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("انقطع الاتصال");
    expect(screen.getByText("التواصل الأول")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "تحميل 50 سجلًا إضافيًا" })).toBeEnabled();

    fireEvent.click(screen.getByRole("button", { name: "تحميل 50 سجلًا إضافيًا" }));
    expect(await screen.findByText("التواصل الثاني")).toBeInTheDocument();
    expect(mocks.fetchPage).toHaveBeenNthCalledWith(3, CUSTOMER_ID, 50, FIRST_CURSOR);
    await waitFor(() => expect(screen.queryByRole("alert")).not.toBeInTheDocument());
  });
});
