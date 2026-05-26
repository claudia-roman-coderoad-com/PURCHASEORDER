# Purchase Orders — Frontend

This is a minimal Vite + React frontend that consumes the Purchase Order backend.

Quick start

1. Install deps

```bash
cd web
npm install
```

2. Start dev server (proxy to backend at http://localhost:3000)

```bash
npm run dev
```

Notes

- The frontend proxies requests from `/api/*` to the backend. The backend by default listens on port 3000.
- The API client uses `http://localhost:3000` by default; set `VITE_API_BASE` to change.
