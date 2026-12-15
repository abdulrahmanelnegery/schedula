# Schedula

[![CI](https://github.com/abdulrahmanelnegery/schedula/actions/workflows/ci.yml/badge.svg)](https://github.com/abdulrahmanelnegery/schedula/actions/workflows/ci.yml)

Angular 20 web app for Schedula, an appointment booking platform. Customers book a service with the right person at a time that is really free; admins run the staff, services, working hours and bookings.

**Identity:** plum and rose on warm paper, Fraunces for headings and Figtree for text (bundled through `@fontsource`, no font requests), a clock-face mark in `src/app/shared/brand.component.ts` and `public/favicon.svg`. Light and dark follow the system setting.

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

```mermaid
flowchart LR
    pages["Pages<br/>features/*, lazy"] --> svc["BookingService · AdminService · AuthService"]
    pages --> shared["shared/<br/>slot picker, pipes, error mapping"]
    svc --> api["ApiService<br/>only class using HttpClient"]
    api --> ic["interceptors<br/>token, 401"]
    ic --> be["schedula-api<br/>Laravel 12"]
    guards["route guards"] -.-> pages
```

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

75 unit tests in 10 files, all passing (measured 2026-12-15):

- **API contract:** each of the 32 calls the app makes is checked against the routes `schedula-api` has, method, path and query, so a renamed endpoint fails in CI and not in a user's browser.
- **Pages:** booking (including the "slot taken meanwhile" answer), my appointments (cancel, move, paging), admin appointments (filters, status changes, a refused change puts the row back).
- **Core:** auth session, guards, interceptors, error mapping, time formatting, safe redirects, the slot picker and the app shell.

Line coverage is 51 %: every service, guard and interceptor is at 100 %, and the admin employees, hours and services pages have no tests yet. CI runs lint, the format check, the tests and a production build on every push and pull request. Numbers, charts and coverage per area: [`docs/TESTS.md`](docs/TESTS.md).

![75 of 75 unit tests passed](docs/screenshots/tests.png)

The production build puts every page in its own chunk; the first load is 319.98 kB raw and 91.81 kB compressed. Screenshots of the pages themselves aren't here yet: they need a browser opened on the app running locally, which the environment these docs were made in doesn't allow. The build and test captures are real runs.

![Lint and format check clean, production build output](docs/screenshots/build.png)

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
| Unit tests + CI (75 tests, API contract check) | ✅ Done |
| Production deployment | ⏳ Pending |

---

## Screens

Captured by Playwright from the real app (`e2e/screenshots.mjs`, run by the Page screenshots workflow) against recorded API responses from the seeded demo salon.

**Pick a service.** Price, length and who offers it.

![Services](docs/screenshots/pages/01-services.png)

**Choose who.**

![Choose a person](docs/screenshots/pages/02-choose-person.png)

**Pick a free time and fill in your details.**

![Pick a time](docs/screenshots/pages/03-pick-a-time.png)

**Booked, with a reference to find it later.**

![Booked](docs/screenshots/pages/04-booked.png)

**My appointments.**

![My appointments](docs/screenshots/pages/05-my-appointments.png)

**Admin:** dashboard, appointments, employees, working hours and services.

![Admin dashboard](docs/screenshots/pages/06-admin-dashboard.png)

![Admin appointments](docs/screenshots/pages/07-admin-appointments.png)

![Admin employees](docs/screenshots/pages/08-admin-employees.png)

![Working hours](docs/screenshots/pages/09-admin-working-hours.png)

![Admin services](docs/screenshots/pages/10-admin-services.png)

Dark mode and a phone:

<p>
  <img src="docs/screenshots/pages/dark-admin-dashboard.png" alt="Admin dashboard in dark mode" width="520">
</p>
<p>
  <img src="docs/screenshots/pages/mobile-01-services.png" alt="Services on a phone" width="260">
  <img src="docs/screenshots/pages/mobile-02-pick-a-time.png" alt="Picking a time on a phone" width="260">
</p>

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
| [`docs/USER-STORIES.md`](docs/USER-STORIES.md) | What guests, customers and admins can do, with acceptance criteria |
| [`docs/FLOWS.md`](docs/FLOWS.md) | 7 Mermaid diagrams: booking, the request pipeline, guards, sign in, cancel and move, admin status changes, working hours |
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | Folder structure, how the parts talk, patterns, routing |
| [`docs/TESTS.md`](docs/TESTS.md) | Measured test counts, coverage and bundle size per page, with charts |
| [`docs/ROADMAP.md`](docs/ROADMAP.md) | Phase-by-phase plan to production |
