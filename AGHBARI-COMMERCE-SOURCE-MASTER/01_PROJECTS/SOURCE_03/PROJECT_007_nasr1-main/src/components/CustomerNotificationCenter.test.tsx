// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { CustomerNotificationCenter } from "./CustomerNotificationCenter";

const mocks = vi.hoisted(() => ({
  user: { id: "auth-user", profileId: "customer-profile", isStaff: false, roles: ["customer"] },
  notifications: [] as Array<Record<string, unknown>>,
  refetch: vi.fn(),
  fetchOlder: vi.fn(),
  markAll: vi.fn(),
  markRead: vi.fn(),
  navigate: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({ useAuth: () => ({ user: mocks.user, ready: true, sessionRevision: 1 }) }));
vi.mock("@/lib/useFetch", () => ({
  useFetch: () => ({ data: mocks.notifications, loading: false, error: null, refetch: mocks.refetch }),
}));
vi.mock("@/lib/api", () => ({
  fetchNotifications: vi.fn(),
  fetchOlderNotifications: mocks.fetchOlder,
  markAllNotificationsRead: mocks.markAll,
  markNotificationRead: mocks.markRead,
}));
vi.mock("@tanstack/react-router", () => ({
  Link: ({ to, children, ...props }: { to: string; children: ReactNode; [key: string]: unknown }) =>
    <a href={to} {...props}>{children}</a>,
  useNavigate: () => mocks.navigate,
}));

function notification(id: string) {
  return {
    id,
    organization_id: "organization-1",
    profile_id: "customer-profile",
    title: "تحديث طلب",
    body: "تم تحديث حالة طلبك.",
    type: "info",
    is_read: false,
    created_at: "2026-12-10T00:00:00.000Z",
    entity_type: null,
    entity_id: null,
  };
}

beforeEach(() => {
  mocks.notifications = [notification("notification-1"), notification("notification-2")];
  mocks.refetch.mockReset();
  mocks.fetchOlder.mockReset();
  mocks.markAll.mockReset();
  mocks.markRead.mockReset();
  mocks.navigate.mockReset();
});
afterEach(() => cleanup());

describe("customer notification action serialization", () => {
  it("locks every notification action, mark-all, refresh and pagination while one read is pending", async () => {
    let finishRead!: () => void;
    mocks.markRead.mockImplementation(() => new Promise<void>((resolve) => { finishRead = resolve; }));

    render(<CustomerNotificationCenter />);
    const readButtons = screen.getAllByRole("button", { name: "تعليم كمقروء" });
    expect(readButtons).toHaveLength(2);

    fireEvent.click(readButtons[0]);
    await waitFor(() => expect(mocks.markRead).toHaveBeenCalledWith("notification-1"));

    expect(screen.getAllByRole("button", { name: "تعليم كمقروء" }).every((button) => (button as HTMLButtonElement).disabled)).toBe(true);
    expect(screen.getByRole("button", { name: "تعليم الكل كمقروء" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "تحديث" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "تحميل التنبيهات الأقدم" })).toBeDisabled();

    finishRead();
    await waitFor(() => {
      expect(screen.getAllByRole("button", { name: "تعليم كمقروء" }).some((button) => !(button as HTMLButtonElement).disabled)).toBe(true);
    });
  });
});
