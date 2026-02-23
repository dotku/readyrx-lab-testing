import * as path from "path";
import * as admin from "firebase-admin";
import type { Firestore } from "firebase-admin/firestore";
import type { IStore, ListOrdersFilters, ListResultsFilters } from "./types";
import type {
  Patient,
  Lab,
  Biomarker,
  LabTest,
  LabOrder,
  LabResult,
  TreatmentOption,
} from "../types/lab";

const COLLECTIONS = {
  patients: "patients",
  labs: "labs",
  biomarkers: "biomarkers",
  labTests: "labTests",
  labOrders: "labOrders",
  labResults: "labResults",
  treatmentOptions: "treatmentOptions",
} as const;

let db: Firestore | null = null;

function initFirebase(): void {
  if (admin.apps.length > 0) return;
  const json = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (json) {
    admin.initializeApp({ credential: admin.credential.cert(JSON.parse(json)) });
  } else {
    const credPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;
    if (credPath) {
      const resolved =
        path.isAbsolute(credPath) || credPath.startsWith("file:")
          ? credPath
          : path.resolve(process.cwd(), credPath);
      process.env.GOOGLE_APPLICATION_CREDENTIALS = resolved;
    }
    admin.initializeApp({ credential: admin.credential.applicationDefault() });
  }
}

export function getDb(): Firestore {
  if (!db) {
    initFirebase();
    db = admin.firestore();
  }
  return db;
}

export function stripUndefined<T extends Record<string, unknown>>(
  obj: T
): Partial<T> {
  return Object.fromEntries(
    Object.entries(obj).filter(([, v]) => v !== undefined)
  ) as Partial<T>;
}

async function seedIfEmpty(): Promise<void> {
  const firestore = getDb();
  const patientsSnap = await firestore
    .collection(COLLECTIONS.patients)
    .limit(1)
    .get();
  if (!patientsSnap.empty) return;
  await seedFirestore(false);
}

export async function seedFirestore(force: boolean): Promise<void> {
  const firestore = getDb();
  if (!force) {
    const patientsSnap = await firestore
      .collection(COLLECTIONS.patients)
      .limit(1)
      .get();
    if (!patientsSnap.empty) return;
  }

  const now = new Date().toISOString();

  const patient: Patient = {
    id: "patient-001",
    firstName: "Jane",
    lastName: "Doe",
    dateOfBirth: "1985-03-15",
    mrn: "MRN001",
    createdAt: now,
  };
  await firestore.collection(COLLECTIONS.patients).doc(patient.id).set(patient);

  const labs: Lab[] = [
    {
      id: "lab-quest",
      name: "Quest Diagnostics",
      code: "QUEST",
      integrationType: "HL7",
      createdAt: now,
    },
    {
      id: "lab-labcorp",
      name: "LabCorp",
      code: "LABCORP",
      integrationType: "FHIR",
      createdAt: now,
    },
  ];
  for (const lab of labs) {
    await firestore.collection(COLLECTIONS.labs).doc(lab.id).set(lab);
  }

  const biomarkers: Biomarker[] = [
    { id: "bio-hemoglobin", name: "Hemoglobin", code: "718-7", unit: "g/dL", referenceRange: { low: 12, high: 16 }, createdAt: now },
    { id: "bio-glucose", name: "Glucose", code: "2345-7", unit: "mg/dL", referenceRange: { low: 70, high: 100 }, createdAt: now },
    { id: "bio-ldl", name: "LDL Cholesterol", code: "2086-4", unit: "mg/dL", referenceRange: { low: 0, high: 100 }, createdAt: now },
    { id: "bio-hdl", name: "HDL Cholesterol", code: "2085-6", unit: "mg/dL", createdAt: now },
    { id: "bio-triglycerides", name: "Triglycerides", code: "2571-8", unit: "mg/dL", createdAt: now },
    { id: "bio-vitamin-d", name: "Vitamin D", code: "14635-7", unit: "ng/mL", createdAt: now },
  ];
  for (const b of biomarkers) {
    await firestore.collection(COLLECTIONS.biomarkers).doc(b.id).set(b);
  }

  const labTest: LabTest = {
    id: "test-cmp",
    name: "Comprehensive Metabolic Panel",
    code: "CMP",
    biomarkerIds: [
      "bio-hemoglobin",
      "bio-glucose",
      "bio-ldl",
      "bio-hdl",
      "bio-triglycerides",
    ],
    labId: "lab-quest",
    createdAt: now,
  };
  await firestore.collection(COLLECTIONS.labTests).doc(labTest.id).set(labTest);

  const orderIds = ["order-1", "order-2", "order-3", "order-4"];
  const sentAt = now;
  for (let i = 0; i < 4; i++) {
    const order: LabOrder = {
      id: orderIds[i],
      patientId: "patient-001",
      labId: i % 2 === 0 ? "lab-quest" : "lab-labcorp",
      testIds: ["test-cmp"],
      status: "completed",
      accessionNumber: `ACC${1000 + i}`,
      createdAt: now,
      updatedAt: now,
      sentAt,
    };
    await firestore
      .collection(COLLECTIONS.labOrders)
      .doc(order.id)
      .set(stripUndefined(order as unknown as Record<string, unknown>));
  }

  // Seed multiple results over time so biomarker trend charts show a line (mock data in Firestore)
  function dateDaysAgo(days: number): string {
    const d = new Date();
    d.setDate(d.getDate() - days);
    return d.toISOString();
  }
  const resultRows: Array<{ daysAgo: number; values: LabResult["values"] }> = [
    { daysAgo: 150, values: [{ biomarkerId: "bio-hemoglobin", value: 13.1, unit: "g/dL" }, { biomarkerId: "bio-glucose", value: 108, unit: "mg/dL" }, { biomarkerId: "bio-ldl", value: 118, unit: "mg/dL" }, { biomarkerId: "bio-hdl", value: 48, unit: "mg/dL" }, { biomarkerId: "bio-triglycerides", value: 145, unit: "mg/dL" }] },
    { daysAgo: 120, values: [{ biomarkerId: "bio-hemoglobin", value: 13.5, unit: "g/dL" }, { biomarkerId: "bio-glucose", value: 102, unit: "mg/dL" }, { biomarkerId: "bio-ldl", value: 112, unit: "mg/dL" }, { biomarkerId: "bio-hdl", value: 51, unit: "mg/dL" }, { biomarkerId: "bio-triglycerides", value: 135, unit: "mg/dL" }] },
    { daysAgo: 90, values: [{ biomarkerId: "bio-hemoglobin", value: 13.8, unit: "g/dL" }, { biomarkerId: "bio-glucose", value: 98, unit: "mg/dL" }, { biomarkerId: "bio-ldl", value: 105, unit: "mg/dL" }, { biomarkerId: "bio-hdl", value: 53, unit: "mg/dL" }, { biomarkerId: "bio-triglycerides", value: 128, unit: "mg/dL" }] },
    { daysAgo: 60, values: [{ biomarkerId: "bio-hemoglobin", value: 14.0, unit: "g/dL" }, { biomarkerId: "bio-glucose", value: 96, unit: "mg/dL" }, { biomarkerId: "bio-ldl", value: 102, unit: "mg/dL" }, { biomarkerId: "bio-hdl", value: 54, unit: "mg/dL" }, { biomarkerId: "bio-triglycerides", value: 122, unit: "mg/dL" }] },
    { daysAgo: 30, values: [{ biomarkerId: "bio-hemoglobin", value: 14.1, unit: "g/dL" }, { biomarkerId: "bio-glucose", value: 94, unit: "mg/dL" }, { biomarkerId: "bio-ldl", value: 100, unit: "mg/dL" }, { biomarkerId: "bio-hdl", value: 55, unit: "mg/dL" }, { biomarkerId: "bio-triglycerides", value: 118, unit: "mg/dL" }] },
    { daysAgo: 0, values: [{ biomarkerId: "bio-hemoglobin", value: 14.2, unit: "g/dL" }, { biomarkerId: "bio-glucose", value: 95, unit: "mg/dL" }, { biomarkerId: "bio-ldl", value: 100, unit: "mg/dL" }, { biomarkerId: "bio-hdl", value: 55, unit: "mg/dL" }, { biomarkerId: "bio-triglycerides", value: 120, unit: "mg/dL" }] },
  ];
  for (let i = 0; i < resultRows.length; i++) {
    const row = resultRows[i];
    const reportedAt = dateDaysAgo(row.daysAgo);
    const result: LabResult = {
      id: `result-${i + 1}`,
      labOrderId: orderIds[0],
      patientId: "patient-001",
      labId: "lab-quest",
      testId: "test-cmp",
      values: row.values,
      reportedAt,
      receivedAt: reportedAt,
      createdAt: reportedAt,
    };
    await firestore.collection(COLLECTIONS.labResults).doc(result.id).set(result);
  }

  const treatmentOptions: TreatmentOption[] = [
    { id: "tx-1", name: "Option A", description: "First option", category: "Category1" },
    { id: "tx-2", name: "Option B", description: "Second option", category: "Category1" },
    { id: "tx-3", name: "Option C", description: "Third option", category: "Category2" },
    { id: "tx-4", name: "Option D", description: "Fourth option", category: "Category2" },
  ];
  for (const t of treatmentOptions) {
    await firestore.collection(COLLECTIONS.treatmentOptions).doc(t.id).set(t);
  }
}

function docTo<T>(data: Record<string, unknown> | undefined): T | null {
  if (!data) return null;
  return { ...data } as T;
}

export function getFirestoreStore(): IStore {
  const firestore = getDb();

  const seedOnce = (async () => {
    await seedIfEmpty();
  })();

  const store: IStore = {
    async getPatient(id) {
      await seedOnce;
      const snap = await firestore.collection(COLLECTIONS.patients).doc(id).get();
      return docTo<Patient>(snap.data());
    },
    async setPatient(patient) {
      await firestore.collection(COLLECTIONS.patients).doc(patient.id).set(patient);
    },

    async getLab(id) {
      await seedOnce;
      const snap = await firestore.collection(COLLECTIONS.labs).doc(id).get();
      return docTo<Lab>(snap.data());
    },
    async setLab(lab) {
      await firestore.collection(COLLECTIONS.labs).doc(lab.id).set(lab);
    },
    async listLabs() {
      await seedOnce;
      const snap = await firestore.collection(COLLECTIONS.labs).get();
      return snap.docs.map((d) => d.data() as Lab);
    },
    async deleteLab(id: string) {
      const ref = firestore.collection(COLLECTIONS.labs).doc(id);
      const snap = await ref.get();
      if (!snap.exists) return false;
      await ref.delete();
      return true;
    },

    async getBiomarker(id) {
      await seedOnce;
      const snap = await firestore.collection(COLLECTIONS.biomarkers).doc(id).get();
      return docTo<Biomarker>(snap.data());
    },
    async getBiomarkers() {
      await seedOnce;
      const snap = await firestore.collection(COLLECTIONS.biomarkers).get();
      return snap.docs.map((d) => d.data() as Biomarker);
    },
    async setBiomarker(biomarker) {
      await firestore.collection(COLLECTIONS.biomarkers).doc(biomarker.id).set(biomarker);
    },
    async deleteBiomarker(id: string) {
      const ref = firestore.collection(COLLECTIONS.biomarkers).doc(id);
      const snap = await ref.get();
      if (!snap.exists) return false;
      await ref.delete();
      return true;
    },

    async getLabTest(id) {
      await seedOnce;
      const snap = await firestore.collection(COLLECTIONS.labTests).doc(id).get();
      return docTo<LabTest>(snap.data());
    },
    async setLabTest(test) {
      await firestore.collection(COLLECTIONS.labTests).doc(test.id).set(test);
    },
    async listLabTests() {
      await seedOnce;
      const snap = await firestore.collection(COLLECTIONS.labTests).get();
      return snap.docs.map((d) => d.data() as LabTest);
    },
    async deleteLabTest(id: string) {
      const ref = firestore.collection(COLLECTIONS.labTests).doc(id);
      const snap = await ref.get();
      if (!snap.exists) return false;
      await ref.delete();
      return true;
    },

    async getTreatmentOption(id) {
      await seedOnce;
      const snap = await firestore.collection(COLLECTIONS.treatmentOptions).doc(id).get();
      return docTo<TreatmentOption>(snap.data());
    },
    async setTreatmentOption(t) {
      await firestore.collection(COLLECTIONS.treatmentOptions).doc(t.id).set(t);
    },
    async listTreatmentOptions() {
      await seedOnce;
      const snap = await firestore.collection(COLLECTIONS.treatmentOptions).get();
      return snap.docs.map((d) => d.data() as TreatmentOption);
    },
    async deleteTreatmentOption(id: string) {
      const ref = firestore.collection(COLLECTIONS.treatmentOptions).doc(id);
      const snap = await ref.get();
      if (!snap.exists) return false;
      await ref.delete();
      return true;
    },

    async setOrder(order) {
      const clean = stripUndefined(order as unknown as Record<string, unknown>);
      await firestore.collection(COLLECTIONS.labOrders).doc(order.id).set(clean);
    },
    async getOrder(id) {
      await seedOnce;
      const snap = await firestore.collection(COLLECTIONS.labOrders).doc(id).get();
      return docTo<LabOrder>(snap.data());
    },
    async listOrders(limit = 200) {
      await seedOnce;
      const snap = await firestore
        .collection(COLLECTIONS.labOrders)
        .orderBy("createdAt", "desc")
        .limit(limit)
        .get();
      return snap.docs.map((d) => d.data() as LabOrder);
    },
    async listOrdersByPatient(filters: ListOrdersFilters) {
      await seedOnce;
      const limit = filters.limit ?? 50;
      const q = firestore
        .collection(COLLECTIONS.labOrders)
        .where("patientId", "==", filters.patientId);
      const snap = await q.get();
      let orders = snap.docs.map((d) => d.data() as LabOrder);
      orders.sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
      if (filters.status) {
        orders = orders.filter((o) => o.status === filters.status);
      }
      return orders.slice(0, limit);
    },
    async updateOrder(id, patch) {
      const ref = firestore.collection(COLLECTIONS.labOrders).doc(id);
      const updatedAt = new Date().toISOString();
      await ref.update({ ...stripUndefined(patch as unknown as Record<string, unknown>), updatedAt });
      const snap = await ref.get();
      return docTo<LabOrder>(snap.data()) ?? null;
    },
    async deleteOrder(id) {
      const ref = firestore.collection(COLLECTIONS.labOrders).doc(id);
      const snap = await ref.get();
      if (!snap.exists) return false;
      await ref.delete();
      return true;
    },

    async setResult(result) {
      await firestore.collection(COLLECTIONS.labResults).doc(result.id).set(result);
    },
    async getResult(id) {
      await seedOnce;
      const snap = await firestore.collection(COLLECTIONS.labResults).doc(id).get();
      return docTo<LabResult>(snap.data());
    },
    async listResults(limit = 200) {
      await seedOnce;
      const snap = await firestore
        .collection(COLLECTIONS.labResults)
        .orderBy("reportedAt", "desc")
        .limit(limit)
        .get();
      return snap.docs.map((d) => d.data() as LabResult);
    },
    async listResultsByPatient(filters: ListResultsFilters) {
      await seedOnce;
      const limit = filters.limit ?? 50;
      const q = firestore
        .collection(COLLECTIONS.labResults)
        .where("patientId", "==", filters.patientId);
      const snap = await q.get();
      let results = snap.docs.map((d) => d.data() as LabResult);
      results.sort(
        (a, b) =>
          new Date(b.reportedAt || 0).getTime() - new Date(a.reportedAt || 0).getTime()
      );
      if (filters.from) {
        const fromMs = new Date(filters.from).getTime();
        results = results.filter((r) => new Date(r.reportedAt || 0).getTime() >= fromMs);
      }
      if (filters.to) {
        const toMs = new Date(filters.to).getTime();
        results = results.filter((r) => new Date(r.reportedAt || 0).getTime() <= toMs);
      }
      if (filters.biomarkerId) {
        results = results.filter((r) =>
          r.values.some((v) => v.biomarkerId === filters.biomarkerId)
        );
      }
      return results.slice(0, limit);
    },
    async deleteResult(id: string) {
      const ref = firestore.collection(COLLECTIONS.labResults).doc(id);
      const snap = await ref.get();
      if (!snap.exists) return false;
      await ref.delete();
      return true;
    },

    async hasPatient(id) {
      const p = await store.getPatient(id);
      return p !== null;
    },
    async getLabsFirstId() {
      const labs = await store.listLabs();
      return labs.length > 0 ? labs[0].id : null;
    },
  };

  return store;
}
