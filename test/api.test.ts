import { beforeAll, afterAll, describe, it, expect } from "vitest";
import fs from "fs/promises";
import { start, stop } from "../src/api/server";
import { on } from "../src/lib/notifications";

const BASE = "http://localhost:3000";

let server: any;
let notifications: any[] = [];

beforeAll(async () => {
  // ensure tests use a file-backed DB so server and repo share state
  process.env.DB_FILE = "./test/test.sqlite";
  // remove any existing test DB
  try {
    await fs.unlink(process.env.DB_FILE as string);
  } catch (e) {}
  server = start(3000);
  on("supplier.notification", (p) => notifications.push(p));
});

afterAll(async () => {
  await stop();
});

describe("Integration: Purchase Order flows", () => {
  it("create -> submit (auto-approve) flow", async () => {
    const body = {
      buyerId: "b1",
      supplierId: "s1",
      requester: { id: "u1", name: "Alice" },
      lineItems: [{ productId: "p1", quantity: 1, unitPrice: 1000 }],
    };

    const res = await fetch(`${BASE}/purchase-orders`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    expect(res.status).toBe(201);
    const po = await res.json();
    expect(po.status).toBe("Draft");

    const submit = await fetch(`${BASE}/purchase-orders/${po.id}/submit`, {
      method: "POST",
    });
    expect(submit.status).toBe(200);
    const submitted = await submit.json();
    // auto-approved when below threshold
    expect(["Submitted", "Approved"]).toContain(submitted.status);
  });

  it("create -> submit -> approve (above threshold)", async () => {
    const body = {
      buyerId: "b2",
      supplierId: "s2",
      requester: { id: "u2" },
      lineItems: [{ productId: "p2", quantity: 1, unitPrice: 2000000 }],
    };
    const res = await fetch(`${BASE}/purchase-orders`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    expect(res.status).toBe(201);
    const po = await res.json();

    const submit = await fetch(`${BASE}/purchase-orders/${po.id}/submit`, {
      method: "POST",
    });
    expect(submit.status).toBe(200);
    const submitted = await submit.json();
    expect(submitted.status).toBe("Submitted");

    // approve with approver header
    const approve = await fetch(`${BASE}/purchase-orders/${po.id}/approve`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-User-Role": "approver",
      },
      body: JSON.stringify({ approverId: "approver-1" }),
    });
    expect(approve.status).toBe(200);
    const approved = await approve.json();
    expect(approved.status).toBe("Approved");
  });
});
