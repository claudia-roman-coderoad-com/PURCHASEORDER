import express from "express";
import {
  createPO,
  getPO,
  listPOs,
  updatePO,
  submitPO,
  approvePO,
  fulfillPO,
  cancelPO,
} from "../lib/purchaseOrders";

const router = express.Router();

function mapError(err: any, res: express.Response) {
  if (!err) return res.status(500).json({ error: "Unknown error" });
  if (err.message === "NotFound")
    return res.status(404).json({ error: "Not found" });
  if (err.message === "InvalidState")
    return res.status(400).json({ error: "Invalid state transition" });
  return res.status(500).json({ error: err.message || "Internal error" });
}

router.post("/purchase-orders", async (req, res) => {
  try {
    const po = await createPO(req.body);
    return res.status(201).json(po);
  } catch (err) {
    return mapError(err, res);
  }
});

router.get("/purchase-orders", async (req, res) => {
  try {
    const { buyerId, supplierId, status } = req.query as any;
    const list = await listPOs({ buyerId, supplierId, status });
    return res.json(list);
  } catch (err) {
    return mapError(err, res);
  }
});

router.get("/purchase-orders/:id", async (req, res) => {
  try {
    const po = await getPO(req.params.id);
    if (!po) return res.status(404).json({ error: "Not found" });
    return res.json(po);
  } catch (err) {
    return mapError(err, res);
  }
});

router.put("/purchase-orders/:id", async (req, res) => {
  try {
    const updated = await updatePO(req.params.id, req.body);
    return res.json(updated);
  } catch (err) {
    return mapError(err, res);
  }
});

router.post("/purchase-orders/:id/submit", async (req, res) => {
  try {
    const result = await submitPO(req.params.id);
    return res.json(result);
  } catch (err) {
    return mapError(err, res);
  }
});

router.post("/purchase-orders/:id/approve", async (req, res) => {
  try {
    // simple header-based role check
    const role = (req.header("X-User-Role") || "").toLowerCase();
    if (role !== "approver")
      return res.status(403).json({ error: "forbidden" });
    const { approverId, comment } = req.body || {};
    const approved = await approvePO(
      req.params.id,
      approverId || "unknown",
      comment,
    );
    return res.json(approved);
  } catch (err) {
    return mapError(err, res);
  }
});

router.post("/purchase-orders/:id/fulfill", async (req, res) => {
  try {
    const fulfilled = await fulfillPO(req.params.id);
    return res.json(fulfilled);
  } catch (err) {
    return mapError(err, res);
  }
});

router.post("/purchase-orders/:id/cancel", async (req, res) => {
  try {
    const { cancelledBy, reason } = req.body || {};
    const cancelled = await cancelPO(
      req.params.id,
      cancelledBy || "unknown",
      reason,
    );
    return res.json(cancelled);
  } catch (err) {
    return mapError(err, res);
  }
});

export default router;
