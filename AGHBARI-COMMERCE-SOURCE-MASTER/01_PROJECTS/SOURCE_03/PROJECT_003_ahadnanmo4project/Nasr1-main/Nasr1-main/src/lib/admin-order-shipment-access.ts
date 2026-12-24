const SHIPMENT_MANAGEMENT_ROLES = new Set(["admin", "manager", "staff"]);
const SHIPMENT_ELIGIBLE_ORDER_STATUSES = new Set([
  "confirmed",
  "approved",
  "processing",
  "preparing",
  "prepared",
  "shipped",
  "dispatched",
  "delivered",
  "invoiced",
]);

/**
 * Mirrors the server-owned orders.shipment.manage boundary.
 * The UI only enables mutations for staff roles and order states accepted by
 * record_customer_order_shipment_event; the RPC remains the authority.
 */
export function canManageAdminOrderShipment(
  roles: readonly string[],
  orderStatus: string,
): boolean {
  return roles.some((role) => SHIPMENT_MANAGEMENT_ROLES.has(role)) &&
    SHIPMENT_ELIGIBLE_ORDER_STATUSES.has(orderStatus);
}
