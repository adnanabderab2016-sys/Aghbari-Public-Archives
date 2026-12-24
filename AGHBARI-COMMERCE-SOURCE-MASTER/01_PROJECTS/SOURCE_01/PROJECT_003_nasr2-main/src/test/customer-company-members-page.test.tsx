import { act, type ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";

const mocks = vi.hoisted(() => ({
  auth: { ready: true, user: { isStaff: false } as { isStaff: boolean } | null },
  fetchWorkspace: vi.fn(),
  createInvite: vi.fn(),
  acceptInvite: vi.fn(),
  revokeMember: vi.fn(),
  revokeInvitation: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({ useAuth: () => mocks.auth }));
vi.mock("@/lib/customer-company-members", () => ({
  fetchCompanyMembershipWorkspace: mocks.fetchWorkspace,
  createCompanyInvitation: mocks.createInvite,
  acceptCompanyInvitation: mocks.acceptInvite,
  revokeCompanyMember: mocks.revokeMember,
  revokeCompanyInvitation: mocks.revokeInvitation,
}));
vi.mock("@/components/Login", () => ({
  Login: () => <div data-testid="login-placeholder">تسجيل الدخول</div>,
}));
vi.mock("@tanstack/react-router", () => ({
  Link: ({ to, children }: { to: string; children: ReactNode }) => <a href={to}>{children}</a>,
}));

const PROFILE_ID = "f4444444-4444-4444-8444-444444444444";
const INVITATION_ID = "d1111111-1111-4111-8111-111111111111";
const TOKEN = "a".repeat(64);
const workspace = {
  company_name: "شركة الأغبري",
  members: [{
    profile_id: PROFILE_ID,
    full_name: "سارة الأغبري",
    email: "archive-dc8aa8964810@example.invalid",
    member_role: "buyer",
    status: "active",
    accepted_at: "2026-10-19T10:00:00Z",
    created_at: "2026-10-19T10:00:00Z",
    updated_at: "2026-10-19T10:00:00Z",
  }],
  invitations: [{
    invitation_id: INVITATION_ID,
    invited_email: "archive-96b2bbb1d5ae@example.invalid",
    member_role: "finance",
    status: "pending",
    expires_at: "2026-10-27T10:00:00Z",
    created_at: "2026-10-20T10:00:00Z",
  }],
};

describe("customer company membership screens", () => {
  beforeEach(() => {
    mocks.auth = { ready: true, user: { isStaff: false } };
    mocks.fetchWorkspace.mockReset().mockResolvedValue(workspace);
    mocks.createInvite.mockReset().mockResolvedValue({
      invitation_id: INVITATION_ID,
      invited_email: "archive-96b2bbb1d5ae@example.invalid",
      member_role: "finance",
      invitation_token: TOKEN,
      expires_at: "2026-10-27T10:00:00Z",
    });
    mocks.acceptInvite.mockReset().mockResolvedValue({
      company_name: "شركة الأغبري",
      member_role: "buyer",
      status: "active",
    });
    mocks.revokeMember.mockReset().mockResolvedValue(undefined);
    mocks.revokeInvitation.mockReset().mockResolvedValue(undefined);
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    window.history.replaceState(null, "", "/");
  });

  it("clearly discloses that the invitation history is capped at the latest 100 records", async () => {
    const { CustomerCompanyMembersPage } = await import("@/components/CustomerCompanyMembers");
    render(<CustomerCompanyMembersPage />);

    expect(await screen.findByText(/يعرض هذا القسم آخر 100 دعوة فقط/)).toBeInTheDocument();
    expect(screen.getByText(/لا تعتبر القائمة سجلًا تاريخيًا كاملًا/)).toBeInTheDocument();
  });

  it("keeps the invitation history cap disclosure visible when the history is empty", async () => {
    mocks.fetchWorkspace.mockResolvedValueOnce({
      ...workspace,
      invitations: [],
    });
    const { CustomerCompanyMembersPage } = await import("@/components/CustomerCompanyMembers");
    render(<CustomerCompanyMembersPage />);

    expect(await screen.findByText("لا توجد دعوات محفوظة.")).toBeInTheDocument();
    expect(screen.getByText(/يعرض هذا القسم آخر 100 دعوة فقط/)).toBeInTheDocument();
    expect(screen.getByText("سجل الدعوات")).toBeInTheDocument();
  });

  it("blocks staff from the customer membership workspace before any membership read", async () => {
    mocks.auth = { ready: true, user: { isStaff: true } };
    const { CustomerCompanyMembersPage } = await import("@/components/CustomerCompanyMembers");
    render(<CustomerCompanyMembersPage />);

    expect(screen.getByText(/هذه الشاشة لمالك حساب العميل فقط/)).toBeInTheDocument();
    expect(mocks.fetchWorkspace).not.toHaveBeenCalled();
    expect(mocks.createInvite).not.toHaveBeenCalled();
  });

  it("creates a server-backed invitation and exposes a manual-share link", async () => {
    const { CustomerCompanyMembersPage } = await import("@/components/CustomerCompanyMembers");
    render(<CustomerCompanyMembersPage />);

    expect(await screen.findByText("سارة الأغبري")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("بريد العضو"), { target: { value: "archive-96b2bbb1d5ae@example.invalid" } });
    fireEvent.change(screen.getByLabelText("الدور التجاري"), { target: { value: "finance" } });
    fireEvent.click(await screen.findByRole("button", { name: "إنشاء رابط دعوة" }));

    await waitFor(() => expect(mocks.createInvite).toHaveBeenCalledWith("archive-96b2bbb1d5ae@example.invalid", "finance"));
    expect(await screen.findByText(/لم يُرسل بريد تلقائيًا؛ شارك الرابط يدويًا/)).toBeInTheDocument();
    const linkField = screen.getByLabelText(/رابط الدعوة/) as HTMLInputElement;
    expect(linkField.value).toContain("/company/accept-invitation?token=" + TOKEN);
  });

  it("creates only one invitation when two submit events arrive before the busy state rerenders", async () => {
    const invitation = {
      invitation_id: INVITATION_ID,
      invited_email: "archive-96b2bbb1d5ae@example.invalid",
      member_role: "finance",
      invitation_token: TOKEN,
      expires_at: "2026-10-27T10:00:00Z",
    };
    let resolveCreate: ((value: typeof invitation) => void) | undefined;
    mocks.createInvite.mockImplementationOnce(() => new Promise((resolve) => {
      resolveCreate = resolve;
    }));

    const { CustomerCompanyMembersPage } = await import("@/components/CustomerCompanyMembers");
    render(<CustomerCompanyMembersPage />);

    expect(await screen.findByText("سارة الأغبري")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("بريد العضو"), { target: { value: "archive-96b2bbb1d5ae@example.invalid" } });
    fireEvent.change(screen.getByLabelText("الدور التجاري"), { target: { value: "finance" } });
    const submit = await screen.findByRole("button", { name: "إنشاء رابط دعوة" });
    const form = submit.closest("form");
    expect(form).not.toBeNull();

    await act(async () => {
      form?.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
      form?.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
      await Promise.resolve();
    });

    expect(mocks.createInvite).toHaveBeenCalledTimes(1);
    expect(mocks.createInvite).toHaveBeenCalledWith("archive-96b2bbb1d5ae@example.invalid", "finance");

    await act(async () => {
      resolveCreate?.(invitation);
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    expect(await screen.findByText(/لم يُرسل بريد تلقائيًا؛ شارك الرابط يدويًا/)).toBeInTheDocument();
  });

  it("keeps invitation creation disabled until the company workspace is confirmed and supports retry", async () => {
    mocks.fetchWorkspace
      .mockReset()
      .mockRejectedValueOnce(new Error("تعذر تحميل أعضاء الشركة"))
      .mockResolvedValueOnce(workspace);

    const { CustomerCompanyMembersPage } = await import("@/components/CustomerCompanyMembers");
    render(<CustomerCompanyMembersPage />);

    expect(await screen.findByRole("alert")).toHaveTextContent("تعذر تحميل أعضاء الشركة");
    expect(screen.getByRole("button", { name: "إنشاء رابط دعوة" })).toBeDisabled();
    expect(mocks.createInvite).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "تحديث" }));
    expect(await screen.findByText("سارة الأغبري")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "إنشاء رابط دعوة" })).toBeEnabled();
    expect(mocks.createInvite).not.toHaveBeenCalled();
  });

  it("disables revocation against stale memberships if the workspace refresh fails", async () => {
    mocks.fetchWorkspace
      .mockReset()
      .mockResolvedValueOnce(workspace)
      .mockRejectedValueOnce(new Error("تعذر تحديث أعضاء الشركة"));

    const { CustomerCompanyMembersPage } = await import("@/components/CustomerCompanyMembers");
    render(<CustomerCompanyMembersPage />);

    expect(await screen.findByText("سارة الأغبري")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "إلغاء العضوية" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "إلغاء الدعوة" })).toBeEnabled();

    fireEvent.click(screen.getByRole("button", { name: "تحديث" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("تعذر تحديث أعضاء الشركة");

    const revokeMemberButton = screen.getByRole("button", { name: "إلغاء العضوية" });
    const revokeInvitationButton = screen.getByRole("button", { name: "إلغاء الدعوة" });
    expect(revokeMemberButton).toBeDisabled();
    expect(revokeInvitationButton).toBeDisabled();

    fireEvent.click(revokeMemberButton);
    fireEvent.click(revokeInvitationButton);
    expect(mocks.revokeMember).not.toHaveBeenCalled();
    expect(mocks.revokeInvitation).not.toHaveBeenCalled();
  });

  it("revokes active members and pending invitations only through their explicit actions", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    const { CustomerCompanyMembersPage } = await import("@/components/CustomerCompanyMembers");
    render(<CustomerCompanyMembersPage />);

    expect(await screen.findByText("سارة الأغبري")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "إلغاء العضوية" }));
    await waitFor(() => expect(mocks.revokeMember).toHaveBeenCalledWith(PROFILE_ID));

    fireEvent.click(screen.getByRole("button", { name: "إلغاء الدعوة" }));
    await waitFor(() => expect(mocks.revokeInvitation).toHaveBeenCalledWith(INVITATION_ID));
    expect(window.confirm).toHaveBeenCalledTimes(2);
  });

  it("accepts the URL token through the server and removes it from browser history after success", async () => {
    window.history.replaceState(null, "", "/company/accept-invitation?token=" + TOKEN);
    const { CompanyInvitationAcceptancePage } = await import("@/components/CustomerCompanyMembers");
    render(<CompanyInvitationAcceptancePage />);

    fireEvent.click(await screen.findByRole("button", { name: "قبول الدعوة والانضمام للشركة" }));
    expect(await screen.findByText("تم تفعيل العضوية")).toBeInTheDocument();
    expect(mocks.acceptInvite).toHaveBeenCalledWith(TOKEN);
    expect(window.location.pathname).toBe("/company/accept-invitation");
    expect(window.location.search).toBe("");
  });

  it("removes the bearer token before the acceptance request and preserves retry after a transient error", async () => {
    window.history.replaceState(null, "", "/company/accept-invitation?token=" + TOKEN);
    mocks.acceptInvite
      .mockImplementationOnce(async (token: string) => {
        expect(token).toBe(TOKEN);
        expect(window.location.search).toBe("");
        throw new Error("تعذر الاتصال مؤقتًا");
      })
      .mockResolvedValueOnce({
        company_name: "شركة الأغبري",
        member_role: "buyer",
        status: "active",
      });

    const { CompanyInvitationAcceptancePage } = await import("@/components/CustomerCompanyMembers");
    render(<CompanyInvitationAcceptancePage />);

    const acceptButton = await screen.findByRole("button", { name: "قبول الدعوة والانضمام للشركة" });
    fireEvent.click(acceptButton);
    expect(await screen.findByRole("alert")).toHaveTextContent("تعذر الاتصال مؤقتًا");
    expect(window.location.search).toBe("");

    fireEvent.click(screen.getByRole("button", { name: "قبول الدعوة والانضمام للشركة" }));
    expect(await screen.findByText("تم تفعيل العضوية")).toBeInTheDocument();
    expect(mocks.acceptInvite).toHaveBeenNthCalledWith(1, TOKEN);
    expect(mocks.acceptInvite).toHaveBeenNthCalledWith(2, TOKEN);
  });

  it("blocks staff from accepting a customer company invitation", async () => {
    mocks.auth = { ready: true, user: { isStaff: true } };
    const { CompanyInvitationAcceptancePage } = await import("@/components/CustomerCompanyMembers");
    render(<CompanyInvitationAcceptancePage initialToken={TOKEN} />);

    expect(screen.getByRole("alert")).toHaveTextContent("الدعوة مخصصة لحساب عميل");
    expect(mocks.acceptInvite).not.toHaveBeenCalled();
  });
});
