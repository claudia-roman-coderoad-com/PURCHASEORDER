Purchase Order Backend Plan

Overview

This document describes the backend implementation plan for the Purchase Order feature using the agreed technology stack:

- TypeScript with Express.js for REST API
- SQLite database (repository pattern)
- OpenAPI/Swagger for API documentation
- Nodemailer stub for email notifications (production adapter TBD)
- Vitest for unit & integration tests

Architecture

Layers

- Repository layer
  - Responsible for SQLite access and mapping rows to domain types.
  - File: `src/lib/db.ts` (DB connection helper)
  - File: `src/lib/repos/purchaseOrderRepo.ts` (CRUD operations)

- Service layer
  - Business logic: create/update PO, compute totals, submit, approval workflow, emit events
  - File: `src/lib/purchaseOrders.ts` (domain API)
  - Emits events using an in-process EventEmitter; pluggable adapters can subscribe for notifications.

- Notification adapter
  - In-memory EventEmitter for tests
  - Nodemailer stub integration in `src/lib/notifications.ts` (to be wired but disabled in tests)

- HTTP layer
  - Express routes that call the service layer and map domain errors to HTTP status codes
  - File: `src/api/routes.ts`
  - Server bootstrap in `src/api/server.ts`

Data storage

- Use SQLite with the following schema (MVP):

Tables

- purchase_orders
  - id TEXT PRIMARY KEY
  - buyer_id TEXT
  - supplier_id TEXT
  - currency TEXT
  - total_cents INTEGER
  - status TEXT
  - requester_id TEXT
  - requester_name TEXT
  - created_at TEXT
  - updated_at TEXT
  - submitted_at TEXT
  - approved_at TEXT
  - fulfilled_at TEXT
  - cancelled_at TEXT

- line_items
  - id TEXT PRIMARY KEY
  - po_id TEXT REFERENCES purchase_orders(id)
  - product_id TEXT
  - description TEXT
  - quantity INTEGER
  - unit_price_cents INTEGER
  - line_total_cents INTEGER

Repository Pattern

- `purchaseOrderRepo` will expose:
  - createPurchaseOrder(po: PurchaseOrderCreate): Promise<PurchaseOrder>
  - getPurchaseOrder(id: string): Promise<PurchaseOrder | null>
  - listPurchaseOrders(filters): Promise<PurchaseOrder[]>
  - updatePurchaseOrder(id, updates)
  - upsertLineItems(poId, lineItems)
  - setStatus(id, status, timestamps)

Service Layer

- `purchaseOrders` exposes domain functions:
  - createPO(data)
  - getPO(id)
  - listPOs(filters)
  - updatePO(id, updates) // only if Draft
  - submitPO(id)
  - approvePO(id, approverId, comment?)
  - fulfillPO(id)
  - cancelPO(id, cancelledBy, reason?)

- Computation rules applied in service layer: line totals, PO total, approvalRequired flag
- Approval threshold: 1_000_000 cents ($10,000)

Events

- Use Node's EventEmitter
  - `po.created`, `po.submitted`, `po.approved`, `po.fulfilled`, `po.cancelled`
  - Notification adapter listens for `po.submitted` and emits `supplier.notification` event (payload trimmed)

API

- Implement endpoints as defined in the spec (POST /purchase-orders, GET /purchase-orders, GET /purchase-orders/{id}, PUT /purchase-orders/{id}, POST /purchase-orders/{id}/submit, /approve, /fulfill, /cancel)
- Use OpenAPI annotations in `openapi.yaml` (contract-first)

Validation and Security

- Request validation: lightweight runtime checks in HTTP layer (required fields, positive integers, etc.)
- Authorization: HTTP layer responsibility. For now, tests will simulate approver role by including `X-User-Role: approver` header where needed.

Testing strategy

- Unit tests (Vitest): service functions and repository functions (using in-memory SQLite or file-based test DB)
- Contract tests (Vitest): assert API request/response shapes and emitted events
- Integration tests (Vitest): spin up Express server against a real SQLite DB and run end-to-end flows

Developer experience & commands

- Install dependencies

```bash
npm install
```

- Run unit & integration tests

```bash
npm test
# or
npx vitest
```

- Start dev server

```bash
npm run dev
# runs ts-node or compiled JS with node
```

Milestones

1. Add OpenAPI endpoints & contract tests (2–4 hours)
2. Implement repository and db helper (2–4 hours)
3. Implement service layer and event emitter (4–8 hours)
4. Wire HTTP routes and notifications (2–4 hours)
5. Integration tests and polish (4–8 hours)

Exit criteria for backend MVP

- Contract tests pass
- Integration tests pass using SQLite
- Basic documentation and run commands in README
