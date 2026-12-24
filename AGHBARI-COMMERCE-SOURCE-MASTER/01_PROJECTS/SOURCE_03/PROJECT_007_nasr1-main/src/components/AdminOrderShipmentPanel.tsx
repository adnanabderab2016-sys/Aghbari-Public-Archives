import { useCallback, useEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";

const field: CSSProperties = {
  width: "100%",
  padding: "8px 10px",
  borderRadius: 8,
  border: "1px solid var(--border, #cbd5e1)",
  background: "var(--background, #fff)",
  font: "inherit",
};
import { RefreshCw, Send, Truck } from "lucide-react";
import { supabase } from "@/lib/supabase";

type EventType = "prepared" | "dispatched" | "in_transit" | "out_for_delivery" | "delivery_attempted" | "delivery_failed" | "delivered" | "returned_to_sender";
type ShipmentEvent = { id: string; event_type: EventType; customer_message: string | null; occurred_at: string };
type Shipment = { id: string; carrier_name: string | null; tracking_reference: string | null; estimated_delivery_at: string | null; created_at: string; events: ShipmentEvent[] };
type Projection = { order_id: string; order_number: string; shipments: Shipment[] };
type WritePayload = { p_order_id: string; p_event_type: EventType; p_idempotency_key: string; p_shipment_id: string | null; p_carrier_name: string | null; p_tracking_reference: string | null; p_estimated_delivery_at: string | null; p_customer_message: string | null; p_occurred_at: string };
type Pending = { fingerprint: string; payload: WritePayload };

const labels: Record<EventType,string> = {
  prepared:"تم تجهيز الشحنة", dispatched:"غادرت نقطة الإرسال", in_transit:"الشحنة في الطريق",
  out_for_delivery:"خرجت للتسليم", delivery_attempted:"تمت محاولة التسليم",
  delivery_failed:"تعذر التسليم", delivered:"تم التسليم", returned_to_sender:"إعادة الشحنة إلى المرسل",
};
const transitions: Record<EventType,EventType[]> = {
  prepared:["dispatched"],
  dispatched:["in_transit","out_for_delivery","delivered","delivery_failed"],
  in_transit:["in_transit","out_for_delivery","delivered","delivery_failed","returned_to_sender"],
  out_for_delivery:["delivery_attempted","delivered","delivery_failed"],
  delivery_attempted:["out_for_delivery","delivered","delivery_failed","returned_to_sender"],
  delivery_failed:["out_for_delivery","returned_to_sender"],
  delivered:[], returned_to_sender:[],
};
const isRecord=(v:unknown):v is Record<string,unknown>=>Boolean(v&&typeof v==="object"&&!Array.isArray(v));
const validTime=(v:unknown):v is string=>typeof v==="string"&&Number.isFinite(Date.parse(v));
function parseProjection(value:unknown,orderId:string):Projection {
  if(!isRecord(value)||value.order_id!==orderId||typeof value.order_number!=="string"||!Array.isArray(value.shipments)) throw new Error("invalid shipment projection");
  const shipments=value.shipments.map((v):Shipment=>{
    if(!isRecord(v)||typeof v.id!=="string"||!validTime(v.created_at)||!Array.isArray(v.events)) throw new Error("invalid shipment");
    if(v.carrier_name!==null&&typeof v.carrier_name!=="string") throw new Error("invalid carrier");
    if(v.tracking_reference!==null&&typeof v.tracking_reference!=="string") throw new Error("invalid tracking");
    if(v.estimated_delivery_at!==null&&!validTime(v.estimated_delivery_at)) throw new Error("invalid ETA");
    const events=v.events.map((e):ShipmentEvent=>{
      if(!isRecord(e)||typeof e.id!=="string"||typeof e.event_type!=="string"||!(e.event_type in labels)||!validTime(e.occurred_at)||(e.customer_message!==null&&typeof e.customer_message!=="string")) throw new Error("invalid event");
      return {id:e.id,event_type:e.event_type as EventType,customer_message:e.customer_message as string|null,occurred_at:e.occurred_at};
    });
    return {id:v.id,carrier_name:v.carrier_name as string|null,tracking_reference:v.tracking_reference as string|null,estimated_delivery_at:v.estimated_delivery_at as string|null,created_at:v.created_at,events};
  });
  return {order_id:value.order_id,order_number:value.order_number,shipments};
}
const stamp=(v:string)=>new Intl.DateTimeFormat("ar-YE",{dateStyle:"medium",timeStyle:"short"}).format(new Date(v));

export function AdminOrderShipmentPanel({orderId,disabled=false}:{orderId:string;disabled?:boolean}) {
  const [projection,setProjection]=useState<Projection|null>(null);
  const [loading,setLoading]=useState(true);
  const [saving,setSaving]=useState(false);
  const [error,setError]=useState("");
  const [notice,setNotice]=useState("");
  const [shipmentId,setShipmentId]=useState("");
  const [eventType,setEventType]=useState<EventType>("prepared");
  const [carrier,setCarrier]=useState("");
  const [tracking,setTracking]=useState("");
  const [eta,setEta]=useState("");
  const [message,setMessage]=useState("");
  const pending=useRef<Pending|null>(null);
  const seq=useRef(0);

  const refresh=useCallback(async()=>{
    const current=++seq.current;
    setLoading(true);setError("");
    try {
      const {data,error:rpcError}=await supabase.rpc("get_customer_order_shipments",{p_order_id:orderId});
      if(rpcError) throw rpcError;
      const next=parseProjection(data,orderId);
      if(current===seq.current){setProjection(next);setShipmentId(v=>next.shipments.some(s=>s.id===v)?v:"");}
    } catch {
      if(current===seq.current){setProjection(null);setError("تعذر تحميل سجل الشحنات من الخادم. أعد المحاولة.");}
    } finally {if(current===seq.current)setLoading(false);}
  },[orderId]);

  useEffect(()=>{void refresh();return()=>{seq.current+=1;};},[refresh]);

  const selected=projection?.shipments.find(s=>s.id===shipmentId)??null;
  const last=selected?.events.at(-1);
  const allowed:EventType[]=last?transitions[last.event_type]:["prepared","dispatched"];
  useEffect(()=>{if(allowed.length&&!allowed.includes(eventType))setEventType(allowed[0]!);},[allowed.join("|"),eventType]);

  async function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    if(saving||disabled||allowed.length===0)return;
    const etaDate=eta?new Date(eta):null;
    if(eta&&(!etaDate||!Number.isFinite(etaDate.getTime()))){setError("موعد التسليم المتوقع غير صالح.");return;}
    const draft={orderId,shipmentId,eventType,carrier:carrier.trim(),tracking:tracking.trim(),eta:etaDate?.toISOString()??null,message:message.trim()};
    if(draft.carrier.length>120||draft.tracking.length>160||draft.message.length>500){setError("تجاوز أحد الحقول الحد المسموح.");return;}
    const fingerprint=JSON.stringify(draft);
    const existing=pending.current?.fingerprint===fingerprint?pending.current:null;
    const request:Pending=existing??{
      fingerprint,
      payload:{
        p_order_id:orderId,p_event_type:eventType,p_idempotency_key:crypto.randomUUID(),
        p_shipment_id:shipmentId||null,p_carrier_name:draft.carrier||null,
        p_tracking_reference:draft.tracking||null,p_estimated_delivery_at:draft.eta,
        p_customer_message:draft.message||null,p_occurred_at:new Date().toISOString(),
      },
    };
    pending.current=request;setSaving(true);setError("");setNotice("");
    try {
      const {data,error:rpcError}=await supabase.rpc("record_customer_order_shipment_event",request.payload);
      if(rpcError)throw rpcError;
      if(!isRecord(data)||data.order_id!==orderId||typeof data.shipment_id!=="string"||typeof data.event_id!=="string"||data.event_type!==eventType||typeof data.replayed!=="boolean")throw new Error("server result not confirmed");
      pending.current=null;
      setShipmentId(data.shipment_id);setMessage("");
      setNotice(data.replayed?"تم تأكيد نتيجة الطلب السابق دون تكرار الحدث.":"حُفظ حدث الشحنة وسُجل في سجل التدقيق.");
      await refresh();
    } catch {
      setError("تعذر تأكيد حفظ الحدث. أعد المحاولة بالاختيارات نفسها لإعادة الطلب بأمان؛ تغيير البيانات ينشئ طلبًا جديدًا.");
    } finally {setSaving(false);}
  }

  return <section className="panel" style={{marginTop:16,padding:16}} aria-labelledby="admin-order-shipment-title">
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:12,flexWrap:"wrap"}}>
      <div><h3 id="admin-order-shipment-title" style={{margin:0}}><Truck size={17} style={{verticalAlign:"middle",marginInlineEnd:6}}/>الشحن والتتبع</h3><p style={{margin:"5px 0 0",color:"var(--muted-foreground, #64748b)",fontSize:13}}>سجل الناقل والمرجع وأحداث التسليم الفعلية؛ لا يُنشأ موعد أو رقم تتبع تلقائيًا.</p></div>
      <button type="button" className="btn secondary btn-sm" disabled={loading||saving} onClick={()=>void refresh()}><RefreshCw size={14}/> تحديث</button>
    </div>
    {loading&&<p role="status" style={{marginTop:12}}>جار تحميل سجل الشحنات...</p>}
    {error&&<p role="alert" className="form-error" style={{marginTop:12}}>{error}</p>}
    {notice&&<p role="status" className="privacy-note" style={{marginTop:12}}>{notice}</p>}
    {!loading&&projection?.shipments.length===0&&<p className="privacy-note" style={{marginTop:12}}>لا توجد شحنات مسجلة لهذا الطلب بعد.</p>}
    {projection&&projection.shipments.length>0&&<div style={{display:"grid",gap:12,marginTop:14}}>
      {projection.shipments.map(s=><article key={s.id} style={{border:"1px solid var(--border, #e2e8f0)",borderRadius:10,padding:12}}>
        <div style={{display:"flex",justifyContent:"space-between",gap:8,flexWrap:"wrap"}}><strong>شحنة {s.id.slice(0,8)}</strong><span style={{fontSize:12,color:"var(--muted-foreground, #64748b)"}}>أُنشئت {stamp(s.created_at)}</span></div>
        <div style={{display:"flex",gap:"6px 18px",flexWrap:"wrap",marginTop:8}}><span>الناقل: {s.carrier_name??"غير مسجل"}</span><span>رقم التتبع: {s.tracking_reference??"غير مسجل"}</span><span>التسليم المتوقع: {s.estimated_delivery_at?stamp(s.estimated_delivery_at):"غير محدد"}</span></div>
        {s.events.length>0?<ol style={{display:"grid",gap:8,margin:"12px 0 0",paddingInlineStart:24}}>{s.events.map(e=><li key={e.id}><strong>{labels[e.event_type]}</strong><time dateTime={e.occurred_at} style={{display:"block",fontSize:12,color:"var(--muted-foreground, #64748b)"}}>{stamp(e.occurred_at)}</time>{e.customer_message&&<p style={{margin:"3px 0 0"}}>{e.customer_message}</p>}</li>)}</ol>:<p style={{margin:"10px 0 0"}}>لم تُسجل أحداث لهذه الشحنة.</p>}
      </article>)}
    </div>}
    <form onSubmit={e=>void submit(e)} style={{display:"grid",gap:10,marginTop:16}}>
      <h4 style={{margin:0}}>تسجيل حدث شحنة</h4>
      <label className="form-field"><span>الشحنة</span><select value={shipmentId} disabled={loading||saving||disabled} onChange={e=>setShipmentId(e.target.value)} style={field}><option value="">إنشاء شحنة جديدة لهذا الطلب</option>{(projection?.shipments??[]).map(s=><option key={s.id} value={s.id}>شحنة {s.id.slice(0,8)} · {s.tracking_reference??"بلا رقم تتبع"}</option>)}</select></label>
      <label className="form-field"><span>حدث الشحنة</span><select value={eventType} disabled={saving||disabled||!allowed.length} onChange={e=>setEventType(e.target.value as EventType)} style={field}>{allowed.map(t=><option key={t} value={t}>{labels[t]}</option>)}</select>{!allowed.length&&<small>وصلت الشحنة إلى حالة نهائية؛ لا يمكن إضافة انتقال جديد.</small>}</label>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(190px,1fr))",gap:10}}>
        <label className="form-field"><span>شركة النقل (اختياري)</span><input value={carrier} maxLength={120} disabled={saving||disabled} onChange={e=>setCarrier(e.target.value)} placeholder="اسم الناقل المعتمد"/></label>
        <label className="form-field"><span>رقم التتبع / المرجع (اختياري)</span><input value={tracking} maxLength={160} disabled={saving||disabled} onChange={e=>setTracking(e.target.value)} placeholder="رقم موفر من الناقل" dir="ltr"/></label>
        <label className="form-field"><span>موعد التسليم المتوقع (اختياري)</span><input type="datetime-local" value={eta} disabled={saving||disabled} onChange={e=>setEta(e.target.value)}/></label>
      </div>
      <label className="form-field"><span>رسالة تظهر للعميل (اختياري)</span><textarea rows={2} maxLength={500} value={message} disabled={saving||disabled} onChange={e=>setMessage(e.target.value)} placeholder="أدخل تحديثًا فعليًا قصيرًا للعميل..."/></label>
      <div><button type="submit" className="btn primary" disabled={saving||disabled||loading||!allowed.length}><Send size={14}/>{saving?"جار حفظ حدث الشحنة...":"حفظ حدث الشحنة"}</button></div>
    </form>
  </section>;
}
