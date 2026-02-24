/**
 * Mock data for UI development. Replace with API data when integrating.
 * Includes multiple results over time so biomarker trend charts show a visible line.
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

function dateDaysAgo(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString();
}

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

// Mock results over time so trend charts show a line (multiple points per biomarker)
const mockResultRows: Array<{ daysAgo: number; values: LabResult["values"] }> = [
  { daysAgo: 150, values: [{ biomarkerId: "bio-hemoglobin", value: 13.1, unit: "g/dL" }, { biomarkerId: "bio-glucose", value: 108, unit: "mg/dL" }, { biomarkerId: "bio-ldl", value: 118, unit: "mg/dL" }, { biomarkerId: "bio-hdl", value: 48, unit: "mg/dL" }, { biomarkerId: "bio-triglycerides", value: 145, unit: "mg/dL" }] },
  { daysAgo: 120, values: [{ biomarkerId: "bio-hemoglobin", value: 13.5, unit: "g/dL" }, { biomarkerId: "bio-glucose", value: 102, unit: "mg/dL" }, { biomarkerId: "bio-ldl", value: 112, unit: "mg/dL" }, { biomarkerId: "bio-hdl", value: 51, unit: "mg/dL" }, { biomarkerId: "bio-triglycerides", value: 135, unit: "mg/dL" }] },
  { daysAgo: 90, values: [{ biomarkerId: "bio-hemoglobin", value: 13.8, unit: "g/dL" }, { biomarkerId: "bio-glucose", value: 98, unit: "mg/dL" }, { biomarkerId: "bio-ldl", value: 105, unit: "mg/dL" }, { biomarkerId: "bio-hdl", value: 53, unit: "mg/dL" }, { biomarkerId: "bio-triglycerides", value: 128, unit: "mg/dL" }] },
  { daysAgo: 60, values: [{ biomarkerId: "bio-hemoglobin", value: 14.0, unit: "g/dL" }, { biomarkerId: "bio-glucose", value: 96, unit: "mg/dL" }, { biomarkerId: "bio-ldl", value: 102, unit: "mg/dL" }, { biomarkerId: "bio-hdl", value: 54, unit: "mg/dL" }, { biomarkerId: "bio-triglycerides", value: 122, unit: "mg/dL" }] },
  { daysAgo: 30, values: [{ biomarkerId: "bio-hemoglobin", value: 14.1, unit: "g/dL" }, { biomarkerId: "bio-glucose", value: 94, unit: "mg/dL" }, { biomarkerId: "bio-ldl", value: 100, unit: "mg/dL" }, { biomarkerId: "bio-hdl", value: 55, unit: "mg/dL" }, { biomarkerId: "bio-triglycerides", value: 118, unit: "mg/dL" }] },
  { daysAgo: 0, values: [{ biomarkerId: "bio-hemoglobin", value: 14.2, unit: "g/dL" }, { biomarkerId: "bio-glucose", value: 95, unit: "mg/dL" }, { biomarkerId: "bio-ldl", value: 100, unit: "mg/dL" }, { biomarkerId: "bio-hdl", value: 55, unit: "mg/dL" }, { biomarkerId: "bio-triglycerides", value: 120, unit: "mg/dL" }] },
];

export const mockResults: LabResult[] = mockResultRows.map((row, i) => {
  const reportedAt = dateDaysAgo(row.daysAgo);
  return {
    id: `result-mock-${i + 1}`,
    labOrderId: "order-1",
    patientId: "patient-001",
    labId: "lab-quest",
    testId: "test-cmp",
    values: row.values,
    reportedAt,
    receivedAt: reportedAt,
    createdAt: reportedAt,
  };
});

/** AI-generated treatment suggestions (mock). Used only on Dashboard; not stored in backend. */
export const mockTreatmentOptions: TreatmentOption[] = [
  {
    id: "tx-1",
    name: "Optimize Glycemic Control",
    category: "Metabolic Management",
    description:
      "Consider intensifying lifestyle interventions and reviewing medication adherence. Recommend repeat fasting glucose and HbA1c in 3 months; consider starting metformin if not contraindicated.",
  },
  {
    id: "tx-2",
    name: "Initiate Statin Therapy",
    category: "Cardiovascular Risk Reduction",
    description:
      "Given elevated LDL levels, evaluate ASCVD risk and discuss initiating moderate-intensity statin therapy. Counsel on diet, exercise, and follow-up lipid panel in 6–12 weeks.",
  },
  {
    id: "tx-3",
    name: "Lifestyle Optimization & Vitamin D Repletion",
    category: "Preventive Care",
    description:
      "Recommend lifestyle modification for weight management and, if Vitamin D is low, consider supplementation per local guidelines. Recheck level after 8–12 weeks.",
  },
  {
    id: "tx-4",
    name: "Repeat Testing and Specialist Referral",
    category: "Follow-up",
    description:
      "If results persist or patient is symptomatic, repeat labs to confirm and consider referral to endocrinology for further evaluation and treatment planning.",
  },
];
