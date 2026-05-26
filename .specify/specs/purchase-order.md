Feature: Purchase Order (PO) Management

Summary

Buyers at branches create Purchase Orders (POs) to suppliers for products. Each PO contains multiple line items with quantities and expected prices. The system tracks PO status through the lifecycle: Draft, Submitted, Approved, Fulfilled, Cancelled. Suppliers receive notifications when a PO is Submitted. POs with total value > $10,000 require an approval workflow before moving from Submitted to Approved.

Goals

- Provide a clear, testable contract for PO creation, lifecycle transitions, and supplier notifications.
- Support integration tests against a real SQLite database.
- Keep the implementation library-first and framework-minimal.

Audience

- Backend engineers implementing the library and API
- QA engineers writing contract/integration tests
- Product owners and reviewers of API behavior

Data Model

Entities

- PurchaseOrder
  - id: string (UUID)
  - buyerId: string (branch identifier)
  - supplierId: string
  - currency: string (ISO 4217)
  - total: integer (cents) — computed from lineItems
  - status: enum { Draft, Submitted, Approved, Fulfilled, Cancelled }
  - createdAt: string (ISO 8601)
  - updatedAt: string (ISO 8601)
  - submittedAt?: string (ISO 8601)
  - approvedAt?: string (ISO 8601)
  - fulfilledAt?: string (ISO 8601)
  - cancelledAt?: string (ISO 8601)
  - requester: { id: string, name?: string }
  - approvalRequired: boolean (derived)

- LineItem
  - id: string (UUID)
  - productId: string
  - description?: string
  - quantity: integer (>=1)
  - unitPrice: integer (cents)
  - lineTotal: integer (cents) — computed

Computed rules

- lineTotal = quantity \* unitPrice
- total = sum(lineTotal for each lineItem)
- approvalRequired = total > 1_000_000 (cents) // $10,000 threshold

API Contract (REST)

Design principles

- Library-first: The library exposes domain functions (createPO, getPO, updatePO, submitPO, approvePO, fulfillPO, cancelPO) and emits events. The HTTP layer adapts these functions to JSON REST.
- Use OpenAPI for documentation and contract tests.
- Use TypeScript types and runtime validation (simple shape checks) for requests.

Endpoints

- POST /purchase-orders
  - Purpose: Create a new PO in Draft state
  - Request body: PurchaseOrderCreate
  - Response: 201 Created with PurchaseOrder

- GET /purchase-orders
  - Purpose: List POs (filter by buyerId, supplierId, status)
  - Query params: buyerId?, supplierId?, status?
  - Response: 200 OK with array of PurchaseOrder

- GET /purchase-orders/{id}
  - Purpose: Retrieve a PO by id
  - Response: 200 OK with PurchaseOrder or 404

- PUT /purchase-orders/{id}
  - Purpose: Update PO while in Draft (line items, requester)
  - Request body: PurchaseOrderUpdate
  - Response: 200 OK with updated PurchaseOrder
  - Errors: 400 if trying to edit non-Draft

- POST /purchase-orders/{id}/submit
  - Purpose: Submit a Draft PO. Sets status→Submitted and submittedAt.
  - Behavior: If approvalRequired then state remains Submitted pending approval; else auto-approve and set Approved.
  - Response: 200 OK with updated PurchaseOrder
  - Side-effects: Emit SupplierNotification event

- POST /purchase-orders/{id}/approve
  - Purpose: Approve a Submitted PO. Only valid if status==Submitted and approvalRequired==true (or for manual approval).
  - Request body: { approverId: string, comment?: string }
  - Response: 200 OK with updated PurchaseOrder
  - Errors: 400 if not in Submitted

- POST /purchase-orders/{id}/fulfill
  - Purpose: Mark an Approved PO as Fulfilled
  - Response: 200 OK with updated PurchaseOrder
  - Errors: 400 if not in Approved

- POST /purchase-orders/{id}/cancel
  - Purpose: Cancel a PO (Draft or Submitted or Approved)
  - Request body: { cancelledBy: string, reason?: string }
  - Response: 200 OK with updated PurchaseOrder

Request/Response shapes (JSON)

- PurchaseOrderCreate
  - buyerId: string (required)
  - supplierId: string (required)
  - currency?: string (default: USD) // MVP supports USD only; multi-currency later
  - requester: { id: string, name?: string }
  - lineItems: [ { productId: string, description?: string, quantity: integer (>0), unitPrice: integer (cents) } ]

- PurchaseOrderUpdate
  - requester?: { id: string, name?: string }
  - lineItems?: [ { id?: string, productId: string, description?: string, quantity: integer, unitPrice: integer } ]

- PurchaseOrder (response)
  - See Data Model above; computed fields included

Events and Notifications

- Domain events emitted by library (in-process EventEmitter or pluggable adapter):
  - PO_CREATED { purchaseOrder }
  - PO_SUBMITTED { purchaseOrder }
  - PO_APPROVED { purchaseOrder }
  - PO_FULFILLED { purchaseOrder }
  - PO_CANCELLED { purchaseOrder }

- SupplierNotification
  - Trigger: PO_SUBMITTED
  - Payload: { poId, supplierId, buyerId, total, currency, lineItems } (trimmed to necessary fields)
  - Delivery semantics: Best-effort in-memory emitter for tests; production wiring should use queue/email/webhook adapter.

Defaults & Implementation decisions for MVP

- Approval permissions: Approvals for POs > $10,000 are granted to users with role "approver". The library will accept an approverId but will not enforce role checks; enforcement belongs to the HTTP layer.
- Notification delivery: The initial implementation uses an in-memory EventEmitter adapter for supplier notifications (suitable for contract & integration tests). Document how to plug webhooks/queues for production.
- Currency and taxes: MVP supports USD only. Taxes and multi-currency handling are out-of-scope for the initial implementation.
- Concurrent edits: No optimistic locking/versioning in MVP. Add later if needed.
- PO identifiers: Use UUIDs for `id` fields. Human-readable sequential PO numbers can be added later as an optional feature.

Approval workflow

- Threshold: $10,000 (1_000_000 cents)
- When PO is Submitted and total > threshold:
  - status becomes Submitted and approvalRequired=true
  - Approved only after an explicit call to approvePO
- When PO is Submitted and total <= threshold:
  - Autocomplete: status transitions to Approved immediately during submitPO (still emits PO_SUBMITTED and PO_APPROVED events)
- Authorization notes: Approve action should be guarded by role/permission checks in the HTTP layer (outside library). The library will accept an approverId but won't enforce permissions.

Validation and Error Modes

- 400 Bad Request
  - Malformed JSON, missing required fields, invalid amounts (negative), invalid state transitions
- 404 Not Found
  - PO id not found
- 409 Conflict
  - Concurrent update conflict (optimistic locking) — optional

Testing / Contract Tests

- Contract tests (SpecKit style) to write before implementation:
  - Create PO happy path: create with two line items, assert computed totals, status Draft
  - Submit PO below threshold: submit and ensure status→Approved and events PO_SUBMITTED + PO_APPROVED emitted, supplier notification emitted
  - Submit PO above threshold: submit and ensure status→Submitted, supplier notification emitted; approve and ensure status→Approved and PO_APPROVED emitted
  - Approve invalid state: approving a Draft or Approved should return 400
  - Fulfill flow: approving then fulfilling results in Fulfilled timestamp set
  - Cancel flow: cancel at Draft and Submitted and Approved
  - Notification test: capturing emitted notifications when submitting

- Integration tests
  - Use real SQLite DB (file-based or in-memory) and the library functions; run full lifecycle tests covering concurrent access where appropriate

Non-functional requirements

- Use TypeScript and minimal dependencies. Favor built-in EventEmitter or a tiny notification adapter.
- Keep the library pure and framework-agnostic; HTTP layer thin.
- Record timestamps in UTC ISO 8601.
- Decimal/monetary handling: use integer cents in storage and API to avoid floating point issues.

Deliverables

- `.specify/features/purchase-order.md` (this file)
- OpenAPI additions for endpoints above (`openapi.yaml`)
- Library API surface (`src/lib/purchaseOrders.ts`) with domain functions and events
- DB helper (`src/lib/db.ts`) using SQLite for integration testing
- HTTP routes (`src/api/routes.ts`) to expose REST endpoints
- Integration & contract tests (`test/api.test.ts`) using real SQLite
- README additions describing the workflow and how to run tests

Open Questions / Decisions

- Authorization: where to enforce approval permissions? (recommended: HTTP layer with role checks)
- Notification delivery: only in-memory adapter included for tests; external delivery channels are out-of-scope for the initial implementation
- Concurrency / optimistic locking: recommended but optional for first iteration

Timeline / Scope for MVP

- Spec + contract tests: 1 day
- Library + DB + events: 1–2 days
- HTTP layer + OpenAPI: 1 day
- Integration tests + docs: 1 day

Browser UI (new requirement)

A simple browser-based UI is required as part of the MVP so buyers and approvers can interact with Purchase Orders without using curl or direct API calls. The UI is intentionally minimal and will consume the REST API described above. It should be a separate frontend app (Vite + React + TypeScript) or optionally served as static assets from the backend.

Pages and user flows

- PO List (/purchase-orders)
  - Purpose: show recent POs with summary columns (id, buyerId, supplierId, total, status, createdAt)
  - Actions: click a PO to open PO Detail; button to create new PO
  - API: GET /purchase-orders
  - Acceptance: list renders items returned by the API, supports filtering by buyerId and status using query input, and shows empty state when none exist.

- PO Create (/purchase-orders/new)
  - Purpose: form to create a new PO with requester and line items
  - Fields: buyerId, supplierId, requester.id, requester.name, dynamic line items (productId, description, quantity, unitPrice in dollars)
  - Behavior: client-side validation (required fields, quantity > 0, unitPrice >= 0). Price inputs in dollars are converted to cents before calling the API.
  - API: POST /purchase-orders
  - Acceptance: after successful creation, navigate to the PO Detail page for the created PO.

- PO Detail (/purchase-orders/:id)
  - Purpose: show full PO, line items, status and timestamps; provide actions according to state
  - Actions by status:
    - Draft: Edit (take to edit form), Submit button
    - Submitted: If user has approver role, show Approve button; show Cancel button
    - Approved: Show Fulfill and Cancel buttons
    - Fulfilled / Cancelled: Read-only
  - API: GET /purchase-orders/:id, PUT /purchase-orders/:id, POST /purchase-orders/:id/submit, /approve, /fulfill, /cancel
  - Acceptance: actions call the API and update the UI accordingly; error responses are surfaced to the user.

UX, data handling and validations

- Money: show amounts in dollars in the UI (e.g., $10,000.00) but send/receive integer cents via the API. The frontend client must convert between dollars (decimal) and cents (integer) deterministically.
- Client validation: required fields and basic constraints checked client-side; server-side validation remains authoritative.
- Role awareness: the frontend may present approver-only actions when the current user is an approver. For MVP, use a simple client-side toggle (e.g., set role in localStorage) and send X-User-Role header on approve requests. Production should integrate with real auth.
- Accessibility: basic accessible form labels and keyboard-focus order. Keep UI simple and navigable.

Testing & E2E

- Unit tests: use Vitest + React Testing Library for key components (POList, POCreateForm, PODetail). Include happy-path tests and a couple of edge cases (empty lists, validation errors).
- E2E tests: use Playwright to run a simple flow: create PO → submit → approve (if required) → fulfill, validating UI state transitions and notifications. Use the existing server test harness to run backend during E2E.

API client

- Provide a small typed API client module (frontend) that wraps calls to the backend and handles cents/dollars conversion, errors, and header injection (X-User-Role). File: `web/src/api.ts`.

Deliverables for the UI

- Vite + React + TypeScript app scaffold under `web/` (or `frontend/`) with scripts in `package.json` to start and build the frontend.
- `web/src/pages/POList.tsx`, `web/src/pages/POCreate.tsx`, `web/src/pages/PODetail.tsx` and a small router.
- `web/src/api.ts` — typed client for the PO endpoints.
- Unit tests for components and at least one Playwright E2E test that exercises the full PO lifecycle.

Timeline update (adds UI work)

- Frontend scaffold & API client: 1 day
- Frontend components & unit tests: 1–2 days
- E2E Playwright tests: 1 day

Notes

- For fast iteration, the frontend can run separately in dev (with CORS allowed by the backend), or be built and served as static files by the backend. Start with separate dev servers for simplicity.
- Keep the frontend minimal and focused on the API contract; the UI is a thin client that surfaces the backend functionality.
