import type { LabOrder, Lab } from "../types/lab";
import type { LabAdapter } from "./types";
import { mapOrderToFHIRServiceRequest } from "../mapping/orderToFhir";

const fhirAdapter: LabAdapter = {
  async formatOrder(order: LabOrder, _lab: Lab) {
    // reuse existing mapping to build a FHIR ServiceRequest
    return mapOrderToFHIRServiceRequest(order);
  },

  async sendOrder(payload: unknown, _lab: Lab) {
    // Simulate REST submission in this PoC by returning success and the payload.
    // In production, perform HTTP POST to lab.endpoint with auth etc.
    return { success: true, payload };
  },
};

export default fhirAdapter;

