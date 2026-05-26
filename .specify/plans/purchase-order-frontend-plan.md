Purchase Order Frontend Plan (updated for Browser UI requirement)

Overview

This plan implements the Browser UI added to the Purchase Order spec. The UI is a thin React + TypeScript client that consumes the existing REST API. It prioritizes testability, accessibility and fast iteration. The frontend will live under `web/` (separate package) so it can be developed and served independently in dev, and built as static assets for production if desired.

Tech

- Vite + React + TypeScript
- React Router for navigation
- React Query (optional) or simple fetch wrappers for server calls
- React Context for small shared state cache
- Vitest + React Testing Library for component/unit tests
- Playwright for E2E scenarios

Project layout

- web/
  - package.json (dev/start/build/test scripts)
  - src/
    - pages/POList.tsx
    - pages/POCreate.tsx
    - pages/PODetail.tsx
    - components/POForm.tsx, LineItemRow.tsx, POCard.tsx
    - api/index.ts (typed API client, cents/dollars helpers)
    - context/POContext.tsx
    - styles/ (minimal CSS)
    - tests/ (unit + e2e helpers)

API client contract

- `web/src/api/index.ts` will export typed functions matching the backend contract:
  - createPO(payload)
  - listPOs(filters)
  - getPO(id)
  - updatePO(id, payload)
  - submitPO(id)
  - approvePO(id, approverId)
  - fulfillPO(id)
  - cancelPO(id, details)

- The client will convert dollars <-> cents and expose simple error objects for UI consumption. It will accept an optional `role`/header injector to send `X-User-Role` for approve calls.

Pages & UX (acceptance criteria)

- PO List (`/purchase-orders`)
  - Renders list from GET /purchase-orders with columns: id (clickable), buyerId, supplierId, total (formatted USD), status, createdAt
  - Supports simple filters: buyerId and status (UI inputs trigger client-side query or server-side query param)
  - Empty state: displays friendly message and CTA to create a PO
  - Acceptance: items shown match backend data and filters, clicking an id navigates to PODetail

- PO Create (`/purchase-orders/new`)
  - Form fields: buyerId, supplierId, requester.id, requester.name, dynamic line items (productId, description, quantity, unitPrice in dollars)
  - Client validation: required fields, quantity > 0, unitPrice >= 0
  - On submit: POST /purchase-orders with unitPrice converted to cents; on success navigate to PODetail for created PO
  - Acceptance: form prevents invalid submit, sends correct cents, and navigates to created PO

- PO Detail (`/purchase-orders/:id`)
  - Shows PO details and line items, timestamps, and available actions depending on status
  - Available actions and behavior:
    - Draft: Edit (open form), Submit
    - Submitted: If client has approver role, show Approve; show Cancel
    - Approved: Fulfill, Cancel
    - Fulfilled/Cancelled: read-only
  - Each action triggers the corresponding API and updates UI state
  - Acceptance: state transitions reflect API responses, errors are shown to users

Role handling

- For MVP, simulate role in UI (local toggle or query param). Approve button is shown only when the client indicates approver role. Backend still enforces header check. Later replace with real auth.

Data & money handling

- UI shows monetary values in dollars (formatted). API uses integer cents. API client ensures deterministic conversion (e.g., round cents = Math.round(dollars \* 100)).

Accessibility & UX

- Forms use proper labels and keyboard-focusable elements. Keep color contrast reasonable and use semantic HTML.

Testing strategy

- Unit tests (Vitest + RTL): test POForm validation, conversion of dollars to cents, POList rendering, PODetail action flows. Aim for a few focused happy-path tests + 2–3 edge cases.
- E2E (Playwright): run a scenario that starts backend (test harness), starts frontend in dev or consumes built assets, then performs create → submit → approve (if required) → fulfill and asserts UX transitions.

Dev & run commands (examples)

From repo root, to run frontend dev server:

```bash
cd web
npm install
npm run dev
```

To run unit tests (frontend):

```bash
cd web
npm test
```

To run Playwright E2E (example):

```bash
# ensure backend running (npm run dev in repo root) or use test harness
cd web
npm run e2e
```

Milestones & estimated effort (MVP)

1. Scaffold frontend, API client, routing (4–6 hours)
2. Implement POCreate, POList, PODetail and basic styling (6–12 hours)
3. Client-side validation, role toggle, and notification center stub (2–4 hours)
4. Unit tests + Vitest setup (2–4 hours)
5. Playwright E2E and CI wiring (4–6 hours)

Risks & mitigations

- CORS: backend must allow requests from frontend dev server or use proxy in Vite. Mitigation: document and provide example config.
- Money rounding bugs: mitigate with tests around conversion helper.
- Auth integration later: keep role simulation small and clearly documented.

Deliverables

- `web/` frontend scaffold with scripts in its `package.json`.
- `web/src/api/index.ts` typed client.
- Pages/components: POList, POCreate, PODetail, POForm and LineItemRow.
- Unit tests and at least one Playwright E2E scenario.

Notes

- Start with independent dev servers (fast iteration). Optionally build and serve static files from backend for an integrated dev mode.
- I can start scaffolding the `web/` app now if you want — say "scaffold web" and I'll create the Vite app, typed API client, and the three pages with minimal UI and tests.
