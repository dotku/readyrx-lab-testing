import { Router, Request, Response } from "express";
import * as resultsService from "../services/results";

const router = Router();

router.post("/ingest", async (req: Request, res: Response) => {
  try {
    const body = req.body;
    const out = await resultsService.ingestFhirObservations(body);
    return res.status(201).json(out);
  } catch (e) {
    return res.status(500).json({ error: String(e) });
  }
});

export default router;
