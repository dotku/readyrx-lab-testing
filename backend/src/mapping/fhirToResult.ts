import type { LabResult, LabResultValue } from "../types/lab";
import { getStore } from "../store";
import { generateId } from "../store";

export interface FhirObservation {
  resourceType?: string;
  id?: string;
  code?: { coding?: Array<{ system?: string; code?: string }> };
  subject?: { reference?: string };
  effectiveDateTime?: string;
  issued?: string;
  valueQuantity?: { value?: number; unit?: string };
  performer?: Array<{ reference?: string }>;
}

export interface FhirBundle {
  resourceType?: string;
  type?: string;
  entry?: Array<{ resource?: FhirObservation }>;
}

export function extractObservations(
  body: FhirObservation | FhirBundle
): FhirObservation[] {
  if (body.resourceType === "Observation") {
    return [body as FhirObservation];
  }
  if (body.resourceType === "Bundle" && (body as FhirBundle).entry) {
    return (body as FhirBundle).entry!
      .map((e) => e.resource)
      .filter((r): r is FhirObservation => r?.resourceType === "Observation");
  }
  return [];
}

export async function mapObservationToLabResult(
  obs: FhirObservation
): Promise<LabResult | null> {
  const store = getStore();
  const code = obs.code?.coding?.[0]?.code;
  if (!code) return null;

  const biomarkers = await store.getBiomarkers();
  const biomarker = biomarkers.find((b) => b.code === code);
  if (!biomarker) return null;

  const subjectRef = obs.subject?.reference ?? "";
  const patientId = subjectRef.startsWith("Patient/")
    ? subjectRef.slice("Patient/".length)
    : "";
  if (!patientId) return null;

  const labId =
    obs.performer?.[0]?.reference?.replace("Organization/", "") ??
    (await store.getLabsFirstId());
  if (!labId) return null;

  const reportedAt =
    obs.effectiveDateTime ?? obs.issued ?? new Date().toISOString();
  const now = new Date().toISOString();

  const value: LabResultValue = {
    biomarkerId: biomarker.id,
    value: obs.valueQuantity?.value ?? 0,
    unit: obs.valueQuantity?.unit ?? biomarker.unit,
    referenceRange: biomarker.referenceRange,
  };

  const result: LabResult = {
    id: generateId("result"),
    labOrderId: "",
    patientId,
    labId,
    testId: "",
    values: [value],
    reportedAt,
    receivedAt: now,
    createdAt: now,
    externalId: obs.id,
  };
  return result;
}
