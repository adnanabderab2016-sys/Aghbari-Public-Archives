import { useCallback, useEffect, useRef, useState } from "react";
import {
  configureCustomerLoyaltyPolicy,
  disableCustomerLoyaltyPolicy,
  fetchCustomerLoyaltyPoliciesForAdmin,
  type CustomerLoyaltyPolicy,
} from "@/lib/customer-loyalty-wallet";

function newRequestKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
  throw new Error("تعذر إنشاء مفتاح آمن للعملية. حدّث المتصفح ثم أعد المحاولة.");
}

export function CustomerLoyaltyPolicyPanel() {
  const [policies, setPolicies] = useState<CustomerLoyaltyPolicy[]>([]);
  const [currency, setCurrency] = useState("YER");
  const [rate, setRate] = useState("1");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const pendingConfigureRequest = useRef<{ signature: string; idempotencyKey: string } | null>(null);
  const pendingDisableRequests = useRef(new Map<string, string>());

  const reload = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setPolicies(await fetchCustomerLoyaltyPoliciesForAdmin());
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "تعذر تحميل سياسات الولاء من الخادم.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void reload(); }, [reload]);

  async function createPolicy(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const amount = Number(rate);
    if (!Number.isFinite(amount) || amount <= 0 || amount > 1_000_000) {
      setError("أدخل معدل نقاط موجباً وصحيحاً لهذه العملة.");
      return;
    }
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const signature = JSON.stringify({ currency, pointsPerCurrencyUnit: amount });
      const pending = pendingConfigureRequest.current;
      const request = pending?.signature === signature
        ? pending
        : { signature, idempotencyKey: newRequestKey() };
      pendingConfigureRequest.current = request;
      const result = await configureCustomerLoyaltyPolicy({
        currency,
        pointsPerCurrencyUnit: amount,
        idempotencyKey: request.idempotencyKey,
      });
      if (pendingConfigureRequest.current?.idempotencyKey === request.idempotencyKey) {
        pendingConfigureRequest.current = null;
      }
      setNotice("تم تفعيل سياسة " + result.currency + " بالمعدل المحدد. لا يطبق البرنامج بأثر رجعي على الفواتير السابقة.");
      await reload();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "تعذر حفظ سياسة الولاء.");
    } finally {
      setSaving(false);
    }
  }

  async function disablePolicy(policy: CustomerLoyaltyPolicy) {
    if (saving || !policy.enabled) return;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const idempotencyKey = pendingDisableRequests.current.get(policy.currency) ?? newRequestKey();
      pendingDisableRequests.current.set(policy.currency, idempotencyKey);
      await disableCustomerLoyaltyPolicy({ currency: policy.currency, idempotencyKey });
      if (pendingDisableRequests.current.get(policy.currency) === idempotencyKey) {
        pendingDisableRequests.current.delete(policy.currency);
      }
      setNotice("تم إيقاف سياسة " + policy.currency + ". حُفظ سجل النقاط التاريخي دون تعديل.");
      await reload();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "تعذر إيقاف سياسة الولاء.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="panel" aria-labelledby="customer-loyalty-policy-title" style={{ marginTop: 16, padding: 18 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <div>
          <h2 id="customer-loyalty-policy-title" style={{ margin: 0 }}>برنامج ولاء العملاء</h2>
          <p style={{ margin: "6px 0 0", color: "var(--muted-foreground, #64748b)" }}>
            سياسات صريحة لكل عملة. لا معدل افتراضي، ولا استبدال نقاط أو تحويل عملات.
          </p>
        </div>
        <button type="button" className="btn outline" onClick={() => void reload()} disabled={loading || saving}>تحديث السياسات</button>
      </div>

      <form onSubmit={(event) => { void createPolicy(event); }}
        style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 12, alignItems: "end", marginTop: 16 }}>
        <label style={{ display: "grid", gap: 6 }}>
          <span>العملة (رمز ISO)</span>
          <input value={currency} onChange={(event) => setCurrency(event.target.value.toUpperCase())}
            maxLength={3} minLength={3} pattern="[A-Z]{3}" required disabled={saving}
            aria-label="عملة برنامج الولاء" />
        </label>
        <label style={{ display: "grid", gap: 6 }}>
          <span>النقاط لكل وحدة نقدية</span>
          <input type="number" inputMode="decimal" min="0.000001" max="1000000" step="0.000001"
            value={rate} onChange={(event) => setRate(event.target.value)} required disabled={saving}
            aria-label="معدل نقاط الولاء" />
        </label>
        <button type="submit" className="btn primary" disabled={saving || loading}>
          {saving ? "جار الحفظ..." : "تفعيل سياسة جديدة"}
        </button>
      </form>

      {loading ? <p role="status">جار تحميل السياسات من الخادم...</p> : null}
      {error ? <p role="alert" style={{ color: "var(--destructive, #b91c1c)" }}>{error}</p> : null}
      {notice ? <p role="status">{notice}</p> : null}

      {!loading && policies.length === 0 ? (
        <p style={{ marginTop: 14 }}>لا توجد سياسة ولاء مفعّلة أو مسجلة لهذه المؤسسة.</p>
      ) : (
        <div style={{ overflowX: "auto", marginTop: 14 }}>
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 520 }}>
            <thead><tr>
              <th style={{ textAlign: "start", padding: 10 }}>العملة</th>
              <th style={{ textAlign: "start", padding: 10 }}>معدل النقاط</th>
              <th style={{ textAlign: "start", padding: 10 }}>الإصدار</th>
              <th style={{ textAlign: "start", padding: 10 }}>الحالة</th>
              <th style={{ textAlign: "start", padding: 10 }}>الإجراء</th>
            </tr></thead>
            <tbody>
              {policies.map((policy) => (
                <tr key={policy.currency} style={{ borderTop: "1px solid var(--border, #e2e8f0)" }}>
                  <td style={{ padding: 10, fontWeight: 600 }}>{policy.currency}</td>
                  <td style={{ padding: 10, fontVariantNumeric: "tabular-nums" }}>{policy.pointsPerCurrencyUnit}</td>
                  <td style={{ padding: 10 }}>{policy.policyRevision}</td>
                  <td style={{ padding: 10 }}>{policy.enabled ? "مفعّلة" : "متوقفة"}</td>
                  <td style={{ padding: 10 }}>
                    <button type="button" className="btn outline" disabled={saving || !policy.enabled}
                      onClick={() => void disablePolicy(policy)}>إيقاف السياسة</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p style={{ marginBottom: 0, marginTop: 12, fontSize: 12, color: "var(--muted-foreground, #64748b)" }}>
        تُحتسب النقاط بعد تسوية الفاتورة بالكامل للعملات ذات السياسة المفعّلة فقط. المرتجعات المعتمدة تعدّل الرصيد بسجل عكسي. لا يتاح استبدال النقاط حالياً.
      </p>
    </section>
  );
}
