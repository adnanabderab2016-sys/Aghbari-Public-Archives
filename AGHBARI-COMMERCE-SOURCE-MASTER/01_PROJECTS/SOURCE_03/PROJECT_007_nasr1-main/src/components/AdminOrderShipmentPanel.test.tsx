// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";

const mocks = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock("@/lib/supabase", () => ({ supabase: { rpc: mocks.rpc } }));

import { AdminOrderShipmentPanel } from "@/components/AdminOrderShipmentPanel";

const ORDER_ID = "60000000-0000-4000-8000-000000000001";
const EMPTY = { order_id: ORDER_ID, order_number: "ORD-A-001", shipments: [] };
const SHIPMENT_ID = "71000000-0000-4000-8000-000000000001";
const EVENT_ID = "72000000-0000-4000-8000-000000000001";

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
beforeEach(() => {
  mocks.rpc.mockReset();
  vi.stubGlobal("crypto", { randomUUID: () => "staff-shipment-ui-idempotency-key-0001" });
});

describe("AdminOrderShipmentPanel", () => {
  it("records a prepared shipment and renders the server-refetched tracking timeline", async () => {
    let reads = 0;
    mocks.rpc.mockImplementation(async (name: string, args: Record<string, unknown>) => {
      if (name === "get_customer_order_shipments") {
        reads += 1;
        return {
          data: reads === 1 ? EMPTY : {
            order_id: ORDER_ID,
            order_number: "ORD-A-001",
            shipments: [{
              id: SHIPMENT_ID,
              carrier_name: "شركة النقل",
              tracking_reference: "TRK-001",
              estimated_delivery_at: null,
              created_at: "2026-12-11T00:00:00.000Z",
              events: [{
                id: EVENT_ID,
                event_type: "prepared",
                customer_message: "تم تجهيز الشحنة",
                occurred_at: "2026-12-11T00:00:00.000Z",
              }],
            }],
          },
          error: null,
        };
      }
      if (name === "record_customer_order_shipment_event") {
        return {
          data: {
            order_id: ORDER_ID,
            shipment_id: SHIPMENT_ID,
            event_id: EVENT_ID,
            event_type: args.p_event_type,
            replayed: false,
          },
          error: null,
        };
      }
      return { data: null, error: new Error(`Unexpected shipment RPC: ${String(name)}`) };
    });

    render(<AdminOrderShipmentPanel orderId={ORDER_ID} />);
    await screen.findByText("لا توجد شحنات مسجلة لهذا الطلب بعد.");
    fireEvent.change(screen.getByLabelText("شركة النقل (اختياري)"), { target: { value: "شركة النقل" } });
    fireEvent.change(screen.getByLabelText("رقم التتبع / المرجع (اختياري)"), { target: { value: "TRK-001" } });
    fireEvent.change(screen.getByLabelText("رسالة تظهر للعميل (اختياري)"), { target: { value: "تم تجهيز الشحنة" } });
    fireEvent.click(screen.getByRole("button", { name: /حفظ حدث الشحنة/ }));

    await screen.findByText("حُفظ حدث الشحنة وسُجل في سجل التدقيق.");
    expect(mocks.rpc).toHaveBeenCalledWith("record_customer_order_shipment_event", expect.objectContaining({
      p_order_id: ORDER_ID,
      p_event_type: "prepared",
      p_shipment_id: null,
      p_carrier_name: "شركة النقل",
      p_tracking_reference: "TRK-001",
      p_customer_message: "تم تجهيز الشحنة",
      p_idempotency_key: "staff-shipment-ui-idempotency-key-0001",
    }));
    expect((await screen.findAllByText(/TRK-001/)).length).toBeGreaterThan(0);
    expect(screen.getByText("تم تجهيز الشحنة", { selector: "strong" })).toBeInTheDocument();
    expect(screen.getByText("تم تجهيز الشحنة", { selector: "p" })).toBeInTheDocument();
    expect(reads).toBe(2);
  });

  it("reuses the exact request key and event timestamp after an uncertain response", async () => {
    let writes = 0;
    mocks.rpc.mockImplementation(async (name: string, args: Record<string, unknown>) => {
      if (name === "get_customer_order_shipments") return { data: EMPTY, error: null };
      if (name === "record_customer_order_shipment_event") {
        writes += 1;
        if (writes === 1) return { data: null, error: new Error("transport lost") };
        return {
          data: {
            order_id: ORDER_ID,
            shipment_id: SHIPMENT_ID,
            event_id: EVENT_ID,
            event_type: args.p_event_type,
            replayed: true,
          },
          error: null,
        };
      }
      return { data: null, error: new Error(`Unexpected shipment RPC: ${String(name)}`) };
    });

    render(<AdminOrderShipmentPanel orderId={ORDER_ID} />);
    await screen.findByText("لا توجد شحنات مسجلة لهذا الطلب بعد.");
    const submit = screen.getByRole("button", { name: /حفظ حدث الشحنة/ });
    fireEvent.change(screen.getByLabelText("رسالة تظهر للعميل (اختياري)"), { target: { value: "تم تجهيز الشحنة" } });
    fireEvent.click(submit);
    await screen.findByRole("alert");
    fireEvent.click(submit);

    await screen.findByText("تم تأكيد نتيجة الطلب السابق دون تكرار الحدث.");
    const writeCalls = mocks.rpc.mock.calls.filter((call) => call[0] === "record_customer_order_shipment_event");
    expect(writeCalls).toHaveLength(2);
    expect(writeCalls[0]?.[1]).toEqual(writeCalls[1]?.[1]);
    expect(writeCalls[0]?.[1]).toEqual(expect.objectContaining({
      p_idempotency_key: "staff-shipment-ui-idempotency-key-0001",
      p_occurred_at: expect.any(String),
    }));
  });

  it("keeps carrier, tracking and ETA absent when no source shipment exists", async () => {
    mocks.rpc.mockResolvedValue({ data: EMPTY, error: null });
    render(<AdminOrderShipmentPanel orderId={ORDER_ID} />);
    await screen.findByText("لا توجد شحنات مسجلة لهذا الطلب بعد.");
    expect(screen.queryByText(/TRK-/)).not.toBeInTheDocument();
    expect(screen.queryByText("تم التسليم")).not.toBeInTheDocument();
  });

  it("keeps shipment history readable but blocks every mutation before order approval", async () => {
    mocks.rpc.mockResolvedValue({ data: EMPTY, error: null });

    render(<AdminOrderShipmentPanel orderId={ORDER_ID} disabled />);

    await screen.findByText("لا توجد شحنات مسجلة لهذا الطلب بعد.");

    expect(screen.getByLabelText("الشحنة")).toBeDisabled();
    expect(screen.getByLabelText("حدث الشحنة")).toBeDisabled();
    expect(screen.getByLabelText("شركة النقل (اختياري)")).toBeDisabled();
    expect(screen.getByLabelText("رقم التتبع / المرجع (اختياري)")).toBeDisabled();
    expect(screen.getByLabelText("موعد التسليم المتوقع (اختياري)")).toBeDisabled();
    expect(screen.getByLabelText("رسالة تظهر للعميل (اختياري)")).toBeDisabled();
    expect(screen.getByRole("button", { name: /حفظ حدث الشحنة/ })).toBeDisabled();
    expect(screen.getByRole("button", { name: "تحديث" })).toBeEnabled();

    expect(
      mocks.rpc.mock.calls.filter((call) => call[0] === "record_customer_order_shipment_event"),
    ).toHaveLength(0);
  });

});
