/**
 * Mock data for UI development. Replace with API data when integrating.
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

const now = new Date().toISOString();

export const mockPatient: Patient = {
  id: "patient-001",
  firstName: "Jane",
  lastName: "Doe",
  dateOfBirth: "1985-03-15",
  mrn: "MRN001",
  createdAt: now,
};

export const mockLabs: Lab[] = [
  { id: "lab-quest", name: "Quest Diagnostics", code: "QUEST", integrationType: "HL7", createdAt: now },
  { id: "lab-labcorp", name: "LabCorp", code: "LABCORP", integrationType: "FHIR", createdAt: now },
];

export const mockBiomarkers: Biomarker[] = [
  { id: "bio-hemoglobin", name: "Hemoglobin", code: "718-7", unit: "g/dL", referenceRange: { low: 12, high: 16 } },
  { id: "bio-glucose", name: "Glucose", code: "2345-7", unit: "mg/dL", referenceRange: { low: 70, high: 100 } },
  { id: "bio-ldl", name: "LDL Cholesterol", code: "2086-4", unit: "mg/dL", referenceRange: { low: 0, high: 100 } },
  { id: "bio-hdl", name: "HDL Cholesterol", code: "2085-6", unit: "mg/dL" },
  { id: "bio-triglycerides", name: "Triglycerides", code: "2571-8", unit: "mg/dL" },
  { id: "bio-vitamin-d", name: "Vitamin D", code: "14635-7", unit: "ng/mL" },
];

export const mockLabTests: LabTest[] = [
  {
    id: "test-cmp",
    name: "Comprehensive Metabolic Panel",
    code: "CMP",
    biomarkerIds: ["bio-hemoglobin", "bio-glucose", "bio-ldl", "bio-hdl", "bio-triglycerides"],
    labId: "lab-quest",
    createdAt: now,
  },
];

export const mockOrders: LabOrder[] = [
  {
    id: "order-1",
    patientId: "patient-001",
    labId: "lab-quest",
    testIds: ["test-cmp"],
    status: "completed",
    accessionNumber: "ACC1000",
    createdAt: now,
    updatedAt: now,
  },
  {
    id: "order-2",
    patientId: "patient-001",
    labId: "lab-labcorp",
    testIds: ["test-cmp"],
    status: "pending",
    createdAt: now,
    updatedAt: now,
  },
];

export const mockResults: LabResult[] = [
  {
    id: "result-1",
    labOrderId: "order-1",
    patientId: "patient-001",
    labId: "lab-quest",
    testId: "test-cmp",
    values: [
      { biomarkerId: "bio-hemoglobin", value: 14.2, unit: "g/dL" },
      { biomarkerId: "bio-glucose", value: 95, unit: "mg/dL" },
      { biomarkerId: "bio-ldl", value: 100, unit: "mg/dL" },
      { biomarkerId: "bio-hdl", value: 55, unit: "mg/dL" },
      { biomarkerId: "bio-triglycerides", value: 120, unit: "mg/dL" },
    ],
    reportedAt: now,
    receivedAt: now,
    createdAt: now,
  },
];

export const mockTreatmentOptions: TreatmentOption[] = [
  { id: "tx-1", name: "Option A", description: "First option", category: "Category1" },
  { id: "tx-2", name: "Option B", description: "Second option", category: "Category1" },
];
