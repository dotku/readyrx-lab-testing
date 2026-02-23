import { Router, Request, Response } from "express";
import * as ordersService from "../services/orders";

const router = Router();

router.post("/", async (req: Request, res: Response) => {
  const { patientId, labId, testIds, orderingProviderId } = req.body;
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
      orderingProviderId,
    });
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
