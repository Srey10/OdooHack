# AssetFlow — Enterprise Asset & Resource Management

A centralized platform to register, allocate, book, maintain and audit physical assets and shared resources — replacing scattered spreadsheets with a single source of truth. Full asset lifecycle, conflict-safe allocation, overlap-free booking, an approval-driven maintenance workflow, physical audit cycles, role-based access, and live analytics.

## Highlights

- **Full asset lifecycle** — every asset moves through Available → Allocated → Under Maintenance → Lost/Retired/Disposed with a complete, immutable audit trail.
- **Conflict-safe allocation** — double-allocation is blocked at the API; already-held assets route through an approval-based transfer request instead.
- **Overlap-free booking** — time-slot validation stops two people reserving the same room, vehicle or device.
- **Approval-driven maintenance** — Pending → Approved → Technician Assigned → In Progress → Resolved, with asset status kept in sync at each step.
- **Physical audits** — verification cycles scoped by department, location or the whole register; missing items are marked lost and damaged items flagged on close.
- **Role-based workflows** — Admin, Asset Manager, Dept. Head and Employee. Roles are granted by an admin, never self-assigned.
- **Live dashboard & reports** — KPIs, overdue returns, utilization ranking, portfolio value by department and booking-demand heatmap.

## Tech stack

- **Backend** — Node.js, Express, better-sqlite3 (embedded SQLite), JWT auth, bcrypt password hashing.
- **Frontend** — React 18, Vite, React Router, Tailwind CSS. Custom inline-SVG icon set — no heavy UI dependencies.
- **Database** — a single SQLite file (`server/assetflow.db`), auto-created and seeded with realistic demo data on first run.

## Prerequisites

- Node.js 18 or newer (includes npm).

## Running locally

The app has two parts — an API server and a web client. Run each in its own terminal.

### 1. Start the API server

```bash
cd server
npm install
npm start
```

The API runs on http://localhost:4000. On first launch it creates and seeds the database automatically. To reset the data at any time, delete `server/assetflow.db` and restart.

### 2. Start the web client

```bash
cd client
npm install
npm run dev
```

The app opens on http://localhost:5173 and proxies API calls to the server. Open that URL in your browser.

## Demo accounts

Sign in with any of the seeded accounts (also listed on the login screen — click to auto-fill):

| Role          | Email                  | Password     |
| ------------- | ---------------------- | ------------ |
| Admin         | admin@assetflow.io     | admin123     |
| Asset Manager | manager@assetflow.io   | manager123   |
| Dept. Head    | head@assetflow.io      | head123      |
| Employee      | priya@assetflow.io     | employee123  |

New sign-ups start as **Employee**; an admin promotes them from the Organization screen.

## What each role can do

- **Admin** — everything, including managing departments, categories, employees and roles, and creating audit cycles.
- **Asset Manager** — register and edit assets, allocate, approve transfers and maintenance, assign technicians, close audits.
- **Dept. Head** — allocate assets and approve transfers for their team.
- **Employee** — view the directory, book shared resources, raise maintenance requests and see their own allocations.

## Project structure

```
odoo/
├── server/               # Express API + SQLite
│   ├── server.js         # All routes, auth, workflow rules
│   ├── db.js             # Schema + demo seed data
│   └── package.json
└── client/               # React + Vite frontend
    ├── src/
    │   ├── pages/        # Dashboard, Assets, Allocation, Booking,
    │   │                 #   Maintenance, Audit, Reports, Activity,
    │   │                 #   Organization, Login
    │   ├── ui.jsx        # Shared UI primitives
    │   ├── icons.jsx     # Inline SVG icon set
    │   ├── store.jsx     # Auth + toast context
    │   ├── api.js        # Fetch wrapper
    │   ├── Layout.jsx    # Sidebar, topbar, notifications
    │   └── App.jsx       # Routes + role guards
    ├── vite.config.js    # Dev server + API proxy
    └── package.json
```

## Production build

To produce an optimized static build of the client:

```bash
cd client
npm run build      # outputs to client/dist
npm run preview    # serve the build locally
```

Set `VITE_API_URL` at build time if the API is hosted somewhere other than the same origin.
