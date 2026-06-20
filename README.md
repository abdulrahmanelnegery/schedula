# Booking Frontend

Angular 20 web app for the appointment booking platform. Customers book services, admins manage everything.

**Stack:** Angular 20 · TypeScript 5 · SCSS · Angular Material

**Backend:** [booking-backend](https://github.com/abdulrahman-muhammed-07/booking-backend) — Laravel 12 REST API

---

## What It Does

- Customers browse services, pick an employee, choose an available time slot, and book — no account required
- Registered customers manage their appointments and cancellations
- Admins manage employees, services, schedules, and all appointments from a dashboard

---

## Local Setup

```bash
git clone git@github.com:abdulrahman-muhammed-07/booking-frontend.git
cd booking-frontend
npm install
ng serve
```

Runs on `http://localhost:4200`. Expects the backend running at `http://localhost:8000`.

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

---

## Development Status

Currently a clean Angular 20 scaffold. Active development starts after the backend Phase 1 is complete.

See [`docs/ROADMAP.md`](docs/ROADMAP.md) for the full plan.
