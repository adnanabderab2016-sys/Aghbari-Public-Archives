import { supabase } from "./supabase";

export type CustomerLoyaltyWalletStatus = "AVAILABLE" | "UNAVAILABLE" | "STALE";
export type CustomerLoyaltySourceMode = "APP_ONLY" | "ONYX" | "MUTAKAMEL";

export interface CustomerLoyaltyCurrencyWallet {
  currency: string;
  pointsBalance: string;
  pointsEarned: string;
  entryCount: number;
}

export interface CustomerLoyaltyHistoryEntry {
  currency: string;
  eventType: "payment_recorded" | "credit_memo_posted" | "credit_memo_reversed";
  pointsDelta: string;
  occurredAt: string;
  description: string;
}

export interface CustomerLoyaltyWallet {
  status: CustomerLoyaltyWalletStatus;
  reason: string | null;
  sourceMode: CustomerLoyaltySourceMode | null;
  sourceAsOf: string | null;
  wallets: CustomerLoyaltyCurrencyWallet[];
  history: CustomerLoyaltyHistoryEntry[];
  redemptionEnabled: false;
  asOf: string;
}

type Row = Record<string, unknown>;
const CURRENCY = /^[A-Z]{3}$/;
const POINTS = /^-?\d+(?:\.\d{1,4})?$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function object(value: unknown, label: string): Row {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("بيانات " + label + " غير صالحة.");
  }
  return value as Row;
}

function requiredText(value: unknown, label: string): string {
  if (typeof value !== "string" || !value.trim()) throw new Error("حقل " + label + " مفقود.");
  return value;
}

function pointText(value: unknown, label: string): string {
  if (typeof value !== "string" || !POINTS.test(value)) {
    throw new Error("قيمة " + label + " غير صالحة.");
  }
  return value;
}

function timestamp(value: unknown, label: string): string {
  const parsed = requiredText(value, label);
  if (!Number.isFinite(Date.parse(parsed))) throw new Error("تاريخ " + label + " غير صالح.");
  return parsed;
}

function parseWallet(value: unknown, index: number): CustomerLoyaltyCurrencyWallet {
  const row = object(value, "محفظة النقاط " + (index + 1));
  if (typeof row.currency !== "string" || !CURRENCY.test(row.currency)) {
    throw new Error("عملة محفظة النقاط غير صالحة.");
  }
  if (!Number.isSafeInteger(row.entry_count) || (row.entry_count as number) < 0) {
    throw new Error("عدد حركات النقاط غير صالح.");
  }
  return {
    currency: row.currency,
    pointsBalance: pointText(row.points_balance, "رصيد النقاط"),
    pointsEarned: pointText(row.points_earned, "إجمالي النقاط المكتسبة"),
    entryCount: row.entry_count as number,
  };
}

function parseHistoryEntry(value: unknown, index: number): CustomerLoyaltyHistoryEntry {
  const row = object(value, "حركة النقاط " + (index + 1));
  if (typeof row.currency !== "string" || !CURRENCY.test(row.currency)) {
    throw new Error("عملة حركة النقاط غير صالحة.");
  }
  if (!["payment_recorded", "credit_memo_posted", "credit_memo_reversed"].includes(String(row.event_type))) {
    throw new Error("نوع حركة النقاط غير معروف.");
  }
  return {
    currency: row.currency,
    eventType: row.event_type as CustomerLoyaltyHistoryEntry["eventType"],
    pointsDelta: pointText(row.points_delta, "تغير النقاط"),
    occurredAt: timestamp(row.occurred_at, "حركة النقاط"),
    description: requiredText(row.description, "وصف حركة النقاط"),
  };
}

export function parseCustomerLoyaltyWallet(value: unknown): CustomerLoyaltyWallet {
  const row = object(value, "محفظة الولاء");
  if (!["AVAILABLE", "UNAVAILABLE", "STALE"].includes(String(row.status))) {
    throw new Error("حالة محفظة الولاء غير معروفة.");
  }
  const status = row.status as CustomerLoyaltyWalletStatus;
  const sourceMode = row.source_mode === null ? null :
    row.source_mode === "APP_ONLY" || row.source_mode === "ONYX" || row.source_mode === "MUTAKAMEL"
      ? row.source_mode as CustomerLoyaltySourceMode
      : (() => { throw new Error("مصدر الحساب المالي غير معروف."); })();
  if (row.source_as_of !== null && typeof row.source_as_of !== "undefined") {
    timestamp(row.source_as_of, "تاريخ مصدر الحساب");
  }
  if (!Array.isArray(row.wallets) || !Array.isArray(row.history)) {
    throw new Error("سجل محافظ أو حركات النقاط غير صالح.");
  }
  if (row.redemption_enabled !== false) {
    throw new Error("استبدال النقاط غير مفعّل في عقد الولاء الحالي.");
  }
  const wallets = row.wallets.map(parseWallet);
  const history = row.history.map(parseHistoryEntry);
  if (status !== "AVAILABLE" && (wallets.length !== 0 || history.length !== 0)) {
    throw new Error("لا يجوز عرض رصيد نقاط عندما يكون مصدر الولاء غير متاح أو قديماً.");
  }
  if (status === "AVAILABLE" && sourceMode !== "APP_ONLY") {
    throw new Error("محفظة النقاط لا تقرأ دفتر APP_ONLY إلا عند اختيار مصدره صراحةً.");
  }
  return {
    status,
    reason: row.reason === null ? null : requiredText(row.reason, "سبب حالة الولاء"),
    sourceMode,
    sourceAsOf: row.source_as_of === null ? null :
      row.source_as_of === undefined ? null : timestamp(row.source_as_of, "مصدر الحساب"),
    wallets,
    history,
    redemptionEnabled: false,
    asOf: timestamp(row.as_of, "وقت لقطة الولاء"),
  };
}

export interface CustomerLoyaltyPolicy {
  currency: string;
  pointsPerCurrencyUnit: string;
  enabled: boolean;
  policyRevision: number;
  effectiveFrom: string;
  updatedAt: string;
}

export async function fetchCustomerLoyaltyPoliciesForAdmin(): Promise<CustomerLoyaltyPolicy[]> {
  const { data, error } = await supabase.rpc("list_customer_loyalty_policies_for_admin");
  if (error) throw error;
  const row = object(data, "سياسات برنامج الولاء");
  if (row.redemption_enabled !== false || !Array.isArray(row.policies)) {
    throw new Error("أعاد الخادم قائمة سياسات ولاء غير صالحة.");
  }
  return row.policies.map((value, index) => {
    const policy = object(value, "سياسة الولاء " + (index + 1));
    const currency = requiredText(policy.currency, "عملة السياسة");
    const rate = pointText(policy.points_per_currency_unit, "معدل النقاط");
    const revision = policy.policy_revision;
    if (!CURRENCY.test(currency) || !Number.isSafeInteger(revision) || (revision as number) < 1 ||
        typeof policy.enabled !== "boolean") {
      throw new Error("حقول سياسة الولاء غير صالحة.");
    }
    return {
      currency,
      pointsPerCurrencyUnit: rate,
      enabled: policy.enabled,
      policyRevision: revision as number,
      effectiveFrom: timestamp(policy.effective_from, "تاريخ تفعيل السياسة"),
      updatedAt: timestamp(policy.updated_at, "آخر تحديث للسياسة"),
    };
  });
}

export async function fetchMyCustomerLoyaltyWallet(): Promise<CustomerLoyaltyWallet> {
  const { data, error } = await supabase.rpc("get_my_customer_loyalty_wallet");
  if (error) throw error;
  return parseCustomerLoyaltyWallet(data);
}

function validatePolicyInput(currency: string, rate: number, idempotencyKey: string): {
  currency: string;
  rate: number;
  idempotencyKey: string;
} {
  const normalizedCurrency = currency.trim().toUpperCase();
  if (!CURRENCY.test(normalizedCurrency) || !Number.isFinite(rate) ||
      rate <= 0 || rate > 1_000_000 || Math.round(rate * 1_000_000) / 1_000_000 !== rate ||
      !UUID.test(idempotencyKey)) {
    throw new Error("العملة ومعدل النقاط ومفتاح منع التكرار غير صالحة.");
  }
  return { currency: normalizedCurrency, rate, idempotencyKey };
}

export async function configureCustomerLoyaltyPolicy(input: {
  currency: string;
  pointsPerCurrencyUnit: number;
  idempotencyKey: string;
}): Promise<{ currency: string; policyRevision: number; enabled: true; redemptionEnabled: false }> {
  const validated = validatePolicyInput(input.currency, input.pointsPerCurrencyUnit, input.idempotencyKey);
  const { data, error } = await supabase.rpc("configure_customer_loyalty_policy", {
    p_currency: validated.currency,
    p_points_per_currency_unit: validated.rate,
    p_idempotency_key: validated.idempotencyKey,
  });
  if (error) throw error;
  const result = object(data, "نتيجة إعداد برنامج الولاء");
  const revision = result.policy_revision;
  if (result.currency !== validated.currency || !Number.isSafeInteger(revision) ||
      (revision as number) < 1 || result.enabled !== true || result.redemption_enabled !== false) {
    throw new Error("لم يؤكد الخادم إعداد سياسة نقاط صالحة.");
  }
  return { currency: validated.currency, policyRevision: revision as number, enabled: true, redemptionEnabled: false };
}

export async function disableCustomerLoyaltyPolicy(input: {
  currency: string;
  idempotencyKey: string;
}): Promise<{ currency: string; policyRevision: number; enabled: false; redemptionEnabled: false }> {
  const currency = input.currency.trim().toUpperCase();
  if (!CURRENCY.test(currency) || !UUID.test(input.idempotencyKey)) {
    throw new Error("العملة أو مفتاح منع التكرار غير صالح.");
  }
  const { data, error } = await supabase.rpc("disable_customer_loyalty_policy", {
    p_currency: currency,
    p_idempotency_key: input.idempotencyKey,
  });
  if (error) throw error;
  const result = object(data, "نتيجة إيقاف برنامج الولاء");
  const revision = result.policy_revision;
  if (result.currency !== currency || !Number.isSafeInteger(revision) ||
      (revision as number) < 1 || result.enabled !== false || result.redemption_enabled !== false) {
    throw new Error("لم يؤكد الخادم إيقاف سياسة النقاط.");
  }
  return { currency, policyRevision: revision as number, enabled: false, redemptionEnabled: false };
}
