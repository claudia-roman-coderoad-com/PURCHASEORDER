import { Database } from "sqlite";
import { v4 as uuidv4 } from "uuid";
import { getDb } from "../db";
import {
  PurchaseOrder,
  PurchaseOrderCreate,
  LineItem,
  LineItemCreate,
} from "../types";

export async function createPurchaseOrder(
  po: PurchaseOrderCreate,
  db?: Database,
): Promise<PurchaseOrder> {
  const _db = db ?? (await getDb());
  const id = po.id ?? uuidv4();
  const now = new Date().toISOString();
  // compute line totals and total
  let total = 0;
  const items = (po.lineItems || []).map((li) => {
    const lid = li.id ?? uuidv4();
    const lineTotal = li.quantity * li.unitPrice;
    total += lineTotal;
    return { ...li, id: lid, lineTotal };
  });

  await _db.run(
    `INSERT INTO purchase_orders (id, buyer_id, supplier_id, currency, total_cents, status, requester_id, requester_name, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    id,
    po.buyerId,
    po.supplierId,
    po.currency ?? "USD",
    total,
    "Draft",
    po.requester.id,
    po.requester.name ?? null,
    now,
    now,
  );

  const insertItem = await _db.prepare(
    `INSERT INTO line_items (id, po_id, product_id, description, quantity, unit_price_cents, line_total_cents) VALUES (?, ?, ?, ?, ?, ?, ?)`,
  );
  try {
    for (const it of items) {
      await insertItem.run(
        it.id,
        id,
        it.productId,
        it.description ?? null,
        it.quantity,
        it.unitPrice,
        it.lineTotal,
      );
    }
  } finally {
    await insertItem.finalize();
  }

  return getPurchaseOrder(id, _db) as Promise<PurchaseOrder>;
}

export async function getPurchaseOrder(
  id: string,
  db?: Database,
): Promise<PurchaseOrder | null> {
  const _db = db ?? (await getDb());
  const poRow = await _db.get(`SELECT * FROM purchase_orders WHERE id = ?`, id);
  if (!poRow) return null;

  const items = await _db.all(`SELECT * FROM line_items WHERE po_id = ?`, id);
  const lineItems: LineItem[] = items.map((r: any) => ({
    id: r.id,
    productId: r.product_id,
    description: r.description,
    quantity: r.quantity,
    unitPrice: r.unit_price_cents,
    lineTotal: r.line_total_cents,
  }));

  const po: PurchaseOrder = {
    id: poRow.id,
    buyerId: poRow.buyer_id,
    supplierId: poRow.supplier_id,
    currency: poRow.currency || "USD",
    total: poRow.total_cents,
    status: poRow.status,
    createdAt: poRow.created_at,
    updatedAt: poRow.updated_at,
    submittedAt: poRow.submitted_at,
    approvedAt: poRow.approved_at,
    fulfilledAt: poRow.fulfilled_at,
    cancelledAt: poRow.cancelled_at,
    requester: { id: poRow.requester_id, name: poRow.requester_name },
    approvalRequired: (poRow.total_cents || 0) > 1000000,
    lineItems,
  };

  return po;
}

export async function listPurchaseOrders(
  filters: { buyerId?: string; supplierId?: string; status?: string } = {},
  db?: Database,
): Promise<PurchaseOrder[]> {
  const _db = db ?? (await getDb());
  const where: string[] = [];
  const params: any[] = [];
  if (filters.buyerId) {
    where.push("buyer_id = ?");
    params.push(filters.buyerId);
  }
  if (filters.supplierId) {
    where.push("supplier_id = ?");
    params.push(filters.supplierId);
  }
  if (filters.status) {
    where.push("status = ?");
    params.push(filters.status);
  }

  const sql = `SELECT id FROM purchase_orders ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY created_at DESC`;
  const rows = await _db.all(sql, ...params);
  const results: PurchaseOrder[] = [];
  for (const r of rows) {
    const po = await getPurchaseOrder(r.id, _db);
    if (po) results.push(po);
  }
  return results;
}

export async function updatePurchaseOrder(
  id: string,
  updates: Partial<PurchaseOrder>,
  db?: Database,
): Promise<PurchaseOrder | null> {
  const _db = db ?? (await getDb());
  const existing = await _db.get(
    `SELECT status FROM purchase_orders WHERE id = ?`,
    id,
  );
  if (!existing) return null;
  if (existing.status !== "Draft") throw new Error("Can only update Draft POs");

  // For simplicity, allow updating requester and replace line items fully if provided
  if (updates.requester) {
    await _db.run(
      `UPDATE purchase_orders SET requester_id = ?, requester_name = ?, updated_at = ? WHERE id = ?`,
      updates.requester.id,
      updates.requester.name ?? null,
      new Date().toISOString(),
      id,
    );
  }

  if (updates.lineItems) {
    // delete existing line items and re-insert
    await _db.run(`DELETE FROM line_items WHERE po_id = ?`, id);
    const insertItem = await _db.prepare(
      `INSERT INTO line_items (id, po_id, product_id, description, quantity, unit_price_cents, line_total_cents) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    );
    try {
      let total = 0;
      for (const li of updates.lineItems as any[]) {
        const lid = li.id ?? uuidv4();
        const lineTotal = li.quantity * li.unitPrice;
        total += lineTotal;
        await insertItem.run(
          lid,
          id,
          li.productId,
          li.description ?? null,
          li.quantity,
          li.unitPrice,
          lineTotal,
        );
      }
      await _db.run(
        `UPDATE purchase_orders SET total_cents = ?, updated_at = ? WHERE id = ?`,
        total,
        new Date().toISOString(),
        id,
      );
    } finally {
      await insertItem.finalize();
    }
  }

  return getPurchaseOrder(id, _db);
}

export async function setStatus(
  id: string,
  status: string,
  timestamps: Partial<Record<string, string>> = {},
  db?: Database,
) {
  const _db = db ?? (await getDb());
  const updates: string[] = ["status = ?"];
  const params: any[] = [status];
  const now = new Date().toISOString();
  let ts = now;
  if (status === "Submitted") {
    updates.push("submitted_at = ?");
    params.push(timestamps.submittedAt ?? now);
  }
  if (status === "Approved") {
    updates.push("approved_at = ?");
    params.push(timestamps.approvedAt ?? now);
  }
  if (status === "Fulfilled") {
    updates.push("fulfilled_at = ?");
    params.push(timestamps.fulfilledAt ?? now);
  }
  if (status === "Cancelled") {
    updates.push("cancelled_at = ?");
    params.push(timestamps.cancelledAt ?? now);
  }
  updates.push("updated_at = ?");
  params.push(now);
  params.push(id);

  const sql = `UPDATE purchase_orders SET ${updates.join(", ")} WHERE id = ?`;
  await _db.run(sql, ...params);
  return getPurchaseOrder(id, _db);
}
