import { describe, expect, it } from "vitest";
import { canManageAdminOrderShipment } from "./admin-order-shipment-access";

describe("admin order shipment access", () => {
  it.each(["admin", "manager", "staff"])(
    "allows %s to record shipment events after order confirmation",
    (role) => {
      expect(canManageAdminOrderShipment([role], "confirmed")).toBe(true);
      expect(canManageAdminOrderShipment([role], "processing")).toBe(true);
      expect(canManageAdminOrderShipment([role], "shipped")).toBe(true);
      expect(canManageAdminOrderShipment([role], "delivered")).toBe(true);
      expect(canManageAdminOrderShipment([role], "invoiced")).toBe(true);
    },
  );

  it.each(["draft", "pending", "returned", "needs_customer_amendment", "cancelled"])(
    "keeps shipment mutations disabled for unapproved or terminal order state %s",
    (status) => {
      expect(canManageAdminOrderShipment(["admin", "manager", "staff"], status)).toBe(false);
    },
  );

  it.each(["accountant", "customer_manager", "customer", "warehouse", "purchasing"])(
    "denies shipment mutation to role %s",
    (role) => {
      expect(canManageAdminOrderShipment([role], "confirmed")).toBe(false);
    },
  );

  it("requires at least one authorized role and an eligible status together", () => {
    expect(canManageAdminOrderShipment([], "confirmed")).toBe(false);
    expect(canManageAdminOrderShipment(["staff"], "")).toBe(false);
    expect(canManageAdminOrderShipment(["admin"], "CONFIRMED")).toBe(false);
  });
});
