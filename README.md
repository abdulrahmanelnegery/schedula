# Schedula

Angular 20 web app for Schedula, an appointment booking platform. Customers book services, admins manage everything.

**Stack:** Angular 20 · TypeScript 5 · SCSS

**API:** [schedula-api](https://github.com/abdulrahman-muhammed-07/schedula-api) — Laravel 12

**Local workspace:** `~/Apps/personal/Schedula/`

---

## What It Does

- Customers browse services, pick an employee, choose an available time slot, and book — no account required
- Registered customers manage their appointments and cancellations
- Admins manage employees, services, schedules, and all appointments from a dashboard

---

## Local Setup

```bash
git clone git@github-personal:abdulrahman-muhammed-07/schedula.git
cd schedula
npm install
ng serve
```

Runs on `http://localhost:4200`. Requires the API running at `http://localhost:8000`.

---

## Branching Strategy

| Branch | Purpose |
|--------|---------|
| `master` | Production — merges from `staging` only |
| `staging` | Pre-production testing |
| `develop` | Integration — feature branches merge here |
| `feat/*` | New features |
| `fix/*` | Bug fixes |
| `hotfix/*` | Emergency fixes branched from `master` |

---

## Current Status

| Area | Status |
|------|--------|
| Project scaffold (Angular 20, standalone) | ✅ Done |
| HTTP layer + interceptors | ⏳ Pending |
| Auth service + guards | ⏳ Pending |
| Service listing page | ⏳ Pending |
| Employee selection page | ⏳ Pending |
| Availability picker + booking form | ⏳ Pending |
| Booking confirmation page | ⏳ Pending |
| Login / register pages | ⏳ Pending |
| My appointments | ⏳ Pending |
| Cancel appointment flow | ⏳ Pending |
| Admin dashboard | ⏳ Pending |
| Admin — employees, services, schedules | ⏳ Pending |
| Responsive / mobile layout | ⏳ Pending |
| Production deployment | ⏳ Pending |

---

## Screens

| Screen | Route |
|--------|-------|
| Service listing | `/` |
| Employee selection | `/services/:id/employees` |
| Availability + booking form | `/book/:empId/:svcId` |
| Confirmation | `/confirmation/:uuid` |
| Login | `/login` |
| Register | `/register` |
| My appointments | `/my/appointments` |
| Admin dashboard | `/admin` |
| Admin appointments | `/admin/appointments` |
| Admin employees | `/admin/employees` |
| Admin services | `/admin/services` |

---

## Project Docs

| File | What it covers |
|------|---------------|
| [`docs/ROADMAP.md`](docs/ROADMAP.md) | Phase-by-phase plan to production |
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | Folder structure, routing, state, API layer |
