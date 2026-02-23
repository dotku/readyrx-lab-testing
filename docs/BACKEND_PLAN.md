# Backend Plan: ReadyRX Lab Testing API (Reproduction Spec)

This document describes the **current** Node.js backend so you can reproduce it in another project. It uses **Firestore only** (no in-memory store), Express, TypeScript, and includes lab orders, result ingestion (FHIR), patient biomarker history, reference data CRUD, and HL7/FHIR mapping stubs.

---

## 1. Purpose & scope

| Deliverable | Description |
|-------------|-------------|
| **Data layer** | Firestore as the only store; document collections for patients, labs, biomarkers, labTests, labOrders, labResults, treatmentOptions. |
| **API** | Health check; lab orders (create, get, list all / by patient, PATCH, send-to-lab); result ingest (FHIR); patient (get, biomarker-history); reference data (labs, biomarkers, lab-tests, treatment-options) with full CRUD. |
| **Stubs** | Map orders to FHIR ServiceRequest and HL7 OML^O21; map FHIR Observation/Bundle to lab results. No real external I/O. |
| **Seed** | Optional seed on first request; standalone `npm run seed` script to populate Firestore. |

---

## 2. Tech stack

| Choice | Option |
|--------|--------|
| Runtime | Node.js |
| Framework | Express |
| Language | TypeScript |
| Database | Firestore (Firebase Admin SDK) |
| Location | `backend/` (sibling to frontend) |

**Dependencies:** `express`, `cors`, `dotenv`, `firebase-admin`.  
**Dev:** `typescript`, `tsx`, `@types/node`, `@types/express`, `@types/cors`, `eslint`.

---

## 3. Environment variables

Create `.env` from `.env.example`:

| Variable | Required | Description |
|----------|----------|-------------|
| `PORT` | No | Server port (default `4000`) |
| `USE_FIRESTORE` | Yes | Must be `true` |
| `GOOGLE_APPLICATION_CREDENTIALS` | Yes* | Path to Firebase service account JSON (e.g. `./firebase-service-account.json`) |
| `FIREBASE_SERVICE_ACCOUNT_JSON` | Yes* | Alternative: full JSON string of service account |
| `FIREBASE_PROJECT_ID` | No | Firebase project ID (optional if in credentials file) |

*One of `GOOGLE_APPLICATION_CREDENTIALS` or `FIREBASE_SERVICE_ACCOUNT_JSON` is required. Do not commit the JSON file; add it to `.gitignore`.

---

## 4. Project structure (actual)

```
backend/
├── package.json
├── tsconfig.json
├── .env.example
├── src/
│   ├── index.ts              # dotenv, start server, optional getStore() on boot
│   ├── app.ts                 # Express app: cors, json, /health, mount routers
│   ├── types/
│   │   └── lab.ts             # All domain types (see below)
│   ├── store/
│   │   ├── types.ts            # IStore, ListOrdersFilters, ListResultsFilters
│   │   ├── index.ts            # getStore(), generateId(), useFirestore()
│   │   └── firestore.ts        # getDb, seedFirestore, stripUndefined, getFirestoreStore
│   ├── services/
│   │   ├── orders.ts           # createOrder, getOrderById, listOrders, listOrdersByPatient, updateOrder, sendOrderToLab
│   │   ├── results.ts          # createResult, getResultById, ingestFhirObservations
│   │   ├── patients.ts         # getPatientById
│   │   ├── biomarkerHistory.ts # getBiomarkerHistory (uses listResultsByPatient)
│   │   └── referenceData.ts    # get/set/list for Lab, Biomarker, LabTest, TreatmentOption
│   ├── routes/
│   │   ├── orders.ts           # POST /, GET /, GET /:orderId, PATCH /:orderId, POST /:orderId/send
│   │   ├── results.ts          # POST /ingest
│   │   ├── patients.ts         # GET /:patientId/biomarker-history, GET /:patientId
│   │   └── reference.ts         # Mounted at / : labs, biomarkers, lab-tests, treatment-options (each: GET list, GET :id, POST, PUT :id)
│   ├── mapping/
│   │   ├── orderToFhir.ts      # mapOrderToFHIRServiceRequest (LabOrder → FhirServiceRequest)
│   │   ├── orderToHl7.ts       # mapOrderToHL7 (LabOrder → Hl7OrderMessage)
│   │   └── fhirToResult.ts     # extractObservations, mapObservationToLabResult (FHIR → LabResult)
│   └── scripts/
│       └── seed.ts             # Standalone: ensureCredentials(), seedFirestore(true)
```

**Scripts in package.json:** `build` (tsc), `start` (node dist/index.js), `dev` (tsx watch src/index.ts), `seed` (tsx src/scripts/seed.ts), `lint`.

---

## 5. Data models (TypeScript)

File: `src/types/lab.ts`. Use these exact shapes for API and Firestore.

```ts
export interface Patient {
  id: string;
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  mrn?: string;
  createdAt: string;
  updatedAt?: string;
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
  createdAt?: string;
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
  | "pending" | "sent" | "in_progress" | "completed" | "cancelled";

export interface LabOrder {
  id: string;
  patientId: string;
  labId: string;
  testIds: string[];
  status: LabOrderStatus;
  accessionNumber?: string;
  orderingProviderId?: string;
  createdAt: string;
  updatedAt: string;
  sentAt?: string;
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
  externalId?: string;
}

export interface TreatmentOption {
  id: string;
  name: string;
  description: string;
  category: string;
}
```

---

## 6. Firestore collections and store interface

**Collection names:** `patients`, `labs`, `biomarkers`, `labTests`, `labOrders`, `labResults`, `treatmentOptions`.

**Important:** Firestore does not allow `undefined` in document data. Before writing any document that may have optional fields (e.g. `LabOrder` with `orderingProviderId?: string`), strip undefined: e.g. `Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined))`. Apply this in `setOrder` (and optionally other setters).

**Store interface** (`store/types.ts`):

- **Patients:** getPatient(id), setPatient(patient)
- **Labs:** getLab(id), setLab(lab), listLabs()
- **Biomarkers:** getBiomarker(id), getBiomarkers(), setBiomarker(biomarker)
- **Lab tests:** getLabTest(id), setLabTest(test), listLabTests()
- **Treatment options:** getTreatmentOption(id), setTreatmentOption(t), listTreatmentOptions()
- **Orders:** setOrder(order) — use stripped object; getOrder(id), listOrders(limit?), listOrdersByPatient(filters), updateOrder(id, patch)
- **Results:** setResult(result), getResult(id), listResultsByPatient(filters)
- **Helpers:** hasPatient(id), getLabsFirstId()

**List filters:**

- `ListOrdersFilters`: patientId (required), status?, limit?
- `ListResultsFilters`: patientId (required), biomarkerId?, from?, to?, limit?

**Query behavior:**

- `listOrders(limit)`: collection `labOrders`, orderBy `createdAt` desc, limit (default 200). (Ensure Firestore index if needed.)
- `listOrdersByPatient(filters)`: where `patientId` == filters.patientId; optional status filter; sort by createdAt desc; slice by limit (default 50).
- `listResultsByPatient(filters)`: where `patientId` == filters.patientId; optional biomarkerId (filter on values array), from/to (reportedAt); sort by reportedAt desc; slice by limit (default 50).

**ID generation:** `generateId(prefix)` → e.g. `order-${Date.now().toString(36)}-${random 7 chars}`. Use for new orders and results.

---

## 7. API routes (exact)

Base URL: `http://localhost:4000` (no `/api` prefix).

### 7.1 Health

| Method | Path | Response |
|--------|------|----------|
| GET | `/health` | 200: `{ status, service, store }`; 503 if getStore() throws |

### 7.2 Orders (mount at `/orders`)

| Method | Path | Body/Query | Behavior |
|--------|------|------------|----------|
| POST | `/orders` | Body: patientId, labId, testIds[], orderingProviderId? | 400 if missing patientId/labId/non-empty testIds. Create order (status pending), return 201 + order. |
| GET | `/orders` | Query: patientId? (optional), status?, limit? | If patientId: listOrdersByPatient. Else: listOrders(limit \|\| 200). 200 + array. |
| GET | `/orders/:orderId` | — | getOrderById; 404 if not found; 200 + order. |
| PATCH | `/orders/:orderId` | Body: status?, accessionNumber?, sentAt? | updateOrder; 200 + updated order. |
| POST | `/orders/:orderId/send` | — | sendOrderToLab: only if status pending; resolve lab integrationType; HL7/FHIR stub; set status sent, sentAt; 200 + { success, order?, payload? } or 400 + error. |

### 7.3 Results (mount at `/results`)

| Method | Path | Body | Behavior |
|--------|------|------|----------|
| POST | `/results/ingest` | FHIR Observation or Bundle | extractObservations; map each to LabResult; createResult for each; 201 + { created: number, results[], errors? }. |

### 7.4 Patients (mount at `/patients`)

| Method | Path | Query | Behavior |
|--------|------|-------|----------|
| GET | `/patients/:patientId/biomarker-history` | biomarkerId?, from?, to?, limit? | getBiomarkerHistory(filters); 200 + LabResult[]. |
| GET | `/patients/:patientId` | — | getPatientById; 404 if not found; 200 + patient. |

**Route order:** Define `/:patientId/biomarker-history` before `/:patientId` so it is matched first.

### 7.5 Reference data (mount at `/`)

All reference routes: validate required fields on POST; on PUT merge req.body with existing, preserve id from URL.

**Labs:** GET `/labs` (list), GET `/labs/:id`, POST `/labs` (body: Lab; createdAt default now), PUT `/labs/:id`.  
**Biomarkers:** GET `/biomarkers`, GET `/biomarkers/:id`, POST `/biomarkers` (id, name, code, unit required), PUT `/biomarkers/:id`.  
**Lab tests:** GET `/lab-tests`, GET `/lab-tests/:id`, POST `/lab-tests` (id, name, code, biomarkerIds[], labId required), PUT `/lab-tests/:id`.  
**Treatment options:** GET `/treatment-options`, GET `/treatment-options/:id`, POST `/treatment-options` (id, name, description, category required), PUT `/treatment-options/:id`.

---

## 8. Services (summary)

- **orders:** createOrder (generateId("order"), setOrder), getOrderById, listOrders, listOrdersByPatient, updateOrder (merge patch, set updatedAt), sendOrderToLab (get lab; if HL7 call mapOrderToHL7, if FHIR mapOrderToFHIRServiceRequest; update status to sent, set sentAt).
- **results:** createResult (generateId("result"), setResult), getResultById, ingestFhirObservations (extractObservations from body; mapObservationToLabResult for each; createResult; return { created, errors }).
- **patients:** getPatientById.
- **biomarkerHistory:** getBiomarkerHistory → store.listResultsByPatient(filters).
- **referenceData:** get/set/list for labs, biomarkers, labTests, treatmentOptions (all delegate to store).

---

## 9. Firestore store implementation notes

- **Initialization:** If `GOOGLE_APPLICATION_CREDENTIALS` is relative, resolve with `path.resolve(process.cwd(), ...)`. Use `admin.credential.applicationDefault()` or, if `FIREBASE_SERVICE_ACCOUNT_JSON` is set, `admin.credential.cert(JSON.parse(...))`. Initialize once; then `admin.firestore()`.
- **Seed:** `seedFirestore(force)`. If !force, run only if patients collection is empty (limit(1).get()). Write one patient, 2 labs, 6 biomarkers, 1 lab test, 4 orders, 4 results, 4 treatment options. Call `seedIfEmpty()` inside getFirestoreStore() before returning the store.
- **setOrder:** Strip undefined from the order object before `collection("labOrders").doc(id).set(clean)`.
- **updateOrder:** `ref.update({ ...patch, updatedAt: new Date().toISOString() })`.
- **listOrders:** `collection("labOrders").orderBy("createdAt", "desc").limit(limit)`.
- **useFirestore():** true only if `USE_FIRESTORE === "true"` and (GOOGLE_APPLICATION_CREDENTIALS or FIREBASE_SERVICE_ACCOUNT_JSON). getStore() throws if !useFirestore().

---

## 10. Seed script

- **Path:** `src/scripts/seed.ts`.
- **Run:** `npm run seed` from backend (uses tsx).
- **Behavior:** Load dotenv; ensure credentials (file exists or FIREBASE_SERVICE_ACCOUNT_JSON set); call `seedFirestore(true)` (always overwrite seed data); exit 0/1.
- **Seed data (conceptual):** 1 patient (patient-001), 2 labs (lab-quest, lab-labcorp), 6 biomarkers (e.g. bio-hemoglobin, bio-glucose, bio-ldl, bio-hdl, bio-triglycerides, bio-vitamin-d), 1 lab test (test-cmp, biomarkerIds including first five, labId lab-quest), 4 orders (order-1..4, patient-001, mixed labs, status completed, sentAt set), 4 results (result-1..4, one per order, values with 5 biomarkers each), 4 treatment options (tx-1..4). Use consistent IDs so references resolve.

---

## 11. FHIR / HL7 mapping (stub)

- **orderToFhir:** LabOrder → FhirServiceRequest (resourceType ServiceRequest, subject Patient/:id, code from first test, status map: pending→draft, sent→active, etc.). No HTTP out.
- **orderToHl7:** LabOrder → { messageType, segments, raw } (MSH, PID, ORC, OBR-style segments). No network send.
- **fhirToResult:** Accept single Observation or Bundle. extractObservations returns Observation[]. For each, mapObservationToLabResult: resolve biomarker by code (LOINC), build LabResultValue; resolve patientId from subject reference (Patient/:id), labId from performer or getLabsFirstId(); set reportedAt from effectiveDateTime/issued, receivedAt/createdAt now; generateId("result"). One Observation → one LabResult (single value in values array). Save via store.setResult.

---

## 12. App mount order

```ts
app.use(cors());
app.use(express.json());
app.get("/health", ...);
app.use("/orders", ordersRouter);
app.use("/results", resultsRouter);
app.use("/patients", patientsRouter);
app.use("/", referenceRouter);   // labs, biomarkers, lab-tests, treatment-options
```

---

## 13. Success criteria (reproduction checklist)

- [ ] All TypeScript types and Firestore collection names match this spec.
- [ ] Store: Firestore only; stripUndefined for orders; listOrders with orderBy createdAt desc; seedIfEmpty on first getStore.
- [ ] Health: GET /health returns 200 when store initializes, 503 otherwise.
- [ ] Orders: POST/GET/GET/:id/PATCH/POST send implemented; GET /orders without patientId returns listOrders(200).
- [ ] Results: POST /results/ingest accepts FHIR Observation or Bundle; creates LabResult per observation.
- [ ] Patients: GET /:id, GET /:id/biomarker-history with filters.
- [ ] Reference: Full CRUD for labs, biomarkers, lab-tests, treatment-options at paths above.
- [ ] Seed script runs with `npm run seed` and populates all collections.
- [ ] HL7/FHIR mapping stubs used by send order and ingest; no real external calls.

Use this document to reproduce the backend in another repo (e.g. with Cursor). Align types and route table with the frontend or any API client that will call this API.
