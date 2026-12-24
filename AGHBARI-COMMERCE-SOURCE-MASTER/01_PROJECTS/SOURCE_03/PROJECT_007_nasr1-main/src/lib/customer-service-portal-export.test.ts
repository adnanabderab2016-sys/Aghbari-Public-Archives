import { describe, expect, it } from "vitest";
import type { CustomerServicePortalCase } from "./customer-service-portal";
import { buildCustomerServicePortalCasesCsv } from "./customer-service-portal-export";

const serviceCase: CustomerServicePortalCase = {
  id: "11111111-1111-4111-8111-111111111111",
  caseCode: "SRV-2026-0012",
  caseType: "delivery_issue",
  subject: 'تأخر الطلب "001"',
  description: "تعذر وصول الشحنة",
  priority: "high",
  status: "waiting_customer",
  createdAt: "2026-12-01T08:00:00Z",
  updatedAt: "2026-12-02T08:00:00Z",
  responseDueAt: "2026-12-01T12:00:00Z",
  resolutionDueAt: "2026-12-03T08:00:00Z",
  firstResponseAt: "2026-12-01T09:00:00Z",
  resolvedAt: null,
  closedAt: null,
  canReply: true,
  messages: [{
    id: "22222222-2222-4222-8222-222222222222",
    message: "أرسل صورة بوليصة التسليم",
    authorSide: "staff",
    authorName: "موظف داخلي لا يظهر",
    createdAt: "2026-12-01T09:00:00Z",
  }, {
    id: "33333333-3333-4333-8333-333333333333",
    message: "  =HYPERLINK(\"https://example.invalid\")",
    authorSide: "customer",
    authorName: "مسؤول الشركة",
    createdAt: "2026-12-01T10:00:00Z",
  }],
};

describe("buildCustomerServicePortalCasesCsv", () => {
  it("exports all customer-visible case fields and public conversation without internal identifiers", () => {
    const csv = buildCustomerServicePortalCasesCsv([serviceCase]);
    expect(csv.startsWith("\uFEFF\"رقم الحالة\"")).toBe(true);
    expect(csv).toContain('"SRV-2026-0012"');
    expect(csv).toContain('"مشكلة تسليم"');
    expect(csv).toContain('"بانتظار ردك"');
    expect(csv).toContain('""001""');
    expect(csv).toContain('"فريق الأغبري — 2026-12-01T09:00:00Z');
    expect(csv).toContain("'  =HYPERLINK(");
    expect(csv).not.toContain(serviceCase.id);
    expect(csv).not.toContain("organization_id");
    expect(csv).not.toContain("customer_id");
    expect(csv).not.toContain("profile_id");
    expect(csv).not.toContain("ملاحظة داخلية");
    expect(csv).toContain("\r\n");
  });

  it("neutralizes spreadsheet formulas after spaces, BOM and zero-width characters", () => {
    const risky = {
      ...serviceCase,
      subject: "\uFEFF+SUM(1,1)",
      description: "\u200B@external",
    };
    const csv = buildCustomerServicePortalCasesCsv([risky]);
    expect(csv).toContain("'\uFEFF+SUM(1,1)");
    expect(csv).toContain("'\u200B@external");
  });

  it("supports an empty filtered result with headers only", () => {
    const csv = buildCustomerServicePortalCasesCsv([]);
    expect(csv.split("\r\n")).toHaveLength(2);
  });

  it("rejects malformed customer-visible messages and unreasonable output size", () => {
    expect(() => buildCustomerServicePortalCasesCsv([{
      ...serviceCase,
      messages: [{ ...serviceCase.messages[0], message: " " }],
    }])).toThrow(/رسالة عامة غير صالحة/);
    expect(() => buildCustomerServicePortalCasesCsv(Array.from({ length: 5001 }, () => serviceCase))).toThrow(/5000/);
  });
});
