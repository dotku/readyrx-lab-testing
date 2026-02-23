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
    { id: "bio-hemoglobin", name: "Hemoglobin", code: "718-7", unit: "g/dL", createdAt: now },
    { id: "bio-glucose", name: "Glucose", code: "2345-7", unit: "mg/dL", createdAt: now },
    { id: "bio-ldl", name: "LDL Cholesterol", code: "2086-4", unit: "mg/dL", createdAt: now },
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

  const resultIds = ["result-1", "result-2", "result-3", "result-4"];
  const valueTemplate: LabResult["values"] = [
    { biomarkerId: "bio-hemoglobin", value: 14.2, unit: "g/dL" },
    { biomarkerId: "bio-glucose", value: 95, unit: "mg/dL" },
    { biomarkerId: "bio-ldl", value: 100, unit: "mg/dL" },
    { biomarkerId: "bio-hdl", value: 55, unit: "mg/dL" },
    { biomarkerId: "bio-triglycerides", value: 120, unit: "mg/dL" },
  ];
  for (let i = 0; i < 4; i++) {
    const result: LabResult = {
      id: resultIds[i],
      labOrderId: orderIds[i],
      patientId: "patient-001",
      labId: i % 2 === 0 ? "lab-quest" : "lab-labcorp",
      testId: "test-cmp",
      values: valueTemplate,
      reportedAt: now,
      receivedAt: now,
      createdAt: now,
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

    async setResult(result) {
      await firestore.collection(COLLECTIONS.labResults).doc(result.id).set(result);
    },
    async getResult(id) {
      await seedOnce;
      const snap = await firestore.collection(COLLECTIONS.labResults).doc(id).get();
      return docTo<LabResult>(snap.data());
    },
    async listResultsByPatient(filters: ListResultsFilters) {
      await seedOnce;
      const limit = filters.limit ?? 50;
      let q = firestore
        .collection(COLLECTIONS.labResults)
        .where("patientId", "==", filters.patientId)
        .orderBy("reportedAt", "desc")
        .limit(limit);
      if (filters.from) {
        q = q.where("reportedAt", ">=", filters.from);
      }
      if (filters.to) {
        q = q.where("reportedAt", "<=", filters.to);
      }
      const snap = await q.get();
      let results = snap.docs.map((d) => d.data() as LabResult);
      if (filters.biomarkerId) {
        results = results.filter((r) =>
          r.values.some((v) => v.biomarkerId === filters.biomarkerId)
        );
      }
      return results;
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
