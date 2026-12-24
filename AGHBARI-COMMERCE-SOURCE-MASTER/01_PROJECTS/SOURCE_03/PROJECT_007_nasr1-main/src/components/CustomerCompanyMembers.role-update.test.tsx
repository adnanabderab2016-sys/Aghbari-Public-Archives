// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  fetchWorkspace: vi.fn(),
  createInvite: vi.fn(),
  revokeMember: vi.fn(),
  revokeInvite: vi.fn(),
  acceptInvite: vi.fn(),
  updateRole: vi.fn(),
  memberRole: "buyer" as "buyer" | "finance" | "viewer",
}));

vi.mock("@/lib/auth", () => ({
  useAuth: () => ({
    user: {
      id: "owner-auth",
      profileId: "owner-profile",
      name: "مالك الشركة",
      isStaff: false,
      roles: ["customer"],
    },
    ready: true,
    sessionRevision: 1,
  }),
}));
vi.mock("@/components/Login", () => ({ Login: () => null }));
vi.mock("@tanstack/react-router", () => ({
  Link: ({ to, children }: { to: string; children: ReactNode }) => <a href={to}>{children}</a>,
}));
vi.mock("@/lib/customer-company-members", () => ({
  acceptCompanyInvitation: (...args: unknown[]) => mocks.acceptInvite(...args),
  createCompanyInvitation: (...args: unknown[]) => mocks.createInvite(...args),
  fetchCompanyMembershipWorkspace: (...args: unknown[]) => mocks.fetchWorkspace(...args),
  revokeCompanyInvitation: (...args: unknown[]) => mocks.revokeInvite(...args),
  revokeCompanyMember: (...args: unknown[]) => mocks.revokeMember(...args),
  updateCompanyMemberRole: (...args: unknown[]) => mocks.updateRole(...args),
}));

import { CustomerCompanyMembersPage } from "./CustomerCompanyMembers";

const activeProfileId = "20000000-0000-4000-8000-000000000004";
const revokedProfileId = "20000000-0000-4000-8000-000000000005";
const activeMembershipId = "50000000-0000-4000-8000-000000000001";

function member(profileId: string, name: string, status: "active" | "revoked", role: "buyer" | "finance" | "viewer") {
  return {
    profile_id: profileId,
    full_name: name,
    email: name.toLowerCase().replace(/\s+/g, ".") + "@example.invalid",
    member_role: role,
    status,
    accepted_at: "2026-12-01T10:00:00.000Z",
    created_at: "2026-11-30T10:00:00.000Z",
    updated_at: "2026-12-01T10:00:00.000Z",
  };
}

function workspace() {
  return {
    company_name: "شركة اختبار",
    members: [
      member(activeProfileId, "أحمد العضو", "active", mocks.memberRole),
      member(revokedProfileId, "عضو ملغى", "revoked", "viewer"),
    ],
    invitations: [],
  };
}

beforeEach(() => {
  mocks.memberRole = "buyer";
  mocks.fetchWorkspace.mockImplementation(async () => workspace());
  mocks.updateRole.mockImplementation(async (profileId: string, nextRole: "buyer" | "finance" | "viewer") => {
    const previous = mocks.memberRole;
    mocks.memberRole = nextRole;
    return {
      membership_id: activeMembershipId,
      member_profile_id: profileId,
      previous_role: previous,
      member_role: nextRole,
      status: "active",
      changed: previous !== nextRole,
      updated_at: "2026-12-09T12:00:00.000Z",
    };
  });
  vi.spyOn(window, "confirm").mockReturnValue(true);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

describe("CustomerCompanyMembers role editor", () => {
  it("shows the role editor only for active members and reloads the server-confirmed role", async () => {
    render(<CustomerCompanyMembersPage />);
    const activeSelect = await screen.findByRole("combobox", { name: "تغيير دور أحمد العضو" });

    expect(activeSelect).toHaveValue("buyer");
    expect(screen.queryByRole("combobox", { name: "تغيير دور عضو ملغى" })).not.toBeInTheDocument();
    expect(screen.getByText(/عضوية ملغاة؛ لا يمكن تغيير دورها/)).toBeInTheDocument();

    fireEvent.change(activeSelect, { target: { value: "finance" } });

    await waitFor(() => expect(mocks.updateRole).toHaveBeenCalledWith(activeProfileId, "finance"));
    expect(window.confirm).toHaveBeenCalledWith(expect.stringContaining("من «مسؤول المشتريات» إلى «المحاسب»"));
    await waitFor(() => expect(activeSelect).toHaveValue("finance"));
    expect(mocks.fetchWorkspace).toHaveBeenCalledTimes(2);
    expect(screen.getByRole("status")).toHaveTextContent("أكد الخادم تحديث دور أحمد العضو إلى «المحاسب»");
  });

  it("keeps the current role when the owner cancels the confirmation", async () => {
    vi.mocked(window.confirm).mockReturnValueOnce(false);
    render(<CustomerCompanyMembersPage />);
    const activeSelect = await screen.findByRole("combobox", { name: "تغيير دور أحمد العضو" });

    fireEvent.change(activeSelect, { target: { value: "finance" } });

    expect(window.confirm).toHaveBeenCalledTimes(1);
    expect(mocks.updateRole).not.toHaveBeenCalled();
    expect(activeSelect).toHaveValue("buyer");
    expect(mocks.fetchWorkspace).toHaveBeenCalledTimes(1);
  });

  it("does not optimistically change the selected role when the role RPC fails", async () => {
    mocks.updateRole.mockRejectedValueOnce(new Error("permission denied"));
    render(<CustomerCompanyMembersPage />);
    const activeSelect = await screen.findByRole("combobox", { name: "تغيير دور أحمد العضو" });

    fireEvent.change(activeSelect, { target: { value: "finance" } });

    expect(await screen.findByRole("alert")).toHaveTextContent("permission denied");
    expect(activeSelect).toHaveValue("buyer");
    expect(mocks.fetchWorkspace).toHaveBeenCalledTimes(1);
  });

  it("disables the role editor while the authenticated RPC is unresolved", async () => {
    let resolveUpdate: ((value: unknown) => void) | undefined;
    mocks.updateRole.mockReturnValueOnce(new Promise((resolve) => { resolveUpdate = resolve; }));
    render(<CustomerCompanyMembersPage />);
    const activeSelect = await screen.findByRole("combobox", { name: "تغيير دور أحمد العضو" });

    fireEvent.change(activeSelect, { target: { value: "viewer" } });

    await waitFor(() => expect(activeSelect).toBeDisabled());
    // The unresolved RPC represents a server write that commits before its
    // response reaches the browser; the subsequent workspace reload must read it.
    mocks.memberRole = "viewer";
    resolveUpdate?.({
      membership_id: activeMembershipId,
      member_profile_id: activeProfileId,
      previous_role: "buyer",
      member_role: "viewer",
      status: "active",
      changed: true,
      updated_at: "2026-12-09T12:00:00.000Z",
    });
    await waitFor(() => expect(activeSelect).toHaveValue("viewer"));
  });
});
