import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  from: vi.fn(),
  query: {
    select: vi.fn(),
    eq: vi.fn(),
    maybeSingle: vi.fn(),
  },
}));

vi.mock("./supabase", () => ({ supabase: { from: mocks.from } }));

import { fetchMyCustomerAssetServiceContext } from "./customer-service-portal";

const assetId = "11111111-1111-4111-8111-111111111111";
const assetRow = {
  asset_name: "ثلاجة العرض",
  manufacturer: "شركة الأجهزة",
  model: "M-100",
  serial_number: "SER-001",
  warranty_provider: "المورد",
  warranty_reference: "WR-001",
  warranty_start_date: "2026-11-01",
  warranty_end_date: "2027-11-01",
};

beforeEach(() => {
  mocks.query.select.mockReturnValue(mocks.query);
  mocks.query.eq.mockReturnValue(mocks.query);
  mocks.from.mockReturnValue(mocks.query);
  mocks.query.maybeSingle.mockResolvedValue({ data: assetRow, error: null });
});
afterEach(() => vi.clearAllMocks());

describe("fetchMyCustomerAssetServiceContext", () => {
  it("reads only the requested asset projection through the current customer RLS session", async () => {
    await expect(fetchMyCustomerAssetServiceContext(assetId)).resolves.toEqual({
      assetName: "ثلاجة العرض",
      manufacturer: "شركة الأجهزة",
      model: "M-100",
      serialNumber: "SER-001",
      warrantyProvider: "المورد",
      warrantyReference: "WR-001",
      warrantyStartDate: "2026-11-01",
      warrantyEndDate: "2027-11-01",
    });
    expect(mocks.from).toHaveBeenCalledWith("customer_assets");
    expect(mocks.query.select).toHaveBeenCalledWith(
      "asset_name,manufacturer,model,serial_number,warranty_provider,warranty_reference,warranty_start_date,warranty_end_date",
    );
    expect(mocks.query.eq).toHaveBeenCalledWith("id", assetId);
    expect(mocks.query.maybeSingle).toHaveBeenCalledTimes(1);
  });

  it("denies an asset that is not visible under the current customer RLS policy", async () => {
    mocks.query.maybeSingle.mockResolvedValue({ data: null, error: null });
    await expect(fetchMyCustomerAssetServiceContext(assetId)).rejects.toThrow("لم يُعثر على جهاز مطابق");
    expect(mocks.from).toHaveBeenCalledWith("customer_assets");
  });

  it("rejects malformed asset IDs before reaching the data source", async () => {
    await expect(fetchMyCustomerAssetServiceContext("not-a-uuid")).rejects.toThrow("معرف الجهاز غير صالح");
    expect(mocks.from).not.toHaveBeenCalled();
  });
});
