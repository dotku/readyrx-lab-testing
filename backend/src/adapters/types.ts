import type { Lab, LabOrder } from "../types/lab";

export interface LabAdapter {
  // Format an internal LabOrder into the adapter's outbound payload (HL7, FHIR, etc).
  formatOrder(order: LabOrder, lab: Lab): Promise<unknown>;

  // Send the formatted payload to the lab. For now this can be a simulation that returns
  // success and echoes the payload. Real adapters implement transport (MLLP, REST, SFTP...).
  sendOrder(payload: unknown, lab: Lab): Promise<{ success: boolean; payload?: unknown; error?: string }>;
}

