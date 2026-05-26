import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { getPO, submitPO, approvePO, fulfillPO, cancelPO } from "../api";

export default function PODetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const [po, setPo] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    getPO(id)
      .then((p) => setPo(p))
      .catch(() => setPo(null))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div>Loading...</div>;
  if (!po) return <div>PO not found</div>;

  async function onSubmit() {
    await submitPO(po.id);
    const refreshed = await getPO(po.id);
    setPo(refreshed);
  }

  async function onApprove() {
    await approvePO(po.id, "approver-1");
    setPo(await getPO(po.id));
  }

  async function onFulfill() {
    await fulfillPO(po.id);
    setPo(await getPO(po.id));
  }

  async function onCancel() {
    await cancelPO(po.id, {
      cancelledBy: "user-1",
      reason: "Cancelled via UI",
    });
    setPo(await getPO(po.id));
  }

  return (
    <div>
      <h2>PO {po.id}</h2>
      <div>Buyer: {po.buyerId}</div>
      <div>Supplier: {po.supplierId}</div>
      <div>Total: ${(po.total / 100).toFixed(2)}</div>
      <div>Status: {po.status}</div>

      <h3>Line Items</h3>
      <ul>
        {po.lineItems.map((li: any) => (
          <li key={li.id}>
            {li.productId} — {li.quantity} x ${(li.unitPrice / 100).toFixed(2)}
          </li>
        ))}
      </ul>

      <div style={{ marginTop: 20 }}>
        {po.status === "Draft" && <button onClick={onSubmit}>Submit</button>}
        {po.status === "Submitted" && (
          <button onClick={onApprove}>Approve</button>
        )}
        {po.status === "Approved" && (
          <button onClick={onFulfill}>Fulfill</button>
        )}
        {["Draft", "Submitted", "Approved"].includes(po.status) && (
          <button onClick={onCancel}>Cancel</button>
        )}
      </div>
    </div>
  );
}
