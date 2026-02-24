/**
 * Build a FHIR Bundle of Observation resources from an internal lab result
 * for display (e.g. console logging) as "inbound" data.
 */

import type { Biomarker } from "../types/lab";

export interface ResultValueForFhir {
  biomarkerId: string;
  value: number;
  unit: string;
  referenceRange?: { low: number; high: number };
}

export interface ResultLikeForFhir {
  values: ResultValueForFhir[];
  patientId: string;
  labId: string;
  reportedAt: string;
  externalId?: string;
}

export interface FhirObservationForDisplay {
  resourceType: "Observation";
  id?: string;
  code?: { coding?: Array<{ system?: string; code?: string }> };
  subject?: { reference?: string };
  effectiveDateTime?: string;
  issued?: string;
  valueQuantity?: { value?: number; unit?: string };
  referenceRange?: FhirReferenceRangeItem[];
  performer?: Array<{ reference?: string }>;
}

interface FhirReferenceRangeItem {
  low?: { value?: number };
  high?: { value?: number };
}

export interface FhirBundleForDisplay {
  resourceType: "Bundle";
  type: "collection";
  entry: Array<{ resource: FhirObservationForDisplay }>;
}

export async function resultToFhirBundle(
  result: ResultLikeForFhir,
  getBiomarker: (id: string) => Promise<Biomarker | null>
): Promise<FhirBundleForDisplay> {
  const observations: FhirObservationForDisplay[] = [];
  for (const v of result.values) {
    const biomarker = await getBiomarker(v.biomarkerId);
    const code = biomarker?.code ?? v.biomarkerId;
    const obs: FhirObservationForDisplay = {
      resourceType: "Observation",
      id: result.externalId ? `${result.externalId}-${v.biomarkerId}` : undefined,
      code: { coding: [{ system: "http://loinc.org", code }] },
      subject: result.patientId ? { reference: `Patient/${result.patientId}` } : undefined,
      effectiveDateTime: result.reportedAt,
      issued: result.reportedAt,
      valueQuantity: { value: v.value, unit: v.unit },
      performer: result.labId ? [{ reference: `Organization/${result.labId}` }] : undefined,
    };
    if (v.referenceRange != null) {
      obs.referenceRange = [
        {
          low: { value: v.referenceRange.low },
          high: { value: v.referenceRange.high },
        },
      ];
    }
    observations.push(obs);
  }
  return {
    resourceType: "Bundle",
    type: "collection",
    entry: observations.map((resource) => ({ resource })),
  };
}
