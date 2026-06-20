# Schedula — Frontend

Angular 20 web app for Schedula, an appointment booking platform. Customers book services, admins manage everything.

**Stack:** Angular 20 · TypeScript 5 · SCSS · Angular Material

**Backend:** [schedula-backend](https://github.com/abdulrahman-muhammed-07/schedula-backend) — Laravel 12 REST API

---

## What It Does

- Customers browse services, pick an employee, choose an available time slot, and book — no account required
- Registered customers manage their appointments and cancellations
- Admins manage employees, services, schedules, and all appointments from a dashboard

---

## Local Setup

```bash
git clone git@github-personal:abdulrahman-muhammed-07/schedula-frontend.git
cd schedula-frontend
npm install
ng serve
```

Runs on `http://localhost:4200`. Expects the backend running at `http://localhost:8000`.

---

## Branching Strategy

| Branch | Purpose |
|--------|---------|
| `master` | Production — only merges from `staging` |
| `staging` | Pre-production testing |
| `develop` | Integration branch — feature branches merge here |
| `feat/*` | New features |
| `fix/*` | Bug fixes |
| `hotfix/*` | Emergency production fixes (branch from `master`) |

---

## Screens (Planned)

| Screen | Route | Status |
|--------|-------|--------|
| Service listing | `/` | ⏳ Pending |
| Employee selection | `/services/:id/employees` | ⏳ Pending |
| Availability + booking form | `/book/:empId/:svcId` | ⏳ Pending |
| Confirmation | `/confirmation/:uuid` | ⏳ Pending |
| Login | `/login` | ⏳ Pending |
| Register | `/register` | ⏳ Pending |
| My appointments | `/my/appointments` | ⏳ Pending |
| Admin dashboard | `/admin` | ⏳ Pending |
| Admin appointments | `/admin/appointments` | ⏳ Pending |
| Admin employees | `/admin/employees` | ⏳ Pending |
| Admin services | `/admin/services` | ⏳ Pending |

---

## Project Docs

| File | What it covers |
|------|---------------|
| [`docs/ROADMAP.md`](docs/ROADMAP.md) | Phase-by-phase plan to production |
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | Folder structure, routing, state, API layer |
