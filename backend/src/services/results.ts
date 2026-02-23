import { getStore, generateId } from "../store";
import type { LabResult } from "../types/lab";
import {
  extractObservations,
  mapObservationToLabResult,
} from "../mapping/fhirToResult";
import type { FhirObservation, FhirBundle } from "../mapping/fhirToResult";

export async function createResult(result: LabResult): Promise<LabResult> {
  const store = getStore();
  const toSave: LabResult = {
    ...result,
    id: result.id || generateId("result"),
  };
  await store.setResult(toSave);
  return toSave;
}

export async function getResultById(
  resultId: string
): Promise<LabResult | null> {
  return getStore().getResult(resultId);
}

export async function listAllResults(limit?: number): Promise<LabResult[]> {
  return getStore().listResults(limit ?? 200);
}

export async function deleteResult(resultId: string): Promise<boolean> {
  return getStore().deleteResult(resultId);
}

export async function ingestFhirObservations(
  body: FhirObservation | FhirBundle
): Promise<{ created: number; results: LabResult[]; errors?: string[] }> {
  const observations = extractObservations(body);
  const results: LabResult[] = [];
  const errors: string[] = [];
  for (const obs of observations) {
    try {
      const result = await mapObservationToLabResult(obs);
      if (result) {
        await createResult(result);
        results.push(result);
      }
    } catch (e) {
      errors.push(
        obs.id ? `Observation ${obs.id}: ${String(e)}` : String(e)
      );
    }
  }
  return { created: results.length, results, errors: errors.length ? errors : undefined };
}
