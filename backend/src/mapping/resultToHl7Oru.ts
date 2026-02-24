/**
 * Build an HL7 ORU^O01 (observation result) message from an internal lab result
 * for display (e.g. console logging) as "inbound" data.
 */

import type { Biomarker } from "../types/lab";

export interface ResultValueForHl7 {
  biomarkerId: string;
  value: number;
  unit: string;
  referenceRange?: { low: number; high: number };
}

export interface ResultLikeForHl7 {
  values: ResultValueForHl7[];
  patientId: string;
  labId: string;
  testId: string;
  reportedAt: string;
  externalId?: string;
  labOrderId?: string;
}

export interface Hl7OruMessage {
  messageType: string;
  segments: string[];
  raw: string;
}

export async function resultToHl7Oru(
  result: ResultLikeForHl7,
  getBiomarker: (id: string) => Promise<Biomarker | null>
): Promise<Hl7OruMessage> {
  const segments: string[] = [];
  const now = result.reportedAt.replace(/[-:]/g, "").slice(0, 14);
  segments.push(`MSH|^~\\&|LAB|LAB|READYRX|READYRX|${now}||ORU^O01|${result.externalId ?? result.labOrderId ?? "result"}|P|2.5`);
  segments.push(`PID|1||${result.patientId}^^^^MR||^^^^^^^`);
  segments.push(`OBR|1|${result.externalId ?? result.labOrderId ?? ""}|${result.labOrderId ?? result.externalId ?? ""}|${result.testId}^^^^^|||${now}`);

  let obxIndex = 1;
  for (const v of result.values) {
    const biomarker = await getBiomarker(v.biomarkerId);
    const code = biomarker?.code ?? v.biomarkerId;
    const valueStr = String(v.value);
    const unit = v.unit ?? "";
    const ref = v.referenceRange != null
      ? `${v.referenceRange.low}-${v.referenceRange.high}`
      : "";
    segments.push(`OBX|${obxIndex}|NM|${code}^${code}^LN||${valueStr}|${unit}|||${ref}|||||F`);
    obxIndex += 1;
  }

  const raw = segments.join("\r\n");
  return { messageType: "ORU^O01", segments, raw };
}
