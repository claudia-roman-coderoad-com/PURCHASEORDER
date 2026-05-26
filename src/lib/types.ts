export type UUID = string;

export type LineItemCreate = {
  id?: UUID;
  productId: string;
  description?: string;
  quantity: number;
  unitPrice: number; // cents
};

export type LineItem = LineItemCreate & {
  id: UUID;
  lineTotal: number; // cents
};

export type Requester = { id: string; name?: string };

export type PurchaseOrderCreate = {
  id?: UUID;
  buyerId: string;
  supplierId: string;
  currency?: string;
  requester: Requester;
  lineItems: LineItemCreate[];
};

export type PurchaseOrder = {
  id: UUID;
  buyerId: string;
  supplierId: string;
  currency: string;
  total: number; // cents
  status: "Draft" | "Submitted" | "Approved" | "Fulfilled" | "Cancelled";
  createdAt: string;
  updatedAt: string;
  submittedAt?: string;
  approvedAt?: string;
  fulfilledAt?: string;
  cancelledAt?: string;
  requester: Requester;
  approvalRequired: boolean;
  lineItems: LineItem[];
};
