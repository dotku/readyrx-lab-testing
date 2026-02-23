import { getStore } from "../store";
import type { LabResult } from "../types/lab";
import type { ListResultsFilters } from "../store/types";

export async function getBiomarkerHistory(
  filters: ListResultsFilters
): Promise<LabResult[]> {
  return getStore().listResultsByPatient(filters);
}
