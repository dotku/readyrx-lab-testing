import { Router, Request, Response } from "express";
import { referenceData } from "../services/referenceData";
import type { Lab, Biomarker, LabTest, TreatmentOption } from "../types/lab";

const router = Router();
const now = () => new Date().toISOString();

// ---- Labs ----
router.get("/labs", async (_req: Request, res: Response) => {
  try {
    const list = await referenceData.listLabs();
    return res.json(list);
  } catch (e) {
    return res.status(500).json({ error: String(e) });
  }
});

router.get("/labs/:id", async (req: Request, res: Response) => {
  const lab = await referenceData.getLab(req.params.id);
  if (!lab) return res.status(404).json({ error: "Lab not found" });
  return res.json(lab);
});

router.post("/labs", async (req: Request, res: Response) => {
  const body = req.body as Lab;
  if (!body.id || !body.name || !body.code || !body.integrationType) {
    return res.status(400).json({ error: "Missing required fields: id, name, code, integrationType" });
  }
  const lab: Lab = {
    ...body,
    createdAt: body.createdAt ?? now(),
  };
  await referenceData.setLab(lab);
  return res.status(201).json(lab);
});

router.put("/labs/:id", async (req: Request, res: Response) => {
  const existing = await referenceData.getLab(req.params.id);
  if (!existing) return res.status(404).json({ error: "Lab not found" });
  const lab: Lab = { ...existing, ...req.body, id: req.params.id };
  await referenceData.setLab(lab);
  return res.json(lab);
});

router.delete("/labs/:id", async (req: Request, res: Response) => {
  const deleted = await referenceData.deleteLab(req.params.id);
  if (!deleted) return res.status(404).json({ error: "Lab not found" });
  return res.status(204).send();
});

// ---- Biomarkers ----
router.get("/biomarkers", async (_req: Request, res: Response) => {
  try {
    const list = await referenceData.getBiomarkers();
    return res.json(list);
  } catch (e) {
    return res.status(500).json({ error: String(e) });
  }
});

router.get("/biomarkers/:id", async (req: Request, res: Response) => {
  const b = await referenceData.getBiomarker(req.params.id);
  if (!b) return res.status(404).json({ error: "Biomarker not found" });
  return res.json(b);
});

router.post("/biomarkers", async (req: Request, res: Response) => {
  const body = req.body as Biomarker;
  if (!body.id || !body.name || !body.code || !body.unit) {
    return res.status(400).json({ error: "Missing required fields: id, name, code, unit" });
  }
  await referenceData.setBiomarker(body);
  return res.status(201).json(body);
});

router.put("/biomarkers/:id", async (req: Request, res: Response) => {
  const existing = await referenceData.getBiomarker(req.params.id);
  if (!existing) return res.status(404).json({ error: "Biomarker not found" });
  const b: Biomarker = { ...existing, ...req.body, id: req.params.id };
  await referenceData.setBiomarker(b);
  return res.json(b);
});

router.delete("/biomarkers/:id", async (req: Request, res: Response) => {
  const deleted = await referenceData.deleteBiomarker(req.params.id);
  if (!deleted) return res.status(404).json({ error: "Biomarker not found" });
  return res.status(204).send();
});

// ---- Lab tests ----
router.get("/lab-tests", async (_req: Request, res: Response) => {
  try {
    const list = await referenceData.listLabTests();
    return res.json(list);
  } catch (e) {
    return res.status(500).json({ error: String(e) });
  }
});

router.get("/lab-tests/:id", async (req: Request, res: Response) => {
  const t = await referenceData.getLabTest(req.params.id);
  if (!t) return res.status(404).json({ error: "Lab test not found" });
  return res.json(t);
});

router.post("/lab-tests", async (req: Request, res: Response) => {
  const body = req.body as LabTest;
  if (
    !body.id ||
    !body.name ||
    !body.code ||
    !Array.isArray(body.biomarkerIds) ||
    !body.labId
  ) {
    return res
      .status(400)
      .json({ error: "Missing required fields: id, name, code, biomarkerIds, labId" });
  }
  const test: LabTest = {
    ...body,
    createdAt: body.createdAt ?? now(),
  };
  await referenceData.setLabTest(test);
  return res.status(201).json(test);
});

router.put("/lab-tests/:id", async (req: Request, res: Response) => {
  const existing = await referenceData.getLabTest(req.params.id);
  if (!existing) return res.status(404).json({ error: "Lab test not found" });
  const t: LabTest = { ...existing, ...req.body, id: req.params.id };
  await referenceData.setLabTest(t);
  return res.json(t);
});

router.delete("/lab-tests/:id", async (req: Request, res: Response) => {
  const deleted = await referenceData.deleteLabTest(req.params.id);
  if (!deleted) return res.status(404).json({ error: "Lab test not found" });
  return res.status(204).send();
});

// ---- Treatment options ----
router.get("/treatment-options", async (_req: Request, res: Response) => {
  try {
    const list = await referenceData.listTreatmentOptions();
    return res.json(list);
  } catch (e) {
    return res.status(500).json({ error: String(e) });
  }
});

router.get("/treatment-options/:id", async (req: Request, res: Response) => {
  const t = await referenceData.getTreatmentOption(req.params.id);
  if (!t) return res.status(404).json({ error: "Treatment option not found" });
  return res.json(t);
});

router.post("/treatment-options", async (req: Request, res: Response) => {
  const body = req.body as TreatmentOption;
  if (!body.id || !body.name || !body.description || !body.category) {
    return res
      .status(400)
      .json({ error: "Missing required fields: id, name, description, category" });
  }
  await referenceData.setTreatmentOption(body);
  return res.status(201).json(body);
});

router.put("/treatment-options/:id", async (req: Request, res: Response) => {
  const existing = await referenceData.getTreatmentOption(req.params.id);
  if (!existing) return res.status(404).json({ error: "Treatment option not found" });
  const t: TreatmentOption = { ...existing, ...req.body, id: req.params.id };
  await referenceData.setTreatmentOption(t);
  return res.json(t);
});

router.delete("/treatment-options/:id", async (req: Request, res: Response) => {
  const deleted = await referenceData.deleteTreatmentOption(req.params.id);
  if (!deleted) return res.status(404).json({ error: "Treatment option not found" });
  return res.status(204).send();
});

export default router;
