const EXTERNAL_BASE = import.meta.env.VITE_API_BASE as string | undefined;

function buildUrl(path: string) {
  if (EXTERNAL_BASE) return `${EXTERNAL_BASE}${path}`;
  // Use Vite proxy during dev by prefixing with /api
  return `/api${path}`;
}

async function handleRes(res: Response) {
  const text = await res.text();
  let body: any = text;
  try {
    body = JSON.parse(text);
  } catch (e) {
    /* not JSON */
  }
  if (!res.ok) {
    const err = new Error(`HTTP ${res.status}: ${JSON.stringify(body)}`);
    (err as any).status = res.status;
    (err as any).body = body;
    throw err;
  }
  return body;
}

export async function createPO(payload: any) {
  const res = await fetch(buildUrl("/purchase-orders"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return handleRes(res);
}

export async function listPOs(): Promise<any[]> {
  const res = await fetch(buildUrl("/purchase-orders"));
  return handleRes(res);
}

export async function getPO(id: string) {
  const res = await fetch(buildUrl(`/purchase-orders/${id}`));
  return handleRes(res);
}

export async function submitPO(id: string) {
  const res = await fetch(buildUrl(`/purchase-orders/${id}/submit`), {
    method: "POST",
  });
  return handleRes(res);
}

export async function approvePO(id: string, approverId: string) {
  const res = await fetch(buildUrl(`/purchase-orders/${id}/approve`), {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-User-Role": "approver" },
    body: JSON.stringify({ approverId }),
  });
  return handleRes(res);
}

export async function fulfillPO(id: string) {
  const res = await fetch(buildUrl(`/purchase-orders/${id}/fulfill`), {
    method: "POST",
  });
  return handleRes(res);
}

export async function cancelPO(id: string, body: any) {
  const res = await fetch(buildUrl(`/purchase-orders/${id}/cancel`), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return handleRes(res);
}
