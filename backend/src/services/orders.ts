import { getStore, generateId } from "../store";
import type { LabOrder } from "../types/lab";
import type { ListOrdersFilters } from "../store/types";
import { mapOrderToFHIRServiceRequest } from "../mapping/orderToFhir";
import { mapOrderToHL7 } from "../mapping/orderToHl7";

export async function createOrder(params: {
  patientId: string;
  labId: string;
  testIds: string[];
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
  let payload: unknown;
  if (lab.integrationType === "HL7") {
    payload = mapOrderToHL7(order);
  } else {
    payload = mapOrderToFHIRServiceRequest(order);
  }
  const now = new Date().toISOString();
  await store.updateOrder(orderId, { status: "sent", sentAt: now });
  const updated = await store.getOrder(orderId);
  return { success: true, order: updated ?? undefined, payload };
}
