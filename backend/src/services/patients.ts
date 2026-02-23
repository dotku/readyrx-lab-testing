import { getStore } from "../store";
import type { Patient } from "../types/lab";

export async function getPatientById(
  patientId: string
): Promise<Patient | null> {
  return getStore().getPatient(patientId);
}
