/**
 * API client – stubs only. No network calls until integration step.
 * All functions return mock/empty data so the UI can render.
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

// Stub: not used until API integration
export function getApiBaseUrl(): string {
  return getBaseUrl();
}

// Patient & results – return null / empty until integration
export async function fetchPatient(_patientId: string): Promise<Patient | null> {
  return null;
}

export async function fetchBiomarkerHistory(
  _patientId: string
): Promise<LabResult[]> {
  return [];
}

export async function fetchOrders(_patientId: string): Promise<LabOrder[]> {
  return [];
}

export async function fetchAllOrders(_limit?: number): Promise<LabOrder[]> {
  return [];
}

export async function patchOrder(
  _orderId: string,
  _patch: { status?: string; accessionNumber?: string; sentAt?: string }
): Promise<LabOrder | null> {
  return null;
}

export async function createOrder(_params: {
  patientId: string;
  labId: string;
  testIds: string[];
  orderingProviderId?: string;
}): Promise<LabOrder | null> {
  return null;
}

// Reference – return empty arrays until integration
export async function fetchLabs(): Promise<Lab[]> {
  return [];
}

export async function fetchBiomarkers(): Promise<Biomarker[]> {
  return [];
}

export async function fetchLabTests(): Promise<LabTest[]> {
  return [];
}

export async function fetchTreatmentOptions(): Promise<TreatmentOption[]> {
  return [];
}

// Admin CRUD – stubs
export async function getLab(_id: string): Promise<Lab | null> {
  return null;
}

export async function createLab(_lab: Lab): Promise<Lab | null> {
  return null;
}

export async function updateLab(
  _id: string,
  _patch: Partial<Lab>
): Promise<Lab | null> {
  return null;
}

export async function getBiomarker(_id: string): Promise<Biomarker | null> {
  return null;
}

export async function createBiomarker(
  _b: Biomarker
): Promise<Biomarker | null> {
  return null;
}

export async function updateBiomarker(
  _id: string,
  _patch: Partial<Biomarker>
): Promise<Biomarker | null> {
  return null;
}

export async function getLabTest(_id: string): Promise<LabTest | null> {
  return null;
}

export async function createLabTest(_t: LabTest): Promise<LabTest | null> {
  return null;
}

export async function updateLabTest(
  _id: string,
  _patch: Partial<LabTest>
): Promise<LabTest | null> {
  return null;
}

export async function getTreatmentOption(
  _id: string
): Promise<TreatmentOption | null> {
  return null;
}

export async function createTreatmentOption(
  _t: TreatmentOption
): Promise<TreatmentOption | null> {
  return null;
}

export async function updateTreatmentOption(
  _id: string,
  _patch: Partial<TreatmentOption>
): Promise<TreatmentOption | null> {
  return null;
}
