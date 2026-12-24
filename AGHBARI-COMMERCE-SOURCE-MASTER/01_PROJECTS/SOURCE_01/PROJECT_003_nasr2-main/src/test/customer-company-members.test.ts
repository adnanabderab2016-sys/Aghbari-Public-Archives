import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock("@/lib/supabase", () => ({ supabase: { rpc: mocks.rpc } }));

import {
  acceptCompanyInvitation,
  createCompanyInvitation,
  fetchCompanyMembershipWorkspace,
  revokeCompanyInvitation,
  revokeCompanyMember,
} from "@/lib/customer-company-members";

const PROFILE = "f4444444-4444-4444-8444-444444444444";
const INVITE = "d1111111-1111-4111-8111-111111111111";
const INVITATION_TOKEN_A = "a".repeat(64);
const INVITATION_TOKEN_B = "b".repeat(64);
const DEFAULT_INVITATION_RESPONSE = {
  data: {
    invitation_id: INVITE,
    invited_email: "archive-f979a1713bf6@example.invalid",
    member_role: "buyer",
    invitation_token: INVITATION_TOKEN_A,
    expires_at: "2099-10-22T00:00:00Z",
  },
  error: null,
};
const ACCEPTED_INVITATION_RESPONSE = {
  data: { company_name: "الأغبري", member_role: "finance", status: "active" },
  error: null,
};
const ACCEPTED_INVITATION_RESULT = {
  company_name: "الأغبري",
  member_role: "finance",
  status: "active",
};
const INVALID_ACCEPTANCE_RESPONSE = { data: null, error: null };
const EXPIRED_INVITATION_RESPONSE = {
  data: { status: "expired", error: "انتهت صلاحية الدعوة؛ اطلب رابطًا جديدًا" },
  error: null,
};
const MEMBERSHIP_WORKSPACE_RESPONSE = {
  data: { company_name: "شركة", members: [], invitations: [] },
  error: null,
};
const REVOCATION_REJECTED_RESPONSE = { data: false, error: null };
const REVOCATION_ACCEPTED_RESPONSE = { data: true, error: null };

describe("company membership invitation contract", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.rpc.mockResolvedValue(DEFAULT_INVITATION_RESPONSE);
  });

  it("creates an invitation without client-supplied tenant/customer identifiers", async () => {
    await expect(createCompanyInvitation(" archive-f979a1713bf6@example.invalid ", "buyer"))
      .resolves.toMatchObject({ invited_email: "archive-f979a1713bf6@example.invalid", member_role: "buyer" });
    expect(mocks.rpc).toHaveBeenCalledWith("create_customer_company_invitation", {
      p_email: "archive-f979a1713bf6@example.invalid",
      p_member_role: "buyer",
    });
    expect(JSON.stringify(mocks.rpc.mock.calls[0])).not.toMatch(/organization_id|customer_id/);
  });

  it("rejects malformed, non-date, and already-expired server invitation acknowledgements", async () => {
    for (const expires_at of ["not-a-date", "2000-01-01T00:00:00Z"]) {
      mocks.rpc.mockResolvedValueOnce({
        data: {
          invitation_id: INVITE,
          invited_email: "archive-f979a1713bf6@example.invalid",
          member_role: "buyer",
          invitation_token: INVITATION_TOKEN_A,
          expires_at,
        },
        error: null,
      });
      await expect(createCompanyInvitation("archive-f979a1713bf6@example.invalid", "buyer"))
        .rejects.toThrow("موعد انتهاء مستقبلي");
    }
  });

  it("rejects malformed email and roles before RPC", async () => {
    await expect(createCompanyInvitation("bad-email", "buyer"))
      .rejects.toThrow("بريدًا إلكترونيًا صحيحًا");
    await expect(createCompanyInvitation("archive-f979a1713bf6@example.invalid", "owner" as never))
      .rejects.toThrow("دور عضو الشركة غير صالح");
    expect(mocks.rpc).not.toHaveBeenCalled();
  });

  it("requires explicit server confirmation for invitation acceptance", async () => {
    mocks.rpc.mockResolvedValueOnce(ACCEPTED_INVITATION_RESPONSE);
    await expect(acceptCompanyInvitation(INVITATION_TOKEN_A))
      .resolves.toEqual(ACCEPTED_INVITATION_RESULT);

    mocks.rpc.mockResolvedValueOnce(INVALID_ACCEPTANCE_RESPONSE);
    await expect(acceptCompanyInvitation(INVITATION_TOKEN_B))
      .rejects.toThrow("استجابة الخادم غير صالحة");
  });

  it("surfaces a server-confirmed expired invitation as an actionable error", async () => {
    mocks.rpc.mockResolvedValueOnce(EXPIRED_INVITATION_RESPONSE);
    await expect(acceptCompanyInvitation(INVITATION_TOKEN_A))
      .rejects.toThrow("انتهت صلاحية الدعوة؛ اطلب رابطًا جديدًا");
    expect(mocks.rpc).toHaveBeenCalledWith("accept_customer_company_invitation", {
      p_token: INVITATION_TOKEN_A,
    });
  });

  it("validates token, workspace projection, and explicit revocation result", async () => {
    await expect(acceptCompanyInvitation("not-a-token"))
      .rejects.toThrow("رابط الدعوة غير صالح");

    mocks.rpc.mockResolvedValueOnce(MEMBERSHIP_WORKSPACE_RESPONSE);
    await expect(fetchCompanyMembershipWorkspace())
      .resolves.toMatchObject({ company_name: "شركة", members: [], invitations: [] });

    mocks.rpc.mockResolvedValueOnce(REVOCATION_REJECTED_RESPONSE);
    await expect(revokeCompanyMember(PROFILE)).rejects.toThrow("لم يؤكد الخادم");

    mocks.rpc.mockResolvedValueOnce(REVOCATION_ACCEPTED_RESPONSE);
    await expect(revokeCompanyInvitation(INVITE)).resolves.toBeUndefined();
  });
});
