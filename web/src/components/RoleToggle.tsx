import React, { useEffect, useState } from "react";

export default function RoleToggle() {
  const [role, setRole] = useState<string>(() => {
    try {
      return localStorage.getItem("role") || "user";
    } catch (e) {
      return "user";
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem("role", role);
    } catch (e) {}
  }, [role]);

  return (
    <div style={{ marginTop: 8 }}>
      Role:
      <select value={role} onChange={(e) => setRole(e.target.value)}>
        <option value="user">User</option>
        <option value="approver">Approver</option>
      </select>
    </div>
  );
}
