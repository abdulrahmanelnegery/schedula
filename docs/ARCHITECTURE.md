# Frontend Architecture

---

## Stack

| Layer | Technology |
|-------|-----------|
| Framework | Angular 20 (standalone components) |
| Language | TypeScript 5 |
| Styling | One mobile-first SCSS stylesheet, light and dark from the system setting |
| HTTP | Angular `HttpClient` with interceptors |
| State | Signals + services (no NgRx) |
| Tests | Jest + jsdom (unit) |
| Lint and format | ESLint (angular-eslint, template accessibility rules) · Prettier, both checked in CI |
| Build | Angular CLI 20 |

---

## Folder Structure

```
src/app/
├── core/                       ← app-wide singletons, no UI
│   ├── api.service.ts          ← the only class that touches HttpClient
│   ├── auth.service.ts         ← signed-in user (signals) + token
│   ├── booking.service.ts      ← public booking and customer calls
│   ├── admin.service.ts        ← admin calls
│   ├── guards.ts               ← authGuard, adminGuard, guestGuard
│   └── interceptors.ts         ← tokenInterceptor, unauthorizedInterceptor
├── shared/                     ← reusable UI and helpers
│   ├── slot-picker.component.ts ← loads free times via BookingService, emits the pick
│   ├── status-badge.component.ts
│   ├── biz-date.pipe.ts, dates.ts
│   └── api-error.ts            ← turns HttpErrorResponse into messages per field
├── features/                   ← one folder per area, every page lazy loaded
│   ├── booking/                ← services → employee → slot → confirmation, guest lookup
│   ├── auth/                   ← login, register, forgot and reset password
│   ├── customer/               ← my appointments (cancel, reschedule)
│   └── admin/                  ← dashboard, appointments, employees + hours, services
├── models/index.ts             ← interfaces matching the API responses
├── app.config.ts               ← router, HttpClient, interceptors
├── app.routes.ts               ← lazy routes, guards, page titles
└── app.ts                      ← shell: header, nav, footer
```

---

## How the Parts Talk to Each Other

```mermaid
flowchart LR
    subgraph features["features/ (lazy pages)"]
        BK["booking/*"]
        AU["auth/*"]
        CU["customer/*"]
        AD["admin/*"]
    end
    subgraph shared["shared/"]
        SP["SlotPickerComponent"]
        SB["StatusBadgeComponent"]
        HP["bizDate pipe, dates, toApiError"]
    end
    subgraph core["core/"]
        BS["BookingService"]
        AS["AdminService"]
        AUS["AuthService<br/>signals + token"]
        API["ApiService"]
        G["guards"]
        I["interceptors"]
    end
    BK --> BS
    CU --> BS
    AU --> AUS
    AD --> AS
    BK --> SP
    CU --> SP
    SP --> BS
    features --> SB
    features --> HP
    BS --> API
    AS --> API
    AUS --> API
    API --> HC["HttpClient"]
    HC --> I
    I --> NET["schedula-api /api/v1"]
    G -.reads.-> AUS
    I -.reads.-> AUS
```

- **Pages never call `HttpClient`.** They call a feature service in `core/`, which calls `ApiService`. Only `ApiService` knows the base URL, so pages and services work with short paths like `/services`.
- **Auth headers and expired sessions are handled once.** `tokenInterceptor` adds the token only to API requests; `unauthorizedInterceptor` ends the session on a 401 and opens sign in with a `returnUrl`, which the login page follows only if it is an in-app path.
- **Routes decide who may open a page.** `authGuard`, `adminGuard` and `guestGuard` are on the routes, so pages do not check roles themselves.
- **State lives in signals.** `AuthService` exposes `currentUser`, `isAuthenticated` and `isAdmin`; each page keeps its own state in local signals. There is no global store.
- **Shared code depends on nothing in `features/`**, and `core/` depends on nothing in `features/` or `shared/` UI.

## Patterns Used

| Pattern | Where | Why |
|---|---|---|
| Facade | `BookingService`, `AdminService`, `AuthService` over `ApiService` | Pages ask for what they need in domain words, not URLs |
| Adapter | `ApiService` over `HttpClient`, `toApiError()` | One place for the base URL and for turning Laravel errors into messages |
| Chain of responsibility | functional interceptors | Each concern (token, 401) is one small link in the request chain |
| Guard | functional route guards | Access rules sit on the routes |
| Observer | signals and `computed()` | The header and pages update when the user changes |
| Input/output components | `StatusBadgeComponent` (inputs only), `SlotPickerComponent` (inputs in, chosen slot out) | Reused on the booking and reschedule screens without knowing which page holds them |

---

## Routing Structure

```mermaid
flowchart TD
    ROOT["/"] --> SL["services list"]
    ROOT --> EMP["/services/:id/employees"]
    ROOT --> BOOK["/book/:empId/:svcId"]
    ROOT --> CONF["/confirmation/:uuid"]
    ROOT --> LK["/lookup"]
    ROOT --> GUEST["guestGuard"]
    GUEST --> LOGIN["/login"]
    GUEST --> REG["/register"]
    ROOT --> PW["/forgot-password, /reset-password"]
    ROOT --> AUTH["authGuard"]
    AUTH --> MY["/my/appointments"]
    ROOT --> ADM["adminGuard: /admin (AdminShellComponent)"]
    ADM --> DASH["'' dashboard"]
    ADM --> APPT["appointments"]
    ADM --> EMPS["employees"]
    ADM --> HRS["employees/:id (working hours)"]
    ADM --> SVC["services"]
```

Any other path goes back to `/`. Each route sets the page title, and route parameters bind straight to component inputs.

---

## API Models

All models mirror the backend API response shape. See `docs/API.md` in `schedula-api` for field definitions. `core/api-contract.spec.ts` checks that every call the app makes matches a route the API has; see [Tests](TESTS.md).

```ts
// src/app/models/index.ts
export interface Appointment {
  uuid: string;
  status: 'pending' | 'confirmed' | 'canceled' | 'completed' | 'no_show';
  name: string;
  email: string;
  starts_at: string;
  ends_at: string;
  canceled_at: string | null;
  rescheduled_at: string | null;
  employee?: Employee;
  service?: Service;
}
```

---

## More

- [User stories](USER-STORIES.md) with acceptance criteria
- [Flows](FLOWS.md): booking, the request pipeline, guards, sign in, cancel and move, admin status changes, working hours
- [Tests and build](TESTS.md): measured numbers
