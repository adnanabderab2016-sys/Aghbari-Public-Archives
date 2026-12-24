import { describe, expect, it } from "vitest";
import { buildCustomerCompanyMembersCsv } from "./customer-company-members-export";
import type { CompanyInvitation, CompanyMember } from "./customer-company-members";

const member: CompanyMember = {
  profile_id: "11111111-1111-4111-8111-111111111111",
  full_name: 'Ali, "Wholesale"',
  email: "=HYPERLINK(\"https://attacker.invalid\",\"open\")",
  member_role: "buyer",
  status: "active",
  accepted_at: "2026-12-01T10:00:00.000Z",
  created_at: "2026-11-30T10:00:00.000Z",
  updated_at: "2026-12-01T10:00:00.000Z",
};

const invitation: CompanyInvitation = {
  invitation_id: "22222222-2222-4222-8222-222222222222",
  invited_email: "archive-96b2bbb1d5ae@example.invalid",
  member_role: "finance",
  status: "pending",
  expires_at: "2026-12-15T10:00:00.000Z",
  created_at: "2026-12-08T10:00:00.000Z",
};

describe("buildCustomerCompanyMembersCsv", () => {
  it("exports only the supplied membership and invitation rows with UTF-8 BOM and CRLF", () => {
    const csv = buildCustomerCompanyMembersCsv({
      companyName: "مؤسسة الأغبري",
      members: [member],
      invitations: [invitation],
    });

    expect(csv.startsWith("\uFEFF\"نوع السجل\"")).toBe(true);
    expect(csv).toContain('"Ali, ""Wholesale"""');
    expect(csv).toContain('"دعوة","مؤسسة الأغبري"');
    expect(csv).toContain('"مسؤول المشتريات"');
    expect(csv).toContain('"بانتظار القبول"');
    expect(csv).toContain("\r\n");
    expect(csv).not.toContain(member.profile_id);
    expect(csv).not.toContain(invitation.invitation_id);
  });

  it("neutralizes spreadsheet formulas in text cells", () => {
    const csv = buildCustomerCompanyMembersCsv({
      companyName: "=1+1",
      members: [member],
      invitations: [],
    });

    expect(csv).toContain(`"'=1+1"`);
    expect(csv).toContain(`"'=HYPERLINK(""https://attacker.invalid"",""open"")"`);
  });

  it("exports a truthful header-only CSV when no rows are supplied", () => {
    const csv = buildCustomerCompanyMembersCsv({
      companyName: "شركة",
      members: [],
      invitations: [],
    });

    expect(csv.split("\r\n")).toHaveLength(2);
    expect(csv).toContain('"تاريخ الانتهاء"');
  });
});
