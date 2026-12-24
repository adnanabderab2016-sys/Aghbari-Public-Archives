// Customer finance center library. Resolves the signed-in account's finance scope
// from the server: the account source (APP_ONLY / ONYX / MUTAKAMEL), external
// identity fields, link status, and the app-side balance ONLY for APP_ONLY accounts.
// External accounting-system balances are never returned here and are never merged
// with the app balance; they flow only through their own scoped statements.
import { supabase } from '@/lib/supabase';

export type AccountSource = 'APP_ONLY' | 'ONYX' | 'MUTAKAMEL';
export type LinkStatus = 'not_linked' | 'pending_verification' | 'linked' | 'suspended';

export type CustomerFinanceProfile = {
  mode: 'customer';
  customer_id: string;
  customer_code: string;
  business_name: string;
  account_source: AccountSource;
  link_status: LinkStatus;
  external_account_ref: string | null;
  external_branch: string | null;
  external_company: string | null;
  external_currency: string | null;
  app_balance: number | null;
  credit_limit: number | null;
  tier: string;
  currency: string;
  last_synced_at: string | null;
};

export type CustomerFinanceGuestProfile = { mode: 'guest' | 'staff' | 'no_customer_record' };

export type CustomerFinanceScope = CustomerFinanceProfile | CustomerFinanceGuestProfile;

function isAccountSource(value: unknown): value is AccountSource {
  return value === 'APP_ONLY' || value === 'ONYX' || value === 'MUTAKAMEL';
}

function isLinkStatus(value: unknown): value is LinkStatus {
  return (
    value === 'not_linked' || value === 'pending_verification' || value === 'linked' || value === 'suspended'
  );
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export const ACCOUNT_SOURCE_LABELS: Record<AccountSource, string> = {
  APP_ONLY: 'سجلات التطبيق فقط',
  ONYX: 'نظام أونيكس المحاسبي',
  MUTAKAMEL: 'نظام مكتمل المحاسبي',
};

export const LINK_STATUS_LABELS: Record<LinkStatus, string> = {
  not_linked: 'غير مرتبط بنظام محاسبي',
  pending_verification: 'ربط بانتظار مطابقة الأرصدة',
  linked: 'مرتبط ومتحقق منه',
  suspended: 'الربط موقوف',
};

export async function fetchCustomerFinanceScope(): Promise<CustomerFinanceScope> {
  const { data, error } = await supabase.rpc('get_customer_finance_profile');
  if (error) throw new Error('تعذر تحميل نطاق حسابك المالي من الخادم: ' + error.message);
  const payload = data as unknown;
  if (!isPlainObject(payload) || typeof payload.mode !== 'string') {
    throw new Error('استجابة غير صالحة من الخادم؛ تم إيقاف عرض البيانات المالية.');
  }
  if (payload.mode !== 'customer') return { mode: payload.mode } as CustomerFinanceGuestProfile;

  if (
    typeof payload.customer_id !== 'string' ||
    typeof payload.customer_code !== 'string' ||
    typeof payload.business_name !== 'string' ||
    !isAccountSource(payload.account_source) ||
    !isLinkStatus(payload.link_status) ||
    typeof payload.tier !== 'string'
  ) {
    throw new Error('بيانات نطاق الحساب المالي غير مكتملة؛ تم إيقاف العرض.');
  }

  const appBalance = payload.app_balance === null ? null : Number(payload.app_balance);
  if (payload.app_balance !== null && (!Number.isFinite(appBalance) || (appBalance ?? 0) < 0)) {
    throw new Error('قيمة رصيد التطبيق غير صالحة؛ لن تُعرض كرقم رسمي.');
  }

  return {
    mode: 'customer',
    customer_id: payload.customer_id,
    customer_code: payload.customer_code,
    business_name: payload.business_name,
    account_source: payload.account_source,
    link_status: payload.link_status,
    external_account_ref: typeof payload.external_account_ref === 'string' ? payload.external_account_ref : null,
    external_branch: typeof payload.external_branch === 'string' ? payload.external_branch : null,
    external_company: typeof payload.external_company === 'string' ? payload.external_company : null,
    external_currency: typeof payload.external_currency === 'string' ? payload.external_currency : null,
    app_balance: appBalance,
    credit_limit: payload.credit_limit === null ? null : Number(payload.credit_limit),
    tier: payload.tier,
    currency: typeof payload.currency === 'string' ? payload.currency : 'YER',
    last_synced_at: typeof payload.last_synced_at === 'string' ? payload.last_synced_at : null,
  };
}
