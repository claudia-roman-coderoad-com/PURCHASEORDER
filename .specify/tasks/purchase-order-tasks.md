Purchase Order Implementation Tasks — Phased Plan

This file converts the feature spec and implementation plans into small, actionable tasks grouped into phases. Follow phases sequentially; each phase has clear acceptance criteria and estimated effort.

Overarching rules

- Contract-first: finish Phase 0 before building the implementation to minimize rework.
- Library-first: prefer implementing the service + repo before the HTTP wiring.
- Tests required: unit + integration for backend; unit + E2E for frontend. Use in-memory SQLite for fast CI.

Phase 0 — Contract & Setup (in-progress)

0.1 Finalize OpenAPI contract

- File: `openapi.yaml`
- Work: Ensure all endpoints, schemas, and examples from the feature spec are in `openapi.yaml`.
- Estimate: 1–2 hours
- Acceptance: `openapi.yaml` documents all endpoints and passes `swagger-cli validate`.

  0.2 Add dev/test dependencies & scripts

- Files: `package.json`, `tsconfig.json`
- Work: Add Vitest, @types/node, node-fetch (or use global fetch), ts-node-dev, and scripts: `test`, `test:watch`, `dev`, `start`.
- Estimate: 0.5–1 hour
- Acceptance: `npm test` runs and returns (even if tests fail because implementation is missing).

Phase 1 — Contract Tests & Test Harness

1.1 Contract tests (Vitest)

- Files: `test/api.test.ts`
- Work: Write contract tests that assert request/response shapes and basic lifecycle expectations (create, submit, approve flows). Tests should be runnable against a test server.
- Estimate: 2–4 hours
- Acceptance: Tests execute (may fail) and precisely document expected behavior.

  1.2 Test server harness

- Files: `src/api/server.test.ts` or test lifecycle hooks
- Work: Provide a small harness to start/stop the Express server with an in-memory DB during tests. Keep harness lightweight and suitable for CI.
- Estimate: 1–2 hours
- Acceptance: Tests can programmatically start and stop the server and use a fresh DB for each test run.

Phase 2 — Storage & Repositories

2.1 DB helper & migrations

- Files: `src/lib/db.ts`, `migrations/0001_init.sql`
- Work: Implement SQLite helper with `getDb(path?: string)` and migration to create tables.
- Estimate: 1–2 hours
- Acceptance: Code can initialize an in-memory DB and run queries.

  2.2 Repository implementation

- Files: `src/lib/repos/purchaseOrderRepo.ts`
- Work: Implement create/get/list/update/upsertLineItems/setStatus using transactions and prepared statements.
- Estimate: 4 hours
- Acceptance: Repo unit tests pass against in-memory DB.

Phase 3 — Domain & Events

3.1 Service layer

- Files: `src/lib/purchaseOrders.ts`
- Work: Implement domain functions (createPO, submitPO, approvePO, fulfillPO, cancelPO), compute totals, set timestamps, determine approvalRequired.
- Estimate: 6–10 hours
- Acceptance: Unit tests cover happy path and invalid transitions; events emitted for submission/approval.

  3.2 Event/Notification adapter

- Files: `src/lib/notifications.ts`
- Work: Add in-memory EventEmitter adapter and Nodemailer stub. Ensure `po.submitted` triggers `supplier.notification` event.
- Estimate: 2 hours
- Acceptance: Tests can subscribe to `supplier.notification` and assert payloads.

Phase 4 — HTTP Routes & Server

4.1 Express routes

- Files: `src/api/routes.ts`
- Work: Implement routes mapping to service layer. Validate input and map domain errors to HTTP codes. Add header-based approver checks in the HTTP layer.
- Estimate: 4 hours
- Acceptance: Routes meet contract and return appropriate HTTP statuses.

  4.2 Server bootstrap

- Files: `src/api/server.ts`
- Work: Build server start/stop functions usable by CLI and tests (for harness).
- Estimate: 1–2 hours
- Acceptance: Server starts and serves routes; graceful shutdown supported by tests.

Phase 5 — Integration Tests & Contract Validation

5.1 Integration tests

- Files: `test/integration/*.test.ts`
- Work: Extend contract tests into full integration tests using the real service and repo code with an in-memory SQLite DB. Verify all lifecycle flows and notifications.
- Estimate: 6–8 hours
- Acceptance: Integration tests pass locally.

Phase 6 — Frontend (Scaffold → Components)

6.1 Frontend scaffold

- Files: `web/` or `src/web/`
- Work: Create Vite + React + TypeScript app with proxy to backend.
- Estimate: 2–4 hours
- Acceptance: Dev server serves placeholder app.

  6.2 API client & Context

- Files: `web/src/api.ts`, `web/src/contexts/POContext.tsx`
- Work: Implement typed client and context.
- Estimate: 4 hours
- Acceptance: Components can fetch and display PO list.

  6.3 Components

- Files: `web/src/components/**`
- Work: Implement forms and detail pages.
- Estimate: 8–12 hours
- Acceptance: Manual flows work; unit tests cover key UI logic.

Phase 7 — E2E & CI

7.1 Playwright E2E

- Files: `e2e/` or `web/e2e/`
- Work: Implement E2E flows and fixtures.
- Estimate: 6–8 hours
- Acceptance: E2E runs in CI and passes.

  7.2 CI pipeline & docs

- Files: `.github/workflows/ci.yml`, `README.md`
- Work: Configure CI to run tests and E2E; document setup.
- Estimate: 4 hours
- Acceptance: PRs trigger CI and report statuses.

Phase 8 — Polish & Follow-ups

- Add optimistic locking, multi-currency support, PO numbering, and production notification adapters as separate follow-ups.

Developer commands (examples)

Run backend tests

```bash
npm install
npm test
```

Start backend dev server

```bash
npm run dev
```

Run frontend dev server (if using `web/`)

```bash
cd web
npm install
npm run dev
```

Acceptance and handoff

- When Phase 5 integration tests pass and frontend E2E are green, create a PR describing implementation decisions and link to `.specify/features/purchase-order.md` and this tasks file.
