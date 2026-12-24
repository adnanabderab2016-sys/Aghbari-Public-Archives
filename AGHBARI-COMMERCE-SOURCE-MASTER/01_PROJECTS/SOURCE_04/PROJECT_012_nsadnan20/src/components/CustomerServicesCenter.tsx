import { useCallback, useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  Headset, LifeBuoy, MessageSquarePlus, TicketCheck, Clock, AlertTriangle, BadgeCheck,
  Gift, HelpCircle, ChevronDown, Phone, FileText, Package, MapPin, Building2,
} from "lucide-react";
import { Login } from "@/components/Login";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { formatDateShort } from "@/lib/format";

type Ticket = {
  id: string;
  ticket_number: string;
  subject: string;
  category: string;
  body: string;
  status: string;
  resolution_note: string | null;
  created_at: string;
};

const card = { background: "#fff", border: "1px solid #e0ecee", borderRadius: 16, padding: 18 } as const;
const quiet = { color: "#71868a", fontSize: 13 } as const;
const secondaryLink = {
  display: "inline-flex", alignItems: "center", gap: 8,
  border: "1px solid #d5e4e5", borderRadius: 10, background: "#fff",
  color: "#087f8d", padding: "9px 13px", fontWeight: 750, textDecoration: "none",
} as const;

const TICKET_STATUS: Record<string, string> = {
  open: "مفتوح", in_review: "قيد المراجعة", resolved: "تم الحل", rejected: "مرفوض",
};
const TICKET_CATEGORY: Record<string, string> = {
  complaint: "شكوى", order_issue: "مشكلة طلب", shortage_damage: "نقص أو تلف",
  return_request: "طلب مرتجع", payment_review: "مراجعة مالية", other: "أخرى",
};

function Shell({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div className="storefront" dir="rtl" style={{ minHeight: "100vh" }}>
      <header className="sf-header">
        <div className="sf-header-inner">
          <Link to="/" className="sf-brand" style={{ textDecoration: "none" }}>
            <div className="sf-brand-icon"><Headset size={22} /></div>
            <div><strong>الأغبري</strong><span>خدمة العملاء</span></div>
          </Link>
          <Link to="/" className="sf-admin-btn" style={{ textDecoration: "none" }}>
            <Building2 size={16} /> العودة للمتجر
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

const FAQ_ITEMS: Array<{ q: string; a: string }> = [
  { q: "كيف أصدر طلب شراء جديد؟", a: "من المتجر أضف الأصناف إلى السلة ثم أكّد الطلب. يمكنك أيضًا استخدام إعادة آخر طلب أو قوائم الشراء المحفوظة لتسريع الطلب." },
  { q: "كيف أتابع حالة طلبي؟", a: "من صفحة طلباتي ترى كل طلب بحالته الزمنية: الاستلام ثم المراجعة ثم الاعتماد والتجهيز والشحن حتى التسليم." },
  { q: "كيف أحصل على كشف حساب؟", a: "من صفحة كشف الحساب يمكنك عرض الحركات وتنزيل نسخة PDF عربية وطباعتها أو مشاركتها." },
  { q: "كيف أبلّغ عن نقص أو تلف في توريدة؟", a: "افتح بلاغًا جديدًا من هذه الصفحة واختر نوع البلاغ (نقص أو تلف أو مرتجع) مع ذكر رقم الطلب إن وُجد، وسيتابع المختص بلاغك." },
  { q: "كيف أطلب مراجعة فاتورة أو رصيد؟", a: "افتح بلاغًا من نوع مراجعة مالية موضحًا رقم الفاتورة والمبلغ المتفق عليه، ويتم الرد بعد مطابقة السجلات من فريق المحاسبة." },
  { q: "هل يُحتسب إثبات التحويل كدفعة مؤكدة؟", a: "لا. إثبات التحويل يبقى قيد المراجعة ولا يُعد دفعة أو سند قبض معتمدًا إلا بعد اعتماده من فريق المحاسبة." },
  { q: "كيف أعدّل عناوين التوصيل؟", a: "من صفحة عناوين التوصيل يمكنك إضافة أو تعديل أو حذف عناوينك وتحديد العنوان الافتراضي." },
];

function Faq() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <section style={card}>
      <h2 style={{ margin: "0 0 12px", fontSize: 19, display: "inline-flex", alignItems: "center", gap: 8 }}>
        <HelpCircle size={19} /> الأسئلة الشائعة
      </h2>
      <div style={{ display: "grid", gap: 8 }}>
        {FAQ_ITEMS.map((item, i) => (
          <div key={i} style={{ borderBottom: "1px solid #edf2f3", paddingBottom: 8 }}>
            <button
              onClick={() => setOpen(open === i ? null : i)}
              style={{
                width: "100%", textAlign: "start", background: "none", border: "none",
                padding: "8px 0", display: "flex", justifyContent: "space-between", alignItems: "center",
                gap: 8, cursor: "pointer", fontWeight: 700, color: "#204247", fontSize: 15,
              }}
              aria-expanded={open === i}
            >
              <span>{item.q}</span>
              <ChevronDown size={16} style={{ flexShrink: 0, transform: open === i ? "rotate(180deg)" : undefined, transition: "transform .2s" }} />
            </button>
            {open === i && <p style={{ ...quiet, lineHeight: 1.9, margin: "4px 0 0", color: "#204247" }}>{item.a}</p>}
          </div>
        ))}
      </div>
    </section>
  );
}

function NewTicketForm({ onCreated }: { onCreated: () => void }) {
  const [open, setOpen] = useState(false);
  const [subject, setSubject] = useState("");
  const [category, setCategory] = useState("order_issue");
  const [body, setBody] = useState("");
  const [orderNumber, setOrderNumber] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");

  async function submit() {
    setBusy(true); setError(""); setDone("");
    try {
      const { error: rpcError } = await supabase.rpc("create_customer_support_ticket", {
        p_subject: subject,
        p_category: category,
        p_body: body,
        p_order_number: orderNumber.trim() ? orderNumber.trim() : null,
      });
      if (rpcError) throw rpcError;
      setDone("تم فتح بلاغك بنجاح وسيتابع المختص حالته. تابع حالته من القائمة أدناه.");
      setSubject(""); setBody(""); setOrderNumber(""); setCategory("order_issue");
      setOpen(false);
      onCreated();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "تعذر فتح البلاغ. أعد المحاولة.");
    } finally {
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
        <button className="sf-btn-primary" onClick={() => setOpen(true)}><MessageSquarePlus size={15} /> فتح بلاغ جديد</button>
        <a className="sf-btn-secondary" href="https://wa.me/" target="_blank" rel="noopener noreferrer">
          <Phone size={15} /> واتساب للأعمال
        </a>
      </div>
    );
  }
  return (
    <form
      onSubmit={(e) => { e.preventDefault(); void submit(); }}
      style={{ ...card, boxShadow: "none", display: "grid", gap: 10 }}
    >
      <label style={{ display: "grid", gap: 4 }}>
        <span style={quiet}>الموضوع *</span>
        <input className="sf-input" value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={160} required placeholder="مثال: نقص في التوريدة رقم 1024" />
      </label>
      <label style={{ display: "grid", gap: 4 }}>
        <span style={quiet}>نوع البلاغ *</span>
        <select className="sf-input" value={category} onChange={(e) => setCategory(e.target.value)}>
          {Object.entries(TICKET_CATEGORY).map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
      </label>
      <label style={{ display: "grid", gap: 4 }}>
        <span style={quiet}>رقم الطلب (اختياري)</span>
        <input className="sf-input" value={orderNumber} onChange={(e) => setOrderNumber(e.target.value)} placeholder="مثال: ORD-1024" />
      </label>
      <label style={{ display: "grid", gap: 4 }}>
        <span style={quiet}>تفاصيل البلاغ *</span>
        <textarea className="sf-input" value={body} onChange={(e) => setBody(e.target.value)} rows={4} maxLength={3000} required placeholder="اشرح الملاحظة بالتفصيل ليتمكن الفريق من المتابعة." />
      </label>
      {error && <p role="alert" style={{ color: "#9b4e22", margin: 0 }}>{error}</p>}
      {done && <p role="status" style={{ color: "#17684d", margin: 0 }}>{done}</p>}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <button className="sf-btn-primary" type="submit" disabled={busy}>
          {busy ? "جارٍ الإرسال..." : "إرسال البلاغ"}
        </button>
        <button className="sf-btn-secondary" type="button" onClick={() => setOpen(false)}>إلغاء</button>
      </div>
    </form>
  );
}

function TicketsSection() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true); setError("");
    const r = await supabase
      .from("customer_support_tickets")
      .select("id,ticket_number,subject,category,body,status,resolution_note,created_at")
      .order("created_at", { ascending: false })
      .limit(50);
    if (r.error) setError("تعذر تحميل البلاغات. أعد المحاولة.");
    else setTickets((r.data ?? []) as Ticket[]);
    setLoading(false);
  }, []);
  useEffect(() => { void load(); }, [load]);

  if (loading) return <p role="status" style={quiet}>جارٍ تحميل بلاغاتك...</p>;
  if (error) return <div role="alert" style={{ ...card, borderColor: "#c86" }}>{error} <button className="sf-link" onClick={() => void load()}>إعادة المحاولة</button></div>;
  if (!tickets.length) return <p style={quiet}>لا توجد بلاغات سابقة. افتح بلاغًا جديدًا عند الحاجة.</p>;
  return (
    <div style={{ display: "grid", gap: 10 }}>
      {tickets.map((t) => (
        <article key={t.id} style={card}>
          <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 8, marginBottom: 6 }}>
            <strong>بلاغ #{t.ticket_number} — {t.subject}</strong>
            <span style={{
              display: "inline-flex", alignItems: "center", gap: 6, borderRadius: 999, padding: "3px 10px",
              fontSize: 13, fontWeight: 800,
              background: t.status === "resolved" ? "#e8f4ec" : t.status === "rejected" ? "#f7e8e4" : "#eaf3f6",
              color: t.status === "resolved" ? "#17684d" : t.status === "rejected" ? "#9b4e22" : "#087f8d",
            }}>
              {t.status === "resolved" ? <BadgeCheck size={14} /> : <Clock size={14} />}
              {TICKET_STATUS[t.status] ?? t.status}
            </span>
          </div>
          <p style={{ ...quiet, lineHeight: 1.9, color: "#204247", margin: 0 }}>{t.body}</p>
          {t.resolution_note && (
            <p style={{ ...quiet, marginTop: 8, color: "#17684d" }}>
              <AlertTriangle size={13} /> رد الفريق: {t.resolution_note}
            </p>
          )}
        </article>
      ))}
    </div>
  );
}

function ServicesCenter() {
  const { user, loading: authLoading } = useAuth();

  if (authLoading) {
    return <Shell title="خدمة العملاء" subtitle="جارٍ التحميل..."><p role="status">جارٍ التحميل...</p></Shell>;
  }
  if (!user) {
    return (
      <Shell title="خدمة العملاء" subtitle="سجّل الدخول لمتابعة بلاغاتك، أو تواصل معنا مباشرة.">
        <Login />
      </Shell>
    );
  }
  return (
    <Shell title="مركز خدمة العملاء" subtitle="بلاغاتك، تواصلك معنا، وإجابات الأسئلة الشائعة في مكان واحد.">
      <div style={{ display: "grid", gap: 16 }}>
        <section style={card}>
          <h2 style={{ margin: "0 0 10px", fontSize: 19, display: "inline-flex", alignItems: "center", gap: 8 }}>
            <TicketCheck size={19} /> بلاغاتي ومتابعتها
          </h2>
          <p style={{ ...quiet, lineHeight: 1.8, marginBottom: 12 }}>
            شكاوى، مشاكل الطلبات، النقص أو التلف، المرتجعات، وطلبات المراجعة المالية — تُفتح البلاغات من هنا ويُعتمد
            الرد والتنفيذ النهائي من فريق الأغبري المختص.
          </p>
          <NewTicketForm onCreated={() => void 0} />
        </section>

        <section style={card}>
          <h2 style={{ margin: "0 0 10px", fontSize: 19, display: "inline-flex", alignItems: "center", gap: 8 }}>
            <LifeBuoy size={19} /> اختصارات سريعة
          </h2>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <Link to="/finance" style={secondaryLink}><FileText size={15} /> المركز المالي</Link>
            <Link to="/orders" style={secondaryLink}><Package size={15} /> طلباتي</Link>
            <Link to="/addresses" style={secondaryLink}><MapPin size={15} /> عناوين التوصيل</Link>
            <Link to="/assistant" style={secondaryLink}><Headset size={15} /> المساعد الذكي</Link>
          </div>
        </section>

        <TicketsSection />

        <Faq />

        <section style={card}>
          <h2 style={{ margin: "0 0 8px", fontSize: 19, display: "inline-flex", alignItems: "center", gap: 8 }}>
            <Gift size={19} /> مزايا حسابك التجاري
          </h2>
          <ul style={{ ...quiet, lineHeight: 2, margin: 0, paddingRight: 18, color: "#204247" }}>
            <li>أسعار مسعّرة وفق فئتك التجارية المعتمدة مع أسعار الكميات.</li>
            <li>إعادة الطلب السريع وقوائم الشراء المحفوظة والمفضلة.</li>
            <li>كشوفات حساب PDF قابلة للطباعة والمشاركة.</li>
            <li>عروض ترويجية وشريط إعلانات مخصص لعملاء الجملة.</li>
          </ul>
        </section>
      </div>
    </Shell>
  );
}

export function CustomerServicesCenterPage() {
  return <ServicesCenter />;
}
