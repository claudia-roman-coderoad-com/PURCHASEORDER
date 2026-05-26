import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { listPOs } from "../api";

export default function POList() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    listPOs()
      .then((r) => {
        setItems(r || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  if (loading) return <div>Loading...</div>;
  if (!items.length)
    return (
      <div>
        No purchase orders yet.{" "}
        <Link to="/purchase-orders/new">Create one</Link>
      </div>
    );

  return (
    <table>
      <thead>
        <tr>
          <th>ID</th>
          <th>Buyer</th>
          <th>Supplier</th>
          <th>Total</th>
          <th>Status</th>
        </tr>
      </thead>
      <tbody>
        {items.map((p) => (
          <tr key={p.id}>
            <td>
              <Link to={`/purchase-orders/${p.id}`}>{p.id}</Link>
            </td>
            <td>{p.buyerId}</td>
            <td>{p.supplierId}</td>
            <td>{formatMoney(p.total)}</td>
            <td>{p.status}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function formatMoney(cents: number) {
  return `$${(cents / 100).toFixed(2)}`;
}
