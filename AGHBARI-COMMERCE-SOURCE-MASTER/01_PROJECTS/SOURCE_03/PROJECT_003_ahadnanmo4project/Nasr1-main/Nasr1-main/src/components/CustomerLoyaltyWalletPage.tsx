import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Award, Clock3, Download, RefreshCw, ShieldCheck, Wallet } from "lucide-react";
import { buildCustomerLoyaltyHistoryCsv } from "@/lib/customer-loyalty-wallet-export";
import { Login } from "@/components/Login";
import { useAuth } from "@/lib/auth";
import {
  fetchMyCustomerLoyaltyWallet,
  type CustomerLoyaltyHistoryEntry,
  type CustomerLoyaltyWallet,
} from "@/lib/customer-loyalty-wallet";

const SOURCE_LABELS = {
  APP_ONLY: "دفتر متجر الأغبري",
  ONYX: "Onyx Pro",
  MUTAKAMEL: "المتكامل",
} as const;

const EVENT_LABELS: Record<CustomerLoyaltyHistoryEntry["eventType"], string> = {
  payment_recorded: "نقاط مقابل فاتورة مسددة",
  credit_memo_posted: "تسوية نقاط بسبب مرتجع معتمد",
  credit_memo_reversed: "عكس تسوية المرتجع",
};

const REASON_LABELS: Record<string, string> = {
  CUSTOMER_FINANCIAL_SOURCE_INACTIVE: "مصدر الحساب المالي غير نشط حالياً.",
  EXTERNAL_SOURCE_STALE: "آخر مزامنة للمصدر الخارجي قديمة؛ أوقفنا عرض الرصيد حتى تتحدث البيانات.",
  EXTERNAL_LOYALTY_ADAPTER_UNAVAILABLE: "محفظة الولاء غير متاحة لهذا المصدر المالي حالياً.",
  LOYALTY_POLICY_NOT_CONFIGURED: "لم تُفعّل المنشأة برنامج نقاط لهذه المحفظة بعد.",
};

export function formatCustomerLoyaltyPoints(value: string): string {
  if (!/^-?\d+(?:\.\d{1,4})?$/.test(value)) return "—";
  const negative = value.startsWith("-");
  const unsigned = negative ? value.slice(1) : value;
  const [integer, fraction = ""] = unsigned.split(".");
  const grouped = new Intl.NumberFormat("ar-YE").format(BigInt(integer));
  const normalizedFraction = fraction.replace(/0+$/u, "");
  const localizedFraction = normalizedFraction.replace(/[0-9]/g, (digit) =>
    new Intl.NumberFormat("ar-YE", { useGrouping: false }).format(Number(digit)),
  );
  return (negative ? "−" : "") + grouped + (localizedFraction ? "٫" + localizedFraction : "");
}

function formatTimestamp(value: string | null): string {
  if (!value) return "غير متاح";
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "غير متاح";
  return new Intl.DateTimeFormat("ar-YE", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "UTC",
  }).format(date);
}

function CustomerLoyaltyWalletWorkspace() {
  const { user, sessionRevision } = useAuth();
  const [wallet, setWallet] = useState<CustomerLoyaltyWallet | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [exportError, setExportError] = useState("");
  const [exportNotice, setExportNotice] = useState("");

  function exportRecentHistory() {
    if (!wallet || wallet.status !== "AVAILABLE" || wallet.history.length === 0) return;
    setExportError("");
    setExportNotice("");
    try {
      const csv = buildCustomerLoyaltyHistoryCsv(wallet);
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = window.URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "aghbari-loyalty-recent-history-" + new Date().toISOString().slice(0, 10) + ".csv";
      anchor.style.display = "none";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => window.URL.revokeObjectURL(url), 0);
      setExportNotice("تم تصدير أحدث " + wallet.history.length.toLocaleString("ar-YE") + " حركة أعادها الخادم؛ الملف لا يمثل كشفاً كاملاً للدفتر.");
    } catch (cause) {
      setExportError(cause instanceof Error ? cause.message : "تعذر تصدير الحركات؛ لم يُنشأ ملف.");
    }
  }

  useEffect(() => {
    let active = true;
    setLoading(true);
    setWallet(null);
    setError("");
    void fetchMyCustomerLoyaltyWallet()
      .then((result) => {
        if (active) setWallet(result);
      })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof Error ? cause.message : "تعذر تحميل محفظة النقاط.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [user?.profileId, sessionRevision, retry]);

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-7 sm:px-6 lg:px-8" dir="rtl">
      <header className="mb-6 flex flex-wrap items-start justify-between gap-4 rounded-2xl border bg-card p-5 sm:p-7">
        <div className="flex items-start gap-3">
          <span className="rounded-xl bg-primary/10 p-3 text-primary"><Award size={25} /></span>
          <div>
            <h1 className="text-2xl font-bold">محفظة نقاط الولاء</h1>
            <p className="mt-1 max-w-2xl text-sm leading-6 text-muted-foreground">
              رصيد النقاط والحركات الناتجة عن المدفوعات والتسويات المعتمدة، مع فصل كل عملة عن الأخرى.
            </p>
          </div>
        </div>
        <button
          type="button"
          className="btn secondary inline-flex items-center gap-2"
          disabled={loading}
          onClick={() => setRetry((value) => value + 1)}
        >
          <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
          {loading ? "جار التحديث..." : "تحديث الرصيد"}
        </button>
      </header>

      <aside className="mb-5 flex items-start gap-2 rounded-xl border bg-muted/30 p-4 text-sm leading-6" role="note">
        <ShieldCheck size={18} className="mt-1 shrink-0 text-primary" />
        <p className="m-0">
          الرصيد يُقرأ من دفتر الولاء المعتمد لحسابك فقط. لا يُحتسب من مصدر مالي خارجي تلقائياً، ولا يوجد استبدال نقاط أو خصم من الفواتير في هذه المرحلة.
        </p>
      </aside>

      {loading ? (
        <div className="rounded-xl border bg-card p-8 text-center text-sm text-muted-foreground" role="status">
          جار تحميل محفظة النقاط من الخادم...
        </div>
      ) : null}

      {error ? (
        <section className="rounded-xl border border-destructive/40 bg-destructive/5 p-5" role="alert">
          <strong>تعذر تحميل محفظة النقاط</strong>
          <p className="my-2 text-sm">{error}</p>
          <button type="button" className="btn secondary" onClick={() => setRetry((value) => value + 1)}>إعادة المحاولة</button>
        </section>
      ) : null}

      {!loading && !error && wallet && wallet.status !== "AVAILABLE" ? (
        <section className="rounded-xl border bg-card p-6" role="status">
          <div className="flex items-center gap-2 font-bold">
            <Clock3 size={18} />
            {wallet.status === "STALE" ? "محفظة النقاط تحتاج إلى تحديث المصدر" : "محفظة النقاط غير متاحة"}
          </div>
          <p className="mb-0 mt-2 text-sm leading-7 text-muted-foreground">
            {wallet.reason ? REASON_LABELS[wallet.reason] ?? "لا يمكن عرض النقاط من مصدر الحساب الحالي." : "لا يمكن عرض النقاط من مصدر الحساب الحالي."}
          </p>
          {wallet.sourceMode ? <p className="mb-0 mt-2 text-xs text-muted-foreground">المصدر المحدد: {SOURCE_LABELS[wallet.sourceMode]}</p> : null}
          <p className="mb-0 mt-1 text-xs text-muted-foreground">وقت التحقق: {formatTimestamp(wallet.asOf)} UTC</p>
        </section>
      ) : null}

      {!loading && !error && wallet?.status === "AVAILABLE" ? (
        <>
          <section className="grid gap-4 sm:grid-cols-2" aria-label="أرصدة النقاط حسب العملة">
            {wallet.wallets.map((currencyWallet) => (
              <article key={currencyWallet.currency} className="rounded-2xl border bg-card p-5">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="m-0 text-lg font-bold">محفظة {currencyWallet.currency}</h2>
                  <Wallet size={19} className="text-primary" />
                </div>
                <p className="mb-1 mt-5 text-sm text-muted-foreground">الرصيد الحالي</p>
                <p className="m-0 text-3xl font-black tabular-nums" dir="ltr" aria-label={"رصيد النقاط " + currencyWallet.currency}>
                  {formatCustomerLoyaltyPoints(currencyWallet.pointsBalance)}
                </p>
                <div className="mt-5 grid grid-cols-2 gap-3 border-t pt-4 text-sm">
                  <div>
                    <span className="text-muted-foreground">إجمالي المكتسب</span>
                    <strong className="mt-1 block tabular-nums" dir="ltr">{formatCustomerLoyaltyPoints(currencyWallet.pointsEarned)}</strong>
                  </div>
                  <div>
                    <span className="text-muted-foreground">عدد الحركات</span>
                    <strong className="mt-1 block">{currencyWallet.entryCount.toLocaleString("ar-YE")}</strong>
                  </div>
                </div>
              </article>
            ))}
          </section>

          {wallet.wallets.length === 0 ? (
            <p className="rounded-xl border bg-card p-6 text-center text-sm text-muted-foreground" role="status">
              لا توجد محفظة نقاط مفعلة بعملة متاحة في حسابك حالياً.
            </p>
          ) : null}

          <section className="mt-6 rounded-2xl border bg-card p-5" aria-labelledby="customer-loyalty-history-heading">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 id="customer-loyalty-history-heading" className="m-0 text-lg font-bold">سجل حركات النقاط</h2>
                <p className="mb-0 mt-1 text-sm text-muted-foreground">أحدث 50 حركة معتمدة، كما أعادها دفتر الولاء.</p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-xs text-muted-foreground">لقطة: {formatTimestamp(wallet.asOf)} UTC</span>
                <button
                  type="button"
                  className="btn secondary inline-flex items-center gap-2"
                  disabled={wallet.history.length === 0}
                  onClick={exportRecentHistory}
                >
                  <Download size={15} /> تصدير أحدث 50 حركة CSV
                </button>
              </div>
            </div>
            {exportError ? <p role="alert" className="mt-3 text-sm text-destructive">{exportError}</p> : null}
            {exportNotice ? <p role="status" className="mt-3 text-sm text-muted-foreground">{exportNotice}</p> : null}
            {wallet.history.length === 0 ? (
              <p className="mb-0 mt-5 text-center text-sm text-muted-foreground" role="status">
                لا توجد حركات نقاط مسجلة بعد.
              </p>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[620px] text-sm">
                  <thead>
                    <tr className="border-b text-right text-muted-foreground">
                      <th className="p-3" scope="col">التاريخ (UTC)</th>
                      <th className="p-3" scope="col">العملة</th>
                      <th className="p-3" scope="col">الحركة</th>
                      <th className="p-3 text-left" scope="col">تغير النقاط</th>
                    </tr>
                  </thead>
                  <tbody>
                    {wallet.history.map((entry, index) => (
                      <tr key={entry.occurredAt + ":" + entry.currency + ":" + entry.eventType + ":" + index} className="border-b last:border-0">
                        <td className="p-3 whitespace-nowrap"><time dateTime={entry.occurredAt}>{formatTimestamp(entry.occurredAt)}</time></td>
                        <td className="p-3">{entry.currency}</td>
                        <td className="p-3">
                          <strong>{EVENT_LABELS[entry.eventType]}</strong>
                          <span className="block text-xs text-muted-foreground">{entry.description}</span>
                        </td>
                        <td className="p-3 text-left font-bold tabular-nums" dir="ltr">{formatCustomerLoyaltyPoints(entry.pointsDelta)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <p className="mt-4 text-xs leading-6 text-muted-foreground">
            مصدر المحفظة: {wallet.sourceMode ? SOURCE_LABELS[wallet.sourceMode] : "غير محدد"}.
            {wallet.sourceAsOf ? " آخر لقطة للمصدر: " + formatTimestamp(wallet.sourceAsOf) + " UTC." : ""}
            {" "}وقت احتساب المحفظة: {formatTimestamp(wallet.asOf)} UTC.
          </p>
          <p className="mt-3 rounded-xl border border-dashed p-4 text-sm text-muted-foreground" role="note">
            استبدال النقاط غير متاح حالياً. النقاط لا تخصم قيمة نقدية ولا تعد رصيداً مالياً أو دفعة.
          </p>
        </>
      ) : null}

      <footer className="mt-7 flex flex-wrap gap-3 border-t pt-5 text-sm">
        <Link to="/finance" className="font-bold text-primary underline-offset-4 hover:underline">العودة إلى المركز المالي</Link>
        <Link to="/orders" className="font-bold text-primary underline-offset-4 hover:underline">طلباتي</Link>
      </footer>
    </main>
  );
}

export function CustomerLoyaltyWalletPage() {
  const { user, ready, sessionRevision = 0 } = useAuth();
  if (!ready) return <main className="storefront" dir="rtl" role="status">جار التحقق من الحساب...</main>;
  if (!user) return <Login />;
  if (user.isStaff || !user.roles.includes("customer") || !user.profileId) {
    return (
      <main className="storefront mx-auto max-w-3xl p-6" dir="rtl">
        <section className="rounded-xl border bg-card p-6" role="alert">
          لا تملك صلاحية عرض محفظة نقاط العميل.
        </section>
      </main>
    );
  }
  return <CustomerLoyaltyWalletWorkspace key={user.id + ":" + user.profileId + ":" + sessionRevision} />;
}
