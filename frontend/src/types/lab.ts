export interface Patient {
  id: string;
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  mrn?: string;
  createdAt: string;
}

export interface Lab {
  id: string;
  name: string;
  code: string;
  integrationType: "HL7" | "FHIR";
  createdAt: string;
}

export interface Biomarker {
  id: string;
  name: string;
  code: string;
  unit: string;
  referenceRange?: { low: number; high: number };
  referenceRangeText?: string;
}

export interface LabTest {
  id: string;
  name: string;
  code: string;
  biomarkerIds: string[];
  labId: string;
  createdAt: string;
}

export type LabOrderStatus =
  | "pending"
  | "sent"
  | "in_progress"
  | "completed"
  | "cancelled";

export interface LabOrder {
  id: string;
  patientId: string;
  labId: string;
  testIds: string[];
  biomarkerIds?: string[]; // optional per-order biomarker overrides
  status: LabOrderStatus;
  accessionNumber?: string;
  orderingProviderId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface LabResultValue {
  biomarkerId: string;
  value: number;
  unit: string;
  referenceRange?: { low: number; high: number };
  interpretation?: "normal" | "high" | "low" | "critical";
}

export interface LabResult {
  id: string;
  labOrderId: string;
  patientId: string;
  labId: string;
  testId: string;
  values: LabResultValue[];
  reportedAt: string;
  receivedAt: string;
  createdAt: string;
}

export interface BiomarkerTrendPoint {
  date: string;
  value: number;
  unit: string;
  resultId: string;
}

export interface TreatmentOption {
  id: string;
  name: string;
  description: string;
  category: string;
}
