import { getDb } from "./db";
import * as repo from "./repos/purchaseOrderRepo";
import { PurchaseOrderCreate, PurchaseOrder } from "./types";
import { emit } from "./notifications";

const APPROVAL_THRESHOLD = 1_000_000; // cents ($10,000)

export async function createPO(
  data: PurchaseOrderCreate,
): Promise<PurchaseOrder> {
  const db = await getDb();
  const po = await repo.createPurchaseOrder(data, db);
  emit("po.created", { purchaseOrder: po });
  return po;
}

export async function getPO(id: string): Promise<PurchaseOrder | null> {
  return repo.getPurchaseOrder(id);
}

export async function listPOs(filters?: {
  buyerId?: string;
  supplierId?: string;
  status?: string;
}) {
  return repo.listPurchaseOrders(filters);
}

export async function updatePO(id: string, updates: Partial<PurchaseOrder>) {
  return repo.updatePurchaseOrder(id, updates);
}

export async function submitPO(id: string) {
  const db = await getDb();
  const po = await repo.getPurchaseOrder(id, db);
  if (!po) throw new Error("NotFound");
  if (po.status !== "Draft") throw new Error("InvalidState");

  // set Submitted
  const submitted = await repo.setStatus(
    id,
    "Submitted",
    { submittedAt: new Date().toISOString() },
    db,
  );
  emit("po.submitted", { purchaseOrder: submitted });

  if ((submitted!.total || 0) <= APPROVAL_THRESHOLD) {
    // auto-approve
    const approved = await repo.setStatus(
      id,
      "Approved",
      { approvedAt: new Date().toISOString() },
      db,
    );
    emit("po.approved", { purchaseOrder: approved });
    return approved;
  }

  return submitted;
}

export async function approvePO(
  id: string,
  approverId: string,
  comment?: string,
) {
  const db = await getDb();
  const po = await repo.getPurchaseOrder(id, db);
  if (!po) throw new Error("NotFound");
  if (po.status !== "Submitted") throw new Error("InvalidState");
  const approved = await repo.setStatus(
    id,
    "Approved",
    { approvedAt: new Date().toISOString() },
    db,
  );
  emit("po.approved", { purchaseOrder: approved, approverId, comment });
  return approved;
}

export async function fulfillPO(id: string) {
  const db = await getDb();
  const po = await repo.getPurchaseOrder(id, db);
  if (!po) throw new Error("NotFound");
  if (po.status !== "Approved") throw new Error("InvalidState");
  const fulfilled = await repo.setStatus(
    id,
    "Fulfilled",
    { fulfilledAt: new Date().toISOString() },
    db,
  );
  emit("po.fulfilled", { purchaseOrder: fulfilled });
  return fulfilled;
}

export async function cancelPO(
  id: string,
  cancelledBy: string,
  reason?: string,
) {
  const db = await getDb();
  const po = await repo.getPurchaseOrder(id, db);
  if (!po) throw new Error("NotFound");
  if (["Fulfilled", "Cancelled"].includes(po.status))
    throw new Error("InvalidState");
  const cancelled = await repo.setStatus(
    id,
    "Cancelled",
    { cancelledAt: new Date().toISOString() },
    db,
  );
  emit("po.cancelled", { purchaseOrder: cancelled, cancelledBy, reason });
  return cancelled;
}
