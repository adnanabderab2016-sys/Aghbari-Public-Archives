import type { CompanyInvitation, CompanyMember } from "@/lib/customer-company-members";

type ExportInput = {
  companyName: string;
  members: readonly CompanyMember[];
  invitations: readonly CompanyInvitation[];
};

const ROLE_LABELS: Record<CompanyMember["member_role"], string> = {
  buyer: "مسؤول المشتريات",
  finance: "المحاسب",
  viewer: "مشاهد",
};

const INVITATION_STATUS_LABELS: Record<CompanyInvitation["status"], string> = {
  pending: "بانتظار القبول",
  accepted: "مقبولة",
  revoked: "ملغاة",
  expired: "منتهية",
};

function csvCell(value: string): string {
  const formulaCandidate = value.replace(/^[\s\u200B\uFEFF]+/u, "");
  const safeValue = /^[=+\-@\t\r]/u.test(formulaCandidate) ? "'" + value : value;
  return '"' + safeValue.replace(/"/g, '""') + '"';
}

/**
 * Exports only the customer-authorized rows already returned by the server.
 * Invitation tokens and internal identifiers are intentionally not part of
 * either the input projection or the CSV columns.
 */
export function buildCustomerCompanyMembersCsv(input: ExportInput): string {
  const rows: string[][] = [[
    "نوع السجل",
    "المنشأة",
    "الاسم",
    "البريد",
    "الدور التجاري",
    "الحالة",
    "تاريخ الإنشاء",
    "تاريخ القبول",
    "تاريخ الانتهاء",
  ]];

  for (const member of input.members) {
    rows.push([
      "عضوية",
      input.companyName,
      member.full_name,
      member.email ?? "",
      ROLE_LABELS[member.member_role],
      member.status === "active" ? "نشط" : "ملغى",
      member.created_at,
      member.accepted_at,
      "",
    ]);
  }

  for (const invitation of input.invitations) {
    rows.push([
      "دعوة",
      input.companyName,
      "",
      invitation.invited_email,
      ROLE_LABELS[invitation.member_role],
      INVITATION_STATUS_LABELS[invitation.status],
      invitation.created_at,
      "",
      invitation.expires_at,
    ]);
  }

  return "\uFEFF" + rows.map((row) => row.map(csvCell).join(",")).join("\r\n") + "\r\n";
}
