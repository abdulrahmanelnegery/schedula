# Schedula

[![CI](https://github.com/abdulrahmanelnegery/schedula/actions/workflows/ci.yml/badge.svg)](https://github.com/abdulrahmanelnegery/schedula/actions/workflows/ci.yml)

Angular 20 web app for Schedula, an appointment booking platform. Customers book a service with the right person at a time that is really free; admins run the staff, services, working hours and bookings.

**Stack:** Angular 20 (standalone components, signals, new control flow) · TypeScript 5 (strict) · SCSS · Jest

**API:** [schedula-api](https://github.com/abdulrahmanelnegery/schedula-api) (Laravel 12, Sanctum)

---

## What It Does

**Customers**
- Browse services, pick who does it, then pick a free time from a 14-day strip. No account needed.
- Get a confirmation with a booking reference; find any booking later by reference and email.
- With an account: see upcoming and past bookings, cancel, or move a booking to another free time.
- Register, sign in, and reset a forgotten password by email.

**Admins**
- Dashboard: today, this week, revenue this week, bookings waiting for confirmation, busiest staff this month.
- Appointments: filter by status, employee and day; change a booking's status in place (a cancellation emails the customer).
- Employees: add, edit, delete, and choose which services each person offers.
- Working hours: weekly schedules per date range, and time off blocks.
- Services: title, length and price.

---

## How It Is Built

| Concern | Approach |
|---------|----------|
| Routing | Every page is lazy loaded (`loadComponent`); route params bind straight to component inputs (`withComponentInputBinding`). |
| Auth | `AuthService` keeps the user in signals and the Sanctum token in `localStorage`. Guards for signed-in, admin and guest-only pages; `returnUrl` only accepts in-app paths. |
| HTTP | Functional interceptors: the token is sent only to the API host, and an expired token ends the session and opens sign in. Laravel validation errors map to per-field messages. |
| Times | Slots are shown in the business's own time zone, read from the offset the API sends, so 09:00 reads 09:00 for every visitor. |
| Double booking | The API refuses a taken slot (row lock + availability check). The booking page shows its answer if someone else took the time first. |
| Styling | One mobile-first stylesheet; light and dark follow the system setting. |
| Code quality | ESLint with Angular and template accessibility rules, Prettier formatting; both run in CI. |

Pages call feature services (`BookingService`, `AdminService`, `AuthService`), which call one `ApiService`; only that class touches `HttpClient`. Folder layout, how the parts talk to each other and the patterns used: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

---

## Local Setup

Start the API first ([schedula-api README](https://github.com/abdulrahmanelnegery/schedula-api#readme)); it seeds `admin@demo.com` and `customer@demo.com`, both with password `password`.

```bash
git clone https://github.com/abdulrahmanelnegery/schedula.git
cd schedula
npm ci
npm start
```

Opens on `http://localhost:4200` and talks to the API at `http://localhost:8000/api/v1` (set in `src/environments/environment.development.ts`).

| Command | What it does |
|---------|--------------|
| `npm start` | Dev server with the development environment |
| `npm test` | Unit tests (Jest + jsdom, no browser needed) |
| `npm run test:ci` | Tests with coverage, as CI runs them |
| `npm run build` | Production build into `dist/schedula/browser` |
| `npm run lint` | ESLint |
| `npm run format:check` | Prettier check (`npm run format` to fix) |

---

## Tests

31 unit tests in 7 suites, all passing: auth session, interceptors, guards, error mapping, time formatting, safe redirects, the slot picker, the booking page (including the "slot taken meanwhile" answer) and the app shell. CI runs lint, the format check, the tests and a production build on every push and pull request.

---

## Deployment

The production build calls the API at `/api/v1` on its own domain, so the app and the API sit behind one web server with no CORS. [`deploy/nginx.conf`](deploy/nginx.conf) is an example site: static files with a fallback to `index.html`, and `/api/` proxied to Laravel.

---

## Current Status

| Area | Status |
|------|--------|
| Project scaffold (Angular 20, standalone) | ✅ Done |
| HTTP layer + interceptors | ✅ Done |
| Auth service + guards | ✅ Done |
| Service listing page | ✅ Done |
| Employee selection page | ✅ Done |
| Availability picker + booking form | ✅ Done |
| Booking confirmation + lookup | ✅ Done |
| Login / register / password reset | ✅ Done |
| My appointments, cancel, reschedule | ✅ Done |
| Admin dashboard | ✅ Done |
| Admin: appointments, employees, services, working hours | ✅ Done |
| Responsive / mobile layout, dark mode | ✅ Done |
| Unit tests + CI | ✅ Done |
| Production deployment | ⏳ Pending |

---

## Screens

| Screen | Route |
|--------|-------|
| Service listing | `/` |
| Employee selection | `/services/:id/employees` |
| Availability + booking form | `/book/:empId/:svcId` |
| Confirmation | `/confirmation/:uuid` |
| Find a booking | `/lookup` |
| Login | `/login` |
| Register | `/register` |
| Forgot / reset password | `/forgot-password`, `/reset-password` |
| My appointments | `/my/appointments` |
| Admin dashboard | `/admin` |
| Admin appointments | `/admin/appointments` |
| Admin employees | `/admin/employees` |
| Admin working hours | `/admin/employees/:id` |
| Admin services | `/admin/services` |

---

## Branching Strategy

| Branch | Purpose |
|--------|---------|
| `master` | Production |
| `staging` | Pre-production testing |
| `develop` | Integration; feature branches merge here |
| `feat/*`, `fix/*` | Features and fixes |
| `hotfix/*` | Emergency fixes branched from `master` |

---

## Project Docs

| File | What it covers |
|------|---------------|
| [`docs/ROADMAP.md`](docs/ROADMAP.md) | Phase-by-phase plan to production |
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | Folder structure, routing, state, API layer |
