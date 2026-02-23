/**
 * API client for ReadyRX backend. All list responses are normalized to arrays.
 */

import type {
  Patient,
  Lab,
  Biomarker,
  LabTest,
  LabOrder,
  LabResult,
  TreatmentOption,
} from "@/types/lab";

function getBaseUrl(): string {
  const url =
    typeof import.meta !== "undefined" && import.meta.env?.VITE_API_URL
      ? String(import.meta.env.VITE_API_URL).trim()
      : "";
  if (!url) return "http://localhost:4000";
  return url.replace(/\/$/, "");
}

export function getApiBaseUrl(): string {
  return getBaseUrl();
}

async function request<T>(
  path: string,
  options?: RequestInit
): Promise<{ ok: boolean; data: T | null; status: number }> {
  const base = getBaseUrl();
  try {
    const res = await fetch(`${base}${path}`, {
      headers: {
        "Content-Type": "application/json",
        ...options?.headers,
      },
      ...options,
    });
    let data: T | null = null;
    const text = await res.text();
    if (text) {
      try {
        data = JSON.parse(text) as T;
      } catch {
        // leave data null
      }
    }
    return { ok: res.ok, data, status: res.status };
  } catch (err) {
    console.error("API request failed:", err);
    return { ok: false, data: null, status: 0 };
  }
}

function asArray<T>(x: T | T[] | null | undefined): T[] {
  if (Array.isArray(x)) return x;
  return [];
}

// Patient & results
export async function fetchPatient(
  patientId: string
): Promise<Patient | null> {
  const { ok, data } = await request<Patient>(`/patients/${patientId}`);
  if (!ok || data == null) return null;
  return data;
}

export async function fetchBiomarkerHistory(
  patientId: string
): Promise<LabResult[]> {
  const { ok, data } = await request<LabResult[]>(
    `/patients/${patientId}/biomarker-history`
  );
  if (!ok) return [];
  return asArray(data);
}

export async function fetchOrders(patientId: string): Promise<LabOrder[]> {
  const { ok, data } = await request<LabOrder[]>(
    `/orders?patientId=${encodeURIComponent(patientId)}`
  );
  if (!ok) return [];
  return asArray(data);
}

export async function fetchAllOrders(limit?: number): Promise<LabOrder[]> {
  const q = limit != null ? `?limit=${limit}` : "";
  const { ok, data } = await request<LabOrder[]>(`/orders${q}`);
  if (!ok) return [];
  return asArray(data);
}

export async function patchOrder(
  orderId: string,
  patch: { status?: string; accessionNumber?: string; sentAt?: string }
): Promise<LabOrder | null> {
  const { ok, data } = await request<LabOrder>(`/orders/${orderId}`, {
    method: "PATCH",
    body: JSON.stringify(patch),
  });
  if (!ok || data == null) return null;
  return data;
}

export async function deleteOrder(orderId: string): Promise<boolean> {
  const { ok, status } = await request<unknown>(`/orders/${orderId}`, {
    method: "DELETE",
  });
  return ok && status === 204;
}

export async function fetchAllResults(limit?: number): Promise<LabResult[]> {
  const q = limit != null ? `?limit=${limit}` : "";
  const { ok, data } = await request<LabResult[]>(`/results${q}`);
  if (!ok) return [];
  return asArray(data);
}

export async function deleteResult(resultId: string): Promise<boolean> {
  const { ok, status } = await request<unknown>(`/results/${resultId}`, {
    method: "DELETE",
  });
  return ok && status === 204;
}

export async function createOrder(params: {
  patientId: string;
  labId: string;
  testIds: string[];
  orderingProviderId?: string;
}): Promise<LabOrder | null> {
  const { ok, data } = await request<LabOrder>("/orders", {
    method: "POST",
    body: JSON.stringify(params),
  });
  if (!ok || data == null) return null;
  return data;
}

// Reference lists
export async function fetchLabs(): Promise<Lab[]> {
  const { ok, data } = await request<Lab[]>("/labs");
  if (!ok) return [];
  return asArray(data);
}

export async function fetchBiomarkers(): Promise<Biomarker[]> {
  const { ok, data } = await request<Biomarker[]>("/biomarkers");
  if (!ok) return [];
  return asArray(data);
}

export async function fetchLabTests(): Promise<LabTest[]> {
  const { ok, data } = await request<LabTest[]>("/lab-tests");
  if (!ok) return [];
  return asArray(data);
}

export async function fetchTreatmentOptions(): Promise<TreatmentOption[]> {
  const { ok, data } = await request<TreatmentOption[]>("/treatment-options");
  if (!ok) return [];
  return asArray(data);
}

// Labs CRUD
export async function getLab(id: string): Promise<Lab | null> {
  const { ok, data } = await request<Lab>(`/labs/${id}`);
  if (!ok || data == null) return null;
  return data;
}

export async function createLab(lab: Lab): Promise<Lab | null> {
  const { ok, data } = await request<Lab>("/labs", {
    method: "POST",
    body: JSON.stringify(lab),
  });
  if (!ok || data == null) return null;
  return data;
}

export async function updateLab(
  id: string,
  patch: Partial<Lab>
): Promise<Lab | null> {
  const { ok, data } = await request<Lab>(`/labs/${id}`, {
    method: "PUT",
    body: JSON.stringify(patch),
  });
  if (!ok || data == null) return null;
  return data;
}

export async function deleteLab(id: string): Promise<boolean> {
  const { ok, status } = await request<unknown>(`/labs/${id}`, { method: "DELETE" });
  return ok && status === 204;
}

// Biomarkers CRUD
export async function getBiomarker(id: string): Promise<Biomarker | null> {
  const { ok, data } = await request<Biomarker>(`/biomarkers/${id}`);
  if (!ok || data == null) return null;
  return data;
}

export async function createBiomarker(
  b: Biomarker
): Promise<Biomarker | null> {
  const { ok, data } = await request<Biomarker>("/biomarkers", {
    method: "POST",
    body: JSON.stringify(b),
  });
  if (!ok || data == null) return null;
  return data;
}

export async function updateBiomarker(
  id: string,
  patch: Partial<Biomarker>
): Promise<Biomarker | null> {
  const { ok, data } = await request<Biomarker>(`/biomarkers/${id}`, {
    method: "PUT",
    body: JSON.stringify(patch),
  });
  if (!ok || data == null) return null;
  return data;
}

export async function deleteBiomarker(id: string): Promise<boolean> {
  const { ok, status } = await request<unknown>(`/biomarkers/${id}`, { method: "DELETE" });
  return ok && status === 204;
}

// Lab tests CRUD
export async function getLabTest(id: string): Promise<LabTest | null> {
  const { ok, data } = await request<LabTest>(`/lab-tests/${id}`);
  if (!ok || data == null) return null;
  return data;
}

export async function createLabTest(t: LabTest): Promise<LabTest | null> {
  const { ok, data } = await request<LabTest>("/lab-tests", {
    method: "POST",
    body: JSON.stringify(t),
  });
  if (!ok || data == null) return null;
  return data;
}

export async function updateLabTest(
  id: string,
  patch: Partial<LabTest>
): Promise<LabTest | null> {
  const { ok, data } = await request<LabTest>(`/lab-tests/${id}`, {
    method: "PUT",
    body: JSON.stringify(patch),
  });
  if (!ok || data == null) return null;
  return data;
}

export async function deleteLabTest(id: string): Promise<boolean> {
  const { ok, status } = await request<unknown>(`/lab-tests/${id}`, { method: "DELETE" });
  return ok && status === 204;
}

// Treatment options CRUD
export async function getTreatmentOption(
  id: string
): Promise<TreatmentOption | null> {
  const { ok, data } = await request<TreatmentOption>(
    `/treatment-options/${id}`
  );
  if (!ok || data == null) return null;
  return data;
}

export async function createTreatmentOption(
  t: TreatmentOption
): Promise<TreatmentOption | null> {
  const { ok, data } = await request<TreatmentOption>("/treatment-options", {
    method: "POST",
    body: JSON.stringify(t),
  });
  if (!ok || data == null) return null;
  return data;
}

export async function updateTreatmentOption(
  id: string,
  patch: Partial<TreatmentOption>
): Promise<TreatmentOption | null> {
  const { ok, data } = await request<TreatmentOption>(
    `/treatment-options/${id}`,
    {
      method: "PUT",
      body: JSON.stringify(patch),
    }
  );
  if (!ok || data == null) return null;
  return data;
}

export async function deleteTreatmentOption(id: string): Promise<boolean> {
  const { ok, status } = await request<unknown>(`/treatment-options/${id}`, { method: "DELETE" });
  return ok && status === 204;
}
