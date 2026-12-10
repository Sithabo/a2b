import type { Data } from "@a2b/api-client";
type Load = Data.Load;

export function isSentBack(load: Pick<Load, "status" | "customsReview">) {
  return load.status === "DRAFT" && (load.customsReview?.rejected ?? 0) > 0;
}

/** Which screen shows a shipment best, given where it is in its lifecycle. */
export function shipmentRoute(
  load: Pick<Load, "id" | "status" | "customsReview">,
) {
  const params = { trackingId: String(load.id) };
  if (isSentBack(load)) return { pathname: "/fix-documents" as const, params };
  switch (load.status) {
    case "MATCHED":
      return { pathname: "/match-pay/driver-found" as const, params };
    case "SECURED":
    case "IN_TRANSIT":
    case "DELIVERED":
      return { pathname: "/active-delivery" as const, params };
    case "COMPLETED":
      return { pathname: "/official-receipt" as const, params };
    default:
      return { pathname: "/pending-delivery" as const, params };
  }
}
