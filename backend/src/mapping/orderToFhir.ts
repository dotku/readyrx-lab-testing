import type { LabOrder } from "../types/lab";

export interface FhirServiceRequest {
  resourceType: "ServiceRequest";
  id?: string;
  status: "draft" | "active" | "on-hold" | "revoked" | "completed" | "entered-in-error";
  intent: "order";
  subject?: { reference: string };
  code?: { coding?: Array<{ system?: string; code?: string }> };
}

const statusMap: Record<LabOrder["status"], FhirServiceRequest["status"]> = {
  pending: "draft",
  sent: "active",
  in_progress: "active",
  completed: "completed",
  cancelled: "revoked",
};

export function mapOrderToFHIRServiceRequest(order: LabOrder): FhirServiceRequest {
  return {
    resourceType: "ServiceRequest",
    id: order.id,
    status: statusMap[order.status] ?? "draft",
    intent: "order",
    subject: order.patientId ? { reference: `Patient/${order.patientId}` } : undefined,
    code:
      order.testIds && order.testIds.length > 0
        ? { coding: [{ system: "http://loinc.org", code: order.testIds[0] }] }
        : undefined,
  };
}
