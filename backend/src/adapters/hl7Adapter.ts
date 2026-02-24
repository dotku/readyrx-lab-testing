import type { LabOrder, Lab } from "../types/lab";
import type { LabAdapter } from "./types";
import { mapOrderToHL7 } from "../mapping/orderToHl7";

const hl7Adapter: LabAdapter = {
  async formatOrder(order: LabOrder, _lab: Lab) {
    // reuse existing mapping to build HL7 message
    return mapOrderToHL7(order);
  },

  async sendOrder(payload: unknown, _lab: Lab) {
    // In this PoC we simulate sending by returning success and echoing payload.
    // Replace with MLLP/SFTP/etc integration in production.
    return { success: true, payload };
  },
};

export default hl7Adapter;

