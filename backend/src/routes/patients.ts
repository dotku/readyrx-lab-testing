import { Router, Request, Response } from "express";
import * as patientsService from "../services/patients";
import * as biomarkerHistoryService from "../services/biomarkerHistory";

const router = Router();

router.get("/:patientId/biomarker-history", async (req: Request, res: Response) => {
  const patientId = req.params.patientId;
  const biomarkerId = req.query.biomarkerId as string | undefined;
  const from = req.query.from as string | undefined;
  const to = req.query.to as string | undefined;
  const limitParam = req.query.limit as string | undefined;
  const limit = limitParam ? parseInt(limitParam, 10) : undefined;
  try {
    const results = await biomarkerHistoryService.getBiomarkerHistory({
      patientId,
      biomarkerId,
      from,
      to,
      limit,
    });
    return res.json(results);
  } catch (e) {
    return res.status(500).json({ error: String(e) });
  }
});

router.get("/:patientId", async (req: Request, res: Response) => {
  const patient = await patientsService.getPatientById(req.params.patientId);
  if (!patient) return res.status(404).json({ error: "Patient not found" });
  return res.json(patient);
});

export default router;
