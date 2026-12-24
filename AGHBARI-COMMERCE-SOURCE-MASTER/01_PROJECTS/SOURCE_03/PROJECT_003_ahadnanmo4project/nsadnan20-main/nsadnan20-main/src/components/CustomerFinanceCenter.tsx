import { useCallback, useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { FileText, Printer, RefreshCw, Building2, Landmark, ShieldCheck, Clock, Wallet, AlertTriangle } from "lucide-react";
import { Login } from "@/components/Login";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import {
  summarizeAccount,
  type InvoiceAmount,
  type PaymentAmount,
} from "@/lib/commerce-utils";
import {
  fetchCustomerFinanceScope,
  ACCOUNT_SOURCE_LABELS,
  LINK_STATUS_LABELS,
  type CustomerFinanceScope,
  type CustomerFinanceProfile,
} from "@/lib/customer-finance";
import { formatDateShort } from "@/lib/format";

const card = { background: "#fff", border: "1px solid #e0ecee", borderRadius: 16, padding: 18 } as const;
const quiet = { color: "#71868a", fontSize: 13 } as const;

const secondaryLink = {
  display: "inline-flex", alignItems: "center", gap: 8,
  border: "1px solid #d5e4e5", borderRadius: 10, background: "#fff",
  color: "#087f8d", padding: "9px 13px", fontWeight: 750, textDecoration: "none",
} as const;

function formatMoney(value: number, currency: string): string {
  try {
    return `${new Intl.NumberFormat("ar-EG", { maximumFractionDigits: 2 }).format(value)} ${currency}`;
  } catch {
    return `${value.toLocaleString("ar-EG")} ${currency}`;
  }
}

function Shell({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div className="storefront" dir="rtl" style={{ minHeight: "100vh" }}>
      <header className="sf-header">
        <div className="sf-header-inner">
          <Link to="/" className="sf-brand" style={{ textDecoration: "none" }}>
            <div className="sf-brand-icon"><FileText size={22} /></div>
            <div><strong>الأغبري</strong><span>المركز المالي</span></div>
          </Link>
          <Link to="/" className="sf-admin-btn" style={{ textDecoration: "none" }}>
            <RefreshCw size={16} /> العودة للمتجر
          </Link>
        </div>
      </header>
      <main style={{ maxWidth: 1000, margin: "0 auto", padding: "24px 16px 60px" }}>
        <h1 style={{ margin: "0 0 4px", fontSize: 26 }}>{title}</h1>
        <p style={{ ...quiet, marginBottom: 20 }}>{subtitle}</p>
        {children}
      </main>
    </div>
  );
}

function SourceBadge({ profile }: { profile: CustomerFinanceProfile }) {
  const isAppOnly = profile.account_source === "APP_ONLY";
  return (
    <span
      style={{
        display: "inline-flex", alignItems: "center", gap: 6,
        background: isAppOnly ? "#e8f4ec" : "#eaf3f6",
        color: isAppOnly ? "#17684d" : "#087f8d",
        borderRadius: 999, padding: "5px 12px", fontSize: 13, fontWeight: 800,
      }}
    >
      {isAppOnly ? <Wallet size={14} /> : <Landmark size={14} />}
      {ACCOUNT_SOURCE_LABELS[profile.account_source]}
    </span>
  );
}

type StatementSummaryState = {
  loading: boolean;
  valid: boolean;
  currencies: Array<{ currency: string; invoiced: number; paid: number; outstanding: number }>;
  error: string;
};

function useAppStatementSummary(enabled: boolean): StatementSummaryState {
  const [state, setState] = useState<StatementSummaryState>({
    loading: enabled, valid: true, currencies: [], error: "",
  });
  const load = useCallback(async () => {
    setState((prev) => ({ ...prev, loading: true, error: "" }));
    const r = await supabase.rpc("get_customer_account_statement");
    if (r.error) {
      setState((prev) => ({ ...prev, loading: false, error: "تعذر تحميل ملخص فواتير التطبيق؛ الكشوفات التفصيلية متاحة في صفحة كشف الحساب." }));
      return;
    }
    const payload = (r.data ?? {}) as { invoices?: unknown; payments?: unknown };
    const totals = summarizeAccount(
      (Array.isArray(payload.invoices) ? payload.invoices : []) as InvoiceAmount[],
      (Array.isArray(payload.payments) ? payload.payments : []) as PaymentAmount[],
    );
    setState({
      loading: false,
      valid: totals.valid,
      currencies: totals.valid ? totals.currencies : [],
      error: "",
    });
  }, []);
  useEffect(() => {
    if (enabled) void load();
  }, [enabled, load]);
  return state;
}

function AppSummaryCards({ profile }: { profile: CustomerFinanceProfile }) {
  const summary = useAppStatementSummary(true);

  if (summary.loading) {
    return (
      <section style={card}>
        <p role="status" style={quiet}>جارٍ تحميل ملخص فواتير التطبيق...</p>
      </section>
    );
  }
  if (summary.error) {
    return (
      <section style={card} role="alert">
        <p style={{ ...quiet, color: "#9b4e22" }}>{summary.error}</p>
      </section>
    );
  }
  if (!summary.valid) {
    return (
      <section style={card} role="alert">
        <p style={{ ...quiet, color: "#9b4e22", display: "inline-flex", alignItems: "center", gap: 8 }}>
          <AlertTriangle size={15} /> تعذر احتساب الأرصدة بدقة؛ توجد قيمة مالية غير صالحة. لن تُعرض أرقام خاطئة كرسمية.
        </p>
      </section>
    );
  }
  if (!summary.currencies.length) {
    return (
      <section style={card}>
        <h2 style={{ margin: "0 0 8px", fontSize: 19 }}>ملخص سجلات التطبيق</h2>
        <p style={quiet}>لا توجد فواتير أو مدفوعات مسجلة لحسابك في التطبيق بعد. تُصدر الفاتورة عند تأكيد طلبك من فريق الأغبري.</p>
      </section>
    );
  }
  return (
    <section style={card}>
      <h2 style={{ margin: "0 0 4px", fontSize: 19, display: "inline-flex", alignItems: "center", gap: 8 }}>
        <Wallet size={19} /> ملخص سجلات التطبيق
      </h2>
      <p style={{ ...quiet, lineHeight: 1.8, marginBottom: 12 }}>
        الكشف يخص عمليات المتجر المسجلة في التطبيق فقط باسم حسابك: {profile.business_name} ({profile.customer_code}).
        لا يُحتسب أي رصيد افتتاحي أو مديونية خارجية، وطلبات الدفع غير المعتمدة لا تُعد دفعات مؤكدة.
      </p>
      <div style={{ display: "grid", gap: 12 }}>
        {summary.currencies.map((entry) => (
          <div key={entry.currency} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(160px,1fr))", gap: 12 }}>
            {(
              [
              ["إجمالي الفواتير", entry.invoiced, "#087f8d"],
              ["المدفوعات المؤكدة", entry.paid, "#17684d"],
              ["المتبقي المستحق", entry.outstanding, "#9b4e22"],
              ] as const
            ).map(([label, value, color]) => (
              <article key={label} style={{ ...card, boxShadow: "none" }}>
                <span style={quiet}>{label}</span>
                <strong style={{ display: "block", fontSize: 22, marginTop: 8, color }} dir="ltr">
                  {formatMoney(value, entry.currency)}
                </strong>
              </article>
            ))}
          </div>
        ))}
      </div>
      <p style={{ ...quiet, marginTop: 10 }}>الأرقام ملخصة للمراجعة السريعة؛ كشف الحساب التفصيلي القابل للطباعة في صفحة كشف الحساب.</p>
    </section>
  );
}

function LinkedPath({ profile }: { profile: CustomerFinanceProfile }) {
  const isAppOnly = profile.account_source === "APP_ONLY";
  return (
    <section style={{ ...card, borderInlineStartWidth: 6, borderInlineStartColor: isAppOnly ? "#17684d" : "#087f8d" }}>
      <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 10, marginBottom: 12 }}>
        <h2 style={{ margin: 0, fontSize: 19, display: "inline-flex", alignItems: "center", gap: 8 }}>
          {isAppOnly ? <Wallet size={19} /> : <Landmark size={19} />}
          {isAppOnly ? "المسار الرسمي: سجلات التطبيق" : `المسار الرسمي: ${ACCOUNT_SOURCE_LABELS[profile.account_source]}`}
        </h2>
        <SourceBadge profile={profile} />
      </div>

      {isAppOnly ? (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))", gap: 12 }}>
          <article style={{ ...card, boxShadow: "none" }}>
            <span style={quiet}>رصيد حسابك في التطبيق</span>
            <strong style={{ display: "block", fontSize: 24, marginTop: 8, color: profile.app_balance !== null && profile.app_balance > 0 ? "#9b4e22" : "#17684d" }} dir="ltr">
              {profile.app_balance === null ? "غير متاح" : formatMoney(profile.app_balance, profile.currency)}
            </strong>
          </article>
          <article style={{ ...card, boxShadow: "none" }}>
            <span style={quiet}>حد الائتمان</span>
            <strong style={{ display: "block", fontSize: 24, marginTop: 8, color: "#087f8d" }} dir="ltr">
              {profile.credit_limit === null ? "غير محدد" : formatMoney(profile.credit_limit, profile.currency)}
            </strong>
          </article>
        </div>
      ) : (
        <>
          <p style={{ ...quiet, lineHeight: 1.8 }}>
            حسابك مُدار عبر {ACCOUNT_SOURCE_LABELS[profile.account_source]}. الأرصدة والكشوفات الرسمية تأتي من هذا
            النظام حصريًا، ولا يُدمج رصيده مع أي رصيد آخر في التطبيق. أي أرقام ظاهرة في سجلات التطبيق للمرجعية
            الداخلية فقط وليست رصيدًا رسميًا.
          </p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(170px,1fr))", gap: 12, marginTop: 12 }}>
            <article style={{ ...card, boxShadow: "none" }}><span style={quiet}>معرّف الحساب في النظام</span><strong style={{ display: "block", marginTop: 6 }}>{profile.external_account_ref ?? "غير مسجل"}</strong></article>
            <article style={{ ...card, boxShadow: "none" }}><span style={quiet}>الفرع</span><strong style={{ display: "block", marginTop: 6 }}>{profile.external_branch ?? "غير مسجل"}</strong></article>
            <article style={{ ...card, boxShadow: "none" }}><span style={quiet}>الشركة</span><strong style={{ display: "block", marginTop: 6 }}>{profile.external_company ?? "غير مسجل"}</strong></article>
            <article style={{ ...card, boxShadow: "none" }}><span style={quiet}>العملة</span><strong style={{ display: "block", marginTop: 6 }}>{profile.external_currency ?? profile.currency}</strong></article>
          </div>
        </>
      )}

      <div style={{ display: "flex", flexWrap: "wrap", gap: 16, marginTop: 14, borderTop: "1px solid #edf2f3", paddingTop: 12 }}>
        <span style={{ ...quiet, display: "inline-flex", alignItems: "center", gap: 6 }}><ShieldCheck size={14} /> {LINK_STATUS_LABELS[profile.link_status]}</span>
        {profile.last_synced_at && (
          <span style={{ ...quiet, display: "inline-flex", alignItems: "center", gap: 6 }}><Clock size={14} /> آخر مزامنة: {formatDateShort(profile.last_synced_at)}</span>
        )}
      </div>
    </section>
  );
}

function FinanceCenter() {
  const { user, loading: authLoading } = useAuth();
  const [scope, setScope] = useState<CustomerFinanceScope | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setScope(await fetchCustomerFinanceScope());
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "تعذر تحميل المركز المالي.");
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    if (!authLoading) void load();
  }, [authLoading, load]);

  if (authLoading || loading) {
    return <Shell title="المركز المالي" subtitle="جارٍ التحميل..."><p role="status">جارٍ تحميل بيانات حسابك المالية...</p></Shell>;
  }
  if (!user) {
    return (
      <Shell title="المركز المالي" subtitle="سجّل الدخول لعرض حسابك التجاري.">
        <Login />
      </Shell>
    );
  }
  if (error) {
    return (
      <Shell title="المركز المالي" subtitle="تعذر التحميل">
        <div role="alert" style={{ ...card, borderColor: "#c86" }}>{error} <button className="sf-link" onClick={() => void load()}>إعادة المحاولة</button></div>
      </Shell>
    );
  }
  if (!scope || scope.mode !== "customer") {
    return (
      <Shell title="المركز المالي" subtitle="لا يوجد حساب عميل مرتبط بجلستك الحالية.">
        <p style={quiet}>
          {scope?.mode === "staff"
            ? "هذه الصفحة مخصصة لعملاء الجملة. بيانات الإدارة والمحاسبة الداخلية تظهر في لوحة الإدارة فقط."
            : "سيظهر هنا مسارك المالي الرسمي فور اعتماد حساب العميل الخاص بك."}
        </p>
        <p><Link to="/statement" style={{ color: "#087f8d" }}>عرض كشف الحساب السابق</Link></p>
      </Shell>
    );
  }

  const profile = scope;
  const isAppOnly = profile.account_source === "APP_ONLY";

  return (
    <Shell
      title="المركز المالي"
      subtitle={`حساب: ${profile.business_name} (${profile.customer_code}) — مسار مالي رسمي واحد لا يُدمج مع غيره.`}
    >
      <div style={{ display: "grid", gap: 16 }}>
        <LinkedPath profile={profile} />

        {isAppOnly && <AppSummaryCards profile={profile} />}

        <section style={card}>
          <h2 style={{ margin: "0 0 10px", fontSize: 19, display: "inline-flex", alignItems: "center", gap: 8 }}>
            <Building2 size={19} /> مستندات ومسارات الحساب
          </h2>
          <p style={{ ...quiet, lineHeight: 1.8 }}>
            {isAppOnly
              ? "فواتيرك وكشف حسابك الرسمي مبنيان من سجلات التطبيق المسجلة باسم حسابك، ولا يُنشأ أي قيد في نظام محاسبي خارجي غير مربوط."
              : `فواتير وكشوفات ${ACCOUNT_SOURCE_LABELS[profile.account_source]} تُصدر من النظام المحاسبي المرتبط بحسابك، بمعرّف الحساب والفرع والعملة المعروضة أعلاه. طلبات التسوية والاعتراضات تُنفذ باعتماد الموظف المختص.`}
          </p>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 12 }}>
            <Link to="/invoices" style={{ ...secondaryLink }}><FileText size={15} /> فواتيري</Link>
            <Link to="/statement" style={{ ...secondaryLink }}><Printer size={15} /> كشف الحساب</Link>
            <Link to="/orders" style={{ ...secondaryLink }}>طلباتي</Link>
            <Link to="/quotes" style={{ ...secondaryLink }}>عروض الأسعار</Link>
            <Link to="/addresses" style={{ ...secondaryLink }}>عناوين التوصيل</Link>
            <Link to="/assistant" style={{ ...secondaryLink }}>المساعد الذكي</Link>
          </div>
        </section>
      </div>
    </Shell>
  );
}

export function CustomerFinanceCenterPage() {
  return <FinanceCenter />;
}
