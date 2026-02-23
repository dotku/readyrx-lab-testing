import type { LabOrder } from "../types/lab";

export interface Hl7OrderMessage {
  messageType: string;
  segments: string[];
  raw: string;
}

export function mapOrderToHL7(order: LabOrder): Hl7OrderMessage {
  const segments: string[] = [];
  const now = new Date().toISOString().replace(/[-:]/g, "").slice(0, 14);
  segments.push(`MSH|^~\\&|READYRX|READYRX|LAB|LAB|${now}||OML^O21|${order.id}|P|2.5`);
  segments.push(`PID|1||${order.patientId}^^^^MR||^^^^^^^`);
  segments.push(`ORC|NW|${order.accessionNumber ?? order.id}|${order.id}|||^^^^^^^`);
  segments.push(`OBR|1|${order.id}|${order.accessionNumber ?? order.id}|${order.testIds?.[0] ?? ""}^^^^^|||${now}`);
  const raw = segments.join("\r\n");
  return {
    messageType: "OML^O21",
    segments,
    raw,
  };
}
