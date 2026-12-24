import { describe, expect, it } from "vitest";
import {
  buildCustomerAssetServiceRequestDraft,
  readCustomerAssetServiceContext,
  readCustomerAssetServiceRequestSearch,
} from "./customer-asset-service-request";

const assetId = "11111111-1111-4111-8111-111111111111";

describe("customer asset service request", () => {
  it("accepts only one asset-service intent and one UUID", () => {
    expect(readCustomerAssetServiceRequestSearch("?request=asset_service&asset_id=" + assetId))
      .toEqual({ kind: "valid", assetId });
    expect(readCustomerAssetServiceRequestSearch("?request=asset_service&asset_id=" + assetId.toUpperCase()))
      .toEqual({ kind: "valid", assetId });
  });

  it("does not reinterpret unrelated service requests as asset requests", () => {
    expect(readCustomerAssetServiceRequestSearch("?request=statement_period")).toEqual({ kind: "none" });
    expect(readCustomerAssetServiceRequestSearch("")).toEqual({ kind: "none" });
  });

  it("rejects missing, malformed and duplicate asset references", () => {
    for (const search of [
      "?request=asset_service",
      "?request=asset_service&asset_id=not-a-uuid",
      "?request=asset_service&asset_id=" + assetId + "&asset_id=" + assetId,
      "?request=asset_service&request=asset_service&asset_id=" + assetId,
      "?asset_id=" + assetId,
      "?request=statement_period&asset_id=" + assetId,
    ]) {
      expect(readCustomerAssetServiceRequestSearch(search).kind).toBe("invalid");
    }
  });

  it("validates the asset read projection without accepting arbitrary query data", () => {
    expect(() => readCustomerAssetServiceContext(null)).toThrow("لم يُعثر على جهاز مطابق");
    expect(() => readCustomerAssetServiceContext({ asset_name: "جهاز\u0000آخر" })).toThrow("اسم الجهاز");
    expect(() => readCustomerAssetServiceContext({ asset_name: "x".repeat(161) })).toThrow("اسم الجهاز");
  });

  it("builds an editable service request only from the RLS-returned asset projection", () => {
    const context = readCustomerAssetServiceContext({
      asset_name: "ثلاجة العرض",
      manufacturer: "شركة الأجهزة",
      model: "M-100",
      serial_number: "SER-001",
      warranty_provider: "المورد",
      warranty_reference: "WR-001",
      warranty_start_date: "2026-11-01",
      warranty_end_date: "2027-11-01",
    });
    const draft = buildCustomerAssetServiceRequestDraft(context);
    expect(draft.subject).toBe("طلب خدمة للجهاز ثلاجة العرض");
    expect(draft.description).toContain("الرقم التسلسلي: SER-001");
    expect(draft.description).toContain("مرجع الضمان: WR-001");
    expect(draft.description).toContain("لا يغيّر حالة الأصل أو ملكيته");
    expect(draft.description).not.toContain(assetId);
  });
});
