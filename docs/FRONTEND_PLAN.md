# Frontend Plan: ReadyRX Patient Dashboard + Admin (React)

This document describes the frontend so you can reproduce it in **another project using React** (not Next.js). All features must work the same: patient dashboard (lab orders, recent results, biomarker trend charts), admin panel (CRUD for labs, biomarkers, lab tests, treatment options; orders list with status update), and API client talking to the backend.

---

## 1. Purpose & scope

| Area | Description |
|------|-------------|
| **Patient dashboard** | Single default patient (e.g. `patient-001`). Load patient, orders, results, labs, biomarkers, lab tests, treatment options from API. Show: Lab Orders (create order + list), Recent Lab Results, one Biomarker Trend chart per biomarker that has result data. Optional: AI Treatment Suggestion block. |
| **Admin panel** | Sidebar layout; pages: Labs, Biomarkers, Lab tests, Treatment options, Orders. Each reference page: table above, Create/Edit form below; Orders: table with status dropdown to PATCH. |
| **API client** | One base URL (env or default `http://localhost:4000`); all fetch calls use it. Defensive handling: treat list responses as arrays (fallback to `[]`) so `.find`/`.map` never run on non-array. |

---

## 2. Tech stack (React version)

| Choice | Option |
|--------|--------|
| Framework | **React** (no Next.js) |
| Build | **Vite** (recommended) or Create React App |
| Routing | **React Router** (e.g. `react-router-dom` v6: `BrowserRouter`, `Routes`, `Route`, `Link`, `useNavigate`) |
| Styling | **Tailwind CSS** |
| Charts | **Recharts** (LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine) |
| Language | TypeScript |

**Dependencies:** `react`, `react-dom`, `react-router-dom`, `recharts`. Dev: `@vitejs/plugin-react` (or CRA), `typescript`, `tailwindcss`, `@types/react`, `@types/react-dom`, etc.

---

## 3. Environment variable (API base URL)

- **Vite:** use `import.meta.env.VITE_API_URL` (must be prefixed with `VITE_` to be exposed to client).
- **Create React App:** use `process.env.REACT_APP_API_URL`.

**Behavior:** If the env variable is set, use it (trim trailing slash). Otherwise default to `http://localhost:4000`. All API requests use this base (e.g. `${baseUrl}/patients/${id}`). No `/api` prefix in paths; backend is at root.

**Example .env (Vite):** `VITE_API_URL=http://localhost:4000`

---

## 4. Route map (React Router)

| Path | Page | Description |
|------|------|-------------|
| `/` | Dashboard | Patient dashboard: header (title + Admin link), LabOrdersSection, RecentLabResults, one BiomarkerTrendChart per biomarker with data, optional AITreatmentSuggestion. |
| `/admin` | Redirect | Redirect to `/admin/labs`. |
| `/admin/labs` | Admin Labs | Table of labs; below: Create/Edit form (id, name, code, integrationType). |
| `/admin/biomarkers` | Admin Biomarkers | Table of biomarkers; below: form (id, name, code, unit, ref low/high, referenceRangeText). |
| `/admin/lab-tests` | Admin Lab tests | Table of lab tests; below: form (id, name, code, lab dropdown, biomarker checkboxes). |
| `/admin/treatment-options` | Admin Treatment options | Table of treatment options; below: form (id, name, category, description). |
| `/admin/orders` | Admin Orders | Table of orders; each row has status dropdown that PATCHes the order. |

**Admin layout:** Routes under `/admin` (e.g. `/admin/*`) render a layout with a sidebar (links to Labs, Biomarkers, Lab tests, Treatment options, Orders, and “← Dashboard” to `/`) and an outlet for the child route (e.g. `Outlet` from React Router).

---

## 5. Data types (TypeScript)

Align with backend. File: `src/types/lab.ts` (or equivalent).

```ts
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

export interface LabOrder {
  id: string;
  patientId: string;
  labId: string;
  testIds: string[];
  status: "pending" | "sent" | "in_progress" | "completed" | "cancelled";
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
```

---

## 6. API client (functions and base URL)

**Base URL helper:**  
- If using Vite: `const url = import.meta.env.VITE_API_URL;`  
- If using CRA: `const url = process.env.REACT_APP_API_URL;`  
- If no url: `return "http://localhost:4000";`  
- Else: `return url.replace(/\/$/, "");`

**Patient & results:**  
- `fetchPatient(patientId)` → GET `/patients/${patientId}` → Patient \| null  
- `fetchBiomarkerHistory(patientId)` → GET `/patients/${patientId}/biomarker-history` → LabResult[]  
- `fetchOrders(patientId)` → GET `/orders?patientId=...` → LabOrder[]  
- `fetchAllOrders(limit?)` → GET `/orders?limit=...` → LabOrder[]  
- `patchOrder(orderId, { status?, accessionNumber?, sentAt? })` → PATCH `/orders/${orderId}` → LabOrder \| null  
- `createOrder({ patientId, labId, testIds, orderingProviderId? })` → POST `/orders` → LabOrder \| null  

**Reference (read):**  
- `fetchLabs()`, `fetchBiomarkers()`, `fetchLabTests()`, `fetchTreatmentOptions()` → GET list → array (or [] on non-ok).

**Reference (admin CRUD):**  
- Labs: `getLab(id)`, `createLab(lab)`, `updateLab(id, patch)`  
- Biomarkers: `getBiomarker(id)`, `createBiomarker(b)`, `updateBiomarker(id, patch)`  
- Lab tests: `getLabTest(id)`, `createLabTest(t)`, `updateLabTest(id, patch)`  
- Treatment options: `getTreatmentOption(id)`, `createTreatmentOption(t)`, `updateTreatmentOption(id, patch)`  

All list/get functions: on `!res.ok` return `[]` or `null`; parse JSON otherwise. Use `cursor-pointer` on interactive elements where applicable.

---

## 7. Helper: getTrendFromResults

**Signature:** `getTrendFromResults(results: LabResult[], biomarkerId: string): BiomarkerTrendPoint[]`

**Behavior:** For each `result` in `results`, find `result.values` entry where `biomarkerId` matches. For each match push `{ date: result.reportedAt.slice(0, 10), value: v.value, unit: v.unit, resultId: result.id }`. Sort by `date` ascending (by Date getTime). Return the sorted array. Used to build trend data for BiomarkerTrendChart.

---

## 8. Dashboard page (behavior)

- **Default patient ID:** e.g. `patient-001`.
- **On mount:** Call in parallel: fetchPatient, fetchBiomarkerHistory, fetchOrders, fetchLabs, fetchBiomarkers, fetchLabTests, fetchTreatmentOptions. Set state for each; normalize list responses with `Array.isArray(x) ? x : []`.
- **Loading:** Show skeleton (header + placeholder blocks).
- **Error:** Show error message and hint to set API URL and run backend.
- **Success:**  
  - Compute `sortedResults = [...results].sort(by reportedAt desc)`.  
  - Compute which biomarkers have at least one value in `results`: collect all `result.values[].biomarkerId` into a Set; filter `biomarkers` to those with id in Set → `biomarkersToChart`.  
  - Render: header (title, welcome text, link “Admin” to `/admin`), then LabOrdersSection, RecentLabResults, then for each `biomarkersToChart` one BiomarkerTrendChart with `data={getTrendFromResults(results, bio.id)}`. Optionally render AITreatmentSuggestion with treatmentOptions and a disclaimer string.
- **LabOrdersSection** receives `onOrdersChange` callback: when user creates an order successfully, call it so the parent refetches orders (e.g. `fetchOrders(patientId)` and set state).

---

## 9. Dashboard components (props and behavior)

### LabOrdersSection

**Props:** `patientId`, `orders`, `labs`, `labTests`, `onOrdersChange` (callback, no args).

**Behavior:**  
- Defensive: `labsList = Array.isArray(labs) ? labs : []`; use `labsList` for lab lookup and lab dropdown. `getLabById(labsList, id)` only if array.  
- State: `labId` (initial: first lab’s id or ""), `testIds` (array, initial e.g. `["test-cmp"]`), `submitting`, `error`.  
- `testsForLab = labTests.filter(t => t.labId === labId || !t.labId)`; if empty, show all labTests in checklist.  
- Form: Lab dropdown, Tests (checkboxes per test), Submit. On submit: `createOrder({ patientId, labId, testIds: testIds.length ? testIds : ["test-cmp"] })`; on success call `onOrdersChange()` and reset testIds.  
- List: sort orders by createdAt desc; for each order show lab name (via getLabById), date, status badge. Use `cursor-pointer` on buttons/selects/checkboxes.

### RecentLabResults

**Props:** `results`, `labs`, `biomarkers`, `maxResults?` (default 5).

**Behavior:**  
- `labsList = Array.isArray(labs) ? labs : []`, `biomarkersList = Array.isArray(biomarkers) ? biomarkers : []`.  
- `displayed = results.slice(0, maxResults)`. For each result: show lab name (getLabById), reportedAt date; list each `result.values` with biomarker name (getBiomarkerById), value + unit, interpretation badge (hide if normal), optional “Ref: …” from referenceRange or biomarker.referenceRangeText. Use defensive getters so `.find` is never on non-array.

### BiomarkerTrendChart

**Props:** `biomarkerId`, `data` (BiomarkerTrendPoint[]), `biomarkers`.

**Behavior:**  
- Find biomarker by id in `biomarkers`. If no biomarker or `data.length === 0`, render “No trend data available”.  
- Else: chart with `chartData = data.map(p => ({ ...p, displayDate: formatDate(p.date) }))`. Recharts: LineChart, XAxis (displayDate), YAxis (domain from data + optional ref high/low), ReferenceLine for ref high/low, Line dataKey="value", Tooltip. Show biomarker name and referenceRangeText above chart. Use `cursor-pointer` where relevant.

### AITreatmentSuggestion (optional)

**Props:** `suggestions` (TreatmentOption[]), `disclaimer` (string).

**Behavior:** Section title “Potential treatment options (AI-generated)”; list each option (name, category, description); then disclaimer block. No API call; data comes from parent.

---

## 10. Admin layout

- Sidebar (fixed width): title “Manage data”; nav links: Labs → `/admin/labs`, Biomarkers → `/admin/biomarkers`, Lab tests → `/admin/lab-tests`, Treatment options → `/admin/treatment-options`, Orders → `/admin/orders`, “← Dashboard” → `/`. All links use `cursor-pointer`.  
- Main area: render child route (e.g. `<Outlet />` in React Router).  
- Use same Tailwind patterns (border, bg, text colors) for consistency.

---

## 11. Admin pages (pattern)

**Common pattern for Labs, Biomarkers, Lab tests, Treatment options:**  
- State: `list`, `loading`, `editingId` (string | null), `form` (object for the entity).  
- On mount: fetch list (e.g. fetchLabs), set list and loading.  
- “Edit” on row: fetch one by id (e.g. getLab(id)), set form and editingId.  
- Form submit: if editingId then update (e.g. updateLab(id, payload)), else create (e.g. createLab(payload)); on success reload list and clearForm().  
- Clear form: reset form to empty/default, set editingId to null.  
- **Layout:** Table first (with Loading… or rows); below table a “Create / Edit” heading and the form. ID field disabled when editing. Buttons: Submit (Create/Update), Cancel (only when editing). Use `cursor-pointer` on buttons and links.

**Labs form fields:** id, name, code, integrationType (select HL7/FHIR).  
**Biomarkers:** id, name, code, unit, referenceRange low/high (numbers), referenceRangeText.  
**Lab tests:** id, name, code, labId (select from fetched labs), biomarkerIds (checkboxes from fetched biomarkers).  
**Treatment options:** id, name, category, description (textarea).

**Orders page:** No create form. Fetch list with fetchAllOrders(). Table: id, patientId, labId, testIds (joined), status (select), createdAt. On status change call patchOrder(id, { status }) and refetch list. Normalize list with `Array.isArray(data) ? data : []`. Use `cursor-pointer` on select.

---

## 12. Defensive coding (arrays)

Whenever the UI receives lists from API (labs, biomarkers, orders, results, labTests, treatmentOptions), ensure you never call `.find`, `.map`, or `.filter` on a non-array (e.g. if the API returns an error body). Pattern: `const list = Array.isArray(apiResponse) ? apiResponse : [];` and use `list` in components. Same for passing props: components that receive `labs` or `biomarkers` can defensively do `const labsList = Array.isArray(labs) ? labs : [];` and use `labsList` for lookups and iteration.

---

## 13. File structure (React)

```
frontend/
├── index.html          # Vite entry
├── package.json
├── vite.config.ts      # or config for CRA
├── tsconfig.json
├── tailwind.config.js
├── .env.example        # VITE_API_URL=http://localhost:4000
├── src/
│   ├── main.tsx        # ReactDOM.createRoot, BrowserRouter, App
│   ├── App.tsx         # Routes: /, /admin, /admin/labs, etc.; Admin layout with Outlet
│   ├── types/
│   │   └── lab.ts
│   ├── lib/
│   │   └── api.ts      # getBaseUrl + all fetch functions
│   ├── data/
│   │   └── trendHelpers.ts  # getTrendFromResults (no mock data needed)
│   ├── components/
│   │   └── dashboard/
│   │       ├── LabOrdersSection.tsx
│   │       ├── RecentLabResults.tsx
│   │       ├── BiomarkerTrendChart.tsx
│   │       └── AITreatmentSuggestion.tsx
│   ├── pages/
│   │   ├── DashboardPage.tsx
│   │   ├── admin/
│   │   │   ├── AdminLayout.tsx
│   │   │   ├── AdminLabsPage.tsx
│   │   │   ├── AdminBiomarkersPage.tsx
│   │   │   ├── AdminLabTestsPage.tsx
│   │   │   ├── AdminTreatmentOptionsPage.tsx
│   │   │   └── AdminOrdersPage.tsx
│   │   └── ...
│   └── index.css       # Tailwind directives
```

Use `Link` and `useNavigate` from `react-router-dom`; for redirect from `/admin` use `<Navigate to="/admin/labs" replace />` or equivalent.

---

## 14. Success criteria (reproduction checklist)

- [ ] React app (Vite or CRA) with React Router; routes match section 4.
- [ ] Env: API base URL configurable (VITE_API_URL or REACT_APP_API_URL), default http://localhost:4000.
- [ ] Types and API client match sections 5 and 6; getTrendFromResults implemented.
- [ ] Dashboard: loads all data in parallel; shows loading/error states; LabOrdersSection (create order, list orders), RecentLabResults, one BiomarkerTrendChart per biomarker with data; Admin link to /admin.
- [ ] Admin layout: sidebar with links; outlet for child routes; /admin redirects to /admin/labs.
- [ ] Admin CRUD pages: table above, Create/Edit form below; Labs, Biomarkers, Lab tests, Treatment options, Orders (orders: status dropdown only) all functional.
- [ ] All list/array usage defensive (Array.isArray fallback); no .find/.map on non-array.
- [ ] Interactive elements (links, buttons, selects) use cursor-pointer where specified.
- [ ] Styling: Tailwind; layout and patterns consistent with this spec. Recharts used for trend charts only.

Using this plan, you can implement the same frontend in a **React** project (without Next.js); all functions will work the same against the backend described in BACKEND_PLAN.md.
