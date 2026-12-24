import { supabase } from "@/lib/supabase";
import { randomCaseRequestKey, type CustomerServiceCaseStatus } from "@/lib/customer-service-cases";

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const idempotencyPattern = /^[A-Za-z0-9_-]{16,128}$/;
const statuses = ["open", "in_progress", "waiting_customer", "resolved", "closed"] as const;

export interface CustomerServiceStaffReplyResult {
  id: string;
  caseId: string;
  caseCode: string;
  status: CustomerServiceCaseStatus;
  createdAt: string;
  replayed: boolean;
}

export function newCustomerServiceStaffReplyRequestKey(): string {
  return randomCaseRequestKey();
}

export async function addCustomerServiceStaffReply(input: {
  caseId: string;
  message: string;
  idempotencyKey: string;
}): Promise<CustomerServiceStaffReplyResult> {
  const message = input.message.trim();
  if (!uuidPattern.test(input.caseId) || !message || message.length > 2000 ||
      !idempotencyPattern.test(input.idempotencyKey)) {
    throw new Error("معرف الحالة أو الرد أو مفتاح إعادة المحاولة غير صالح.");
  }

  const { data, error } = await supabase.rpc("add_customer_service_case_staff_message", {
    p_case_id: input.caseId,
    p_message: message,
    p_idempotency_key: input.idempotencyKey,
  });
  if (error) throw error;

  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new Error("لم يؤكد الخادم نتيجة إرسال رد خدمة العملاء.");
  }
  const row = data as Record<string, unknown>;
  if (typeof row.id !== "string" || !uuidPattern.test(row.id) ||
      row.case_id !== input.caseId || typeof row.case_code !== "string" || !row.case_code.trim() ||
      typeof row.status !== "string" || !(statuses as readonly string[]).includes(row.status) ||
      typeof row.created_at !== "string" || !Number.isFinite(Date.parse(row.created_at)) ||
      typeof row.replayed !== "boolean") {
    throw new Error("أعاد الخادم نتيجة غير مكتملة لرد خدمة العملاء.");
  }

  return {
    id: row.id,
    caseId: row.case_id,
    caseCode: row.case_code,
    status: row.status as CustomerServiceCaseStatus,
    createdAt: row.created_at,
    replayed: row.replayed,
  };
}
