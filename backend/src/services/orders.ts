import { getStore, generateId } from "../store";
import type { LabOrder } from "../types/lab";
import type { ListOrdersFilters } from "../store/types";
import { getAdapterForLab } from "../adapters";

export async function createOrder(params: {
  patientId: string;
  labId: string;
  testIds: string[];
  biomarkerIds?: string[]; // optional per-order overrides
  orderingProviderId?: string;
}): Promise<LabOrder> {
  const store = getStore();
  const now = new Date().toISOString();
  const order: LabOrder = {
    id: generateId("order"),
    patientId: params.patientId,
    labId: params.labId,
    testIds: params.testIds,
    status: "pending",
    // store biomarker overrides if provided
    ...(params.biomarkerIds ? { biomarkerIds: params.biomarkerIds } : {}),
    orderingProviderId: params.orderingProviderId,
    createdAt: now,
    updatedAt: now,
  };
  await store.setOrder(order);
  return order;
}

export async function getOrderById(orderId: string): Promise<LabOrder | null> {
  return getStore().getOrder(orderId);
}

export async function listOrders(limit?: number): Promise<LabOrder[]> {
  return getStore().listOrders(limit ?? 200);
}

export async function listOrdersByPatient(
  filters: ListOrdersFilters
): Promise<LabOrder[]> {
  return getStore().listOrdersByPatient(filters);
}

export async function updateOrder(
  orderId: string,
  patch: Partial<Pick<LabOrder, "status" | "accessionNumber" | "sentAt">>
): Promise<LabOrder | null> {
  return getStore().updateOrder(orderId, patch);
}

export async function deleteOrder(orderId: string): Promise<boolean> {
  return getStore().deleteOrder(orderId);
}

export async function sendOrderToLab(
  orderId: string
): Promise<{
  success: boolean;
  order?: LabOrder;
  payload?: unknown;
  error?: string;
}> {
  const store = getStore();
  const order = await store.getOrder(orderId);
  if (!order) {
    return { success: false, error: "Order not found" };
  }
  if (order.status !== "pending") {
    return { success: false, error: "Order is not pending" };
  }
  const lab = await store.getLab(order.labId);
  if (!lab) {
    return { success: false, error: "Lab not found" };
  }
  const adapter = getAdapterForLab(lab);
  if (!adapter) {
    return { success: false, error: "No adapter available for lab integration type" };
  }
  try {
    const outbound = await adapter.formatOrder(order, lab);
    // Log outbound payload as converted wire format (HL7 or FHIR), not internal JSON
    const formatType = lab.integrationType;
    console.log("\n[OUTBOUND] Calling lab — format:", formatType, "orderId:", orderId);
    if (formatType === "HL7" && outbound && typeof (outbound as { raw?: string }).raw === "string") {
      const hl7 = outbound as { raw: string; segments?: string[] };
      console.log("--- HL7 OML^O21 (outbound) ---");
      console.log(hl7.raw);
      if (hl7.segments?.length) console.log("Segments:", hl7.segments);
    } else {
      console.log("--- FHIR ServiceRequest (outbound) ---");
      console.log(JSON.stringify(outbound, null, 2));
    }
    const sendOut = await adapter.sendOrder(outbound, lab);
    if (!sendOut.success) {
      return { success: false, error: sendOut.error ?? "Send failed" };
    }
    const now = new Date().toISOString();
    await store.updateOrder(orderId, { status: "sent", sentAt: now });
    const updated = await store.getOrder(orderId);
    return { success: true, order: updated ?? undefined, payload: sendOut.payload ?? outbound };
  } catch (e) {
    return { success: false, error: String(e) };
  }
}
