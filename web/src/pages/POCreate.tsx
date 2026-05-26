import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { createPO } from "../api";
import { dollarsToCents } from "../utils/money";

export default function POCreate() {
  const nav = useNavigate();
  const [buyerId, setBuyerId] = useState("");
  const [supplierId, setSupplierId] = useState("");
  const [requesterId, setRequesterId] = useState("");
  const [requesterName, setRequesterName] = useState("");
  const [lineItems, setLineItems] = useState([
    { productId: "", quantity: 1, unitPrice: "" },
  ]);
  const [saving, setSaving] = useState(false);

  function updateItem(idx: number, patch: any) {
    const copy = [...lineItems];
    copy[idx] = { ...copy[idx], ...patch };
    setLineItems(copy);
  }

  function addRow() {
    setLineItems([...lineItems, { productId: "", quantity: 1, unitPrice: "" }]);
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const payload = {
      buyerId,
      supplierId,
      requester: { id: requesterId, name: requesterName },
      lineItems: lineItems.map((li) => ({
        productId: li.productId,
        quantity: Number(li.quantity),
        unitPrice: dollarsToCents(li.unitPrice),
      })),
    };
    try {
      const po = await createPO(payload);
      nav(`/purchase-orders/${po.id}`);
    } catch (err) {
      console.error(err);
      alert("Failed to create PO");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={onSubmit}>
      <div>
        <label>
          Buyer ID{" "}
          <input
            value={buyerId}
            onChange={(e) => setBuyerId(e.target.value)}
            required
          />
        </label>
      </div>
      <div>
        <label>
          Supplier ID{" "}
          <input
            value={supplierId}
            onChange={(e) => setSupplierId(e.target.value)}
            required
          />
        </label>
      </div>
      <div>
        <label>
          Requester ID{" "}
          <input
            value={requesterId}
            onChange={(e) => setRequesterId(e.target.value)}
            required
          />
        </label>
      </div>
      <div>
        <label>
          Requester Name{" "}
          <input
            value={requesterName}
            onChange={(e) => setRequesterName(e.target.value)}
          />
        </label>
      </div>

      <h3>Line Items</h3>
      {lineItems.map((li, idx) => (
        <div
          key={idx}
          style={{ border: "1px solid #ddd", padding: 8, marginBottom: 8 }}
        >
          <label>
            Product ID{" "}
            <input
              value={li.productId}
              onChange={(e) => updateItem(idx, { productId: e.target.value })}
              required
            />
          </label>
          <label>
            Quantity{" "}
            <input
              type="number"
              value={li.quantity}
              onChange={(e) =>
                updateItem(idx, { quantity: Number(e.target.value) })
              }
              min={1}
              required
            />
          </label>
          <label>
            Unit price (USD){" "}
            <input
              value={li.unitPrice}
              onChange={(e) => updateItem(idx, { unitPrice: e.target.value })}
              required
            />
          </label>
        </div>
      ))}
      <button type="button" onClick={addRow}>
        Add item
      </button>
      <div>
        <button type="submit" disabled={saving}>
          Create PO
        </button>
      </div>
    </form>
  );
}
