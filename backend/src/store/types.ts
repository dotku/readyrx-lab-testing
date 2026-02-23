import type {
  Patient,
  Lab,
  Biomarker,
  LabTest,
  LabOrder,
  LabResult,
  TreatmentOption,
} from "../types/lab";

export interface ListOrdersFilters {
  patientId: string;
  status?: string;
  limit?: number;
}

export interface ListResultsFilters {
  patientId: string;
  biomarkerId?: string;
  from?: string;
  to?: string;
  limit?: number;
}

export interface IStore {
  getPatient(id: string): Promise<Patient | null>;
  setPatient(patient: Patient): Promise<void>;

  getLab(id: string): Promise<Lab | null>;
  setLab(lab: Lab): Promise<void>;
  listLabs(): Promise<Lab[]>;
  deleteLab(id: string): Promise<boolean>;

  getBiomarker(id: string): Promise<Biomarker | null>;
  getBiomarkers(): Promise<Biomarker[]>;
  setBiomarker(biomarker: Biomarker): Promise<void>;
  deleteBiomarker(id: string): Promise<boolean>;

  getLabTest(id: string): Promise<LabTest | null>;
  setLabTest(test: LabTest): Promise<void>;
  listLabTests(): Promise<LabTest[]>;
  deleteLabTest(id: string): Promise<boolean>;

  getTreatmentOption(id: string): Promise<TreatmentOption | null>;
  setTreatmentOption(t: TreatmentOption): Promise<void>;
  listTreatmentOptions(): Promise<TreatmentOption[]>;
  deleteTreatmentOption(id: string): Promise<boolean>;

  setOrder(order: LabOrder): Promise<void>;
  getOrder(id: string): Promise<LabOrder | null>;
  listOrders(limit?: number): Promise<LabOrder[]>;
  listOrdersByPatient(filters: ListOrdersFilters): Promise<LabOrder[]>;
  updateOrder(id: string, patch: Partial<LabOrder>): Promise<LabOrder | null>;
  deleteOrder(id: string): Promise<boolean>;

  setResult(result: LabResult): Promise<void>;
  getResult(id: string): Promise<LabResult | null>;
  listResults(limit?: number): Promise<LabResult[]>;
  listResultsByPatient(filters: ListResultsFilters): Promise<LabResult[]>;
  deleteResult(id: string): Promise<boolean>;

  hasPatient(id: string): Promise<boolean>;
  getLabsFirstId(): Promise<string | null>;
}
