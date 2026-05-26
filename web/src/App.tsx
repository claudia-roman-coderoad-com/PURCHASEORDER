import React from "react";
import { Routes, Route, Link } from "react-router-dom";
import POList from "./pages/POList";
import POCreate from "./pages/POCreate";
import PODetail from "./pages/PODetail";
import RoleToggle from "./components/RoleToggle";

export default function App() {
  return (
    <div style={{ fontFamily: "system-ui, sans-serif", padding: 20 }}>
      <header style={{ marginBottom: 20 }}>
        <h1>Purchase Orders</h1>
        <nav>
          <Link to="/purchase-orders">List</Link> |{" "}
          <Link to="/purchase-orders/new">Create</Link>
        </nav>
      </header>
      <main>
        <RoleToggle />
        <Routes>
          <Route path="/purchase-orders" element={<POList />} />
          <Route path="/purchase-orders/new" element={<POCreate />} />
          <Route path="/purchase-orders/:id" element={<PODetail />} />
          <Route path="/" element={<NavigateToList />} />
        </Routes>
      </main>
    </div>
  );
}

function NavigateToList() {
  return (
    <div>
      <a href="/purchase-orders">Go to Purchase Orders</a>
    </div>
  );
}
