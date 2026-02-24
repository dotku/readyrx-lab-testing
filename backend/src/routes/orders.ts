import { Router, Request, Response } from "express";
import * as ordersService from "../services/orders";
import * as resultsService from "../services/results";
import { getStore } from "../store";

const router = Router();

router.post("/", async (req: Request, res: Response) => {
  const { patientId, labId, testIds, biomarkerIds, orderingProviderId } = req.body;
  if (
    !patientId ||
    !labId ||
    !Array.isArray(testIds) ||
    testIds.length === 0
  ) {
    return res.status(400).json({
      error: "Missing or invalid: patientId, labId, or non-empty testIds",
    });
  }
  try {
    const order = await ordersService.createOrder({
      patientId,
      labId,
      testIds,
      biomarkerIds: Array.isArray(biomarkerIds) ? biomarkerIds : undefined,
      orderingProviderId,
    });
    // Simulated flow: after 3s send outbound to lab; after 6s receive inbound result.
    (async () => {
      const createdOrder = order;
      const orderId = createdOrder.id;

      // --- Countdown: Outbound in 2s, 1s ---
      setTimeout(() => {
        console.log(`\n[STEP 1] Outbound (send order to lab) in 2 seconds... orderId: ${orderId}`);
      }, 1000);
      setTimeout(() => {
        console.log(`[STEP 1] Outbound (send order to lab) in 1 second... orderId: ${orderId}`);
      }, 2000);

      // --- At 3s: call outbound (send order to lab). Service logs HL7 or FHIR. ---
      setTimeout(async () => {
        console.log(`\n[STEP 1] Outbound — sending order to lab now. orderId: ${orderId}`);
        try {
          const out = await ordersService.sendOrderToLab(orderId);
          if (out.success) {
            console.log(`[STEP 1] Outbound — done. orderId: ${orderId}`);
          } else {
            console.log(`[STEP 1] Outbound — failed: ${out.error}`);
          }
        } catch (e) {
          console.error("[STEP 1] Outbound — error:", e);
        }

        // --- Countdown: Inbound result in 2s, 1s ---
        setTimeout(() => {
          console.log(`\n[STEP 2] Inbound (result) in 2 seconds... orderId: ${orderId}`);
        }, 1000);
        setTimeout(() => {
          console.log(`[STEP 2] Inbound (result) in 1 second... orderId: ${orderId}`);
        }, 2000);

        // --- At 6s total (3s after outbound): receive inbound result, show HL7 or FHIR, then save. ---
        setTimeout(async () => {
          try {
            const store = getStore();
            const lab = await store.getLab(createdOrder.labId);
            const formatType = lab?.integrationType ?? "FHIR";

            const firstTestId = createdOrder.testIds?.[0];
            const labTest = firstTestId ? await store.getLabTest(firstTestId) : null;
            const biomarkerIdsToUse =
              Array.isArray(createdOrder.biomarkerIds) && createdOrder.biomarkerIds.length > 0
                ? createdOrder.biomarkerIds
                : labTest?.biomarkerIds ?? [];

            const randomInRange = (low: number, high: number, spread = 0.15): number => {
              const span = high - low;
              const padding = span * spread;
              return low - padding + Math.random() * (span + 2 * padding);
            };
            const values: Array<Record<string, unknown>> = [];
            for (const bid of biomarkerIdsToUse) {
              const b = await store.getBiomarker(bid);
              if (!b) continue;
              let val: number;
              if (b.referenceRange && typeof b.referenceRange.low === "number" && typeof b.referenceRange.high === "number") {
                val = randomInRange(b.referenceRange.low, b.referenceRange.high);
              } else {
                val = 10 + Math.random() * 90;
              }
              const valueObj: Record<string, unknown> = {
                biomarkerId: bid,
                value: Math.round(val * 10) / 10,
                unit: b.unit,
              };
              if (b.referenceRange !== undefined && b.referenceRange !== null) {
                valueObj.referenceRange = b.referenceRange;
              }
              values.push(valueObj);
            }

            if (values.length > 0) {
              const reportedAt = new Date().toISOString();
              const simulatedResult = {
                labOrderId: createdOrder.id,
                patientId: createdOrder.patientId,
                labId: createdOrder.labId,
                testId: firstTestId ?? "",
                values,
                reportedAt,
                receivedAt: reportedAt,
                createdAt: reportedAt,
                externalId: `sim-${createdOrder.id}`,
              };

              console.log(`\n[STEP 2] Inbound — received result (simulated). orderId: ${orderId} format: ${formatType}`);

              if (formatType === "HL7") {
                const { resultToHl7Oru } = await import("../mapping/resultToHl7Oru");
                const oru = await resultToHl7Oru(
                  { ...simulatedResult, values: values as { biomarkerId: string; value: number; unit: string; referenceRange?: { low: number; high: number } }[] },
                  (id) => store.getBiomarker(id)
                );
                console.log("--- HL7 ORU^O01 (inbound) ---");
                console.log(oru.raw);
                console.log("Segments:", oru.segments);
              } else {
                const { resultToFhirBundle } = await import("../mapping/resultToFhir");
                const bundle = await resultToFhirBundle(
                  { ...simulatedResult, values: values as { biomarkerId: string; value: number; unit: string; referenceRange?: { low: number; high: number } }[] },
                  (id) => store.getBiomarker(id)
                );
                console.log("--- FHIR Bundle (inbound) ---");
                console.log(JSON.stringify(bundle, null, 2));
              }

              await resultsService.createResult(simulatedResult as any);
              await ordersService.updateOrder(createdOrder.id, { status: "completed", accessionNumber: `SIM-${createdOrder.id}` });
              console.log(`[STEP 2] Inbound — saved. orderId: ${orderId}`);
            } else {
              console.log(`[STEP 2] Inbound — no biomarkers to simulate. orderId: ${orderId}`);
            }
          } catch (err) {
            console.error("[STEP 2] Inbound — error:", err);
          }
        }, 3000);
      }, 3000);
    })();
    return res.status(201).json(order);
  } catch (e) {
    return res.status(500).json({ error: String(e) });
  }
});

router.get("/", async (req: Request, res: Response) => {
  const patientId = req.query.patientId as string | undefined;
  const status = req.query.status as string | undefined;
  const limitParam = req.query.limit as string | undefined;
  const limit = limitParam ? parseInt(limitParam, 10) : undefined;
  try {
    if (patientId) {
      const orders = await ordersService.listOrdersByPatient({
        patientId,
        status,
        limit: limit ?? 50,
      });
      return res.json(orders);
    }
    const orders = await ordersService.listOrders(limit ?? 200);
    return res.json(orders);
  } catch (e) {
    return res.status(500).json({ error: String(e) });
  }
});

router.get("/:orderId", async (req: Request, res: Response) => {
  const order = await ordersService.getOrderById(req.params.orderId);
  if (!order) return res.status(404).json({ error: "Order not found" });
  return res.json(order);
});

router.patch("/:orderId", async (req: Request, res: Response) => {
  const { status, accessionNumber, sentAt } = req.body;
  const updated = await ordersService.updateOrder(req.params.orderId, {
    status,
    accessionNumber,
    sentAt,
  });
  if (!updated) return res.status(404).json({ error: "Order not found" });
  return res.json(updated);
});

router.post("/:orderId/send", async (req: Request, res: Response) => {
  const out = await ordersService.sendOrderToLab(req.params.orderId);
  if (!out.success) {
    return res.status(400).json({ error: out.error ?? "Send failed" });
  }
  return res.json({
    success: true,
    order: out.order,
    payload: out.payload,
  });
});

router.delete("/:orderId", async (req: Request, res: Response) => {
  const deleted = await ordersService.deleteOrder(req.params.orderId);
  if (!deleted) return res.status(404).json({ error: "Order not found" });
  return res.status(204).send();
});

export default router;
