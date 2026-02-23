import { Router, Request, Response } from "express";
import * as resultsService from "../services/results";

const router = Router();

router.get("/", async (req: Request, res: Response) => {
  const limit = req.query.limit != null ? Number(req.query.limit) : undefined;
  const list = await resultsService.listAllResults(limit);
  return res.json(list);
});

router.delete("/:resultId", async (req: Request, res: Response) => {
  const deleted = await resultsService.deleteResult(req.params.resultId);
  if (!deleted) return res.status(404).json({ error: "Result not found" });
  return res.status(204).send();
});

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
