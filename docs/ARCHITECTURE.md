# Frontend Architecture

---

## Stack

| Layer | Technology |
|-------|-----------|
| Framework | Angular 20 (standalone components) |
| Language | TypeScript 5 |
| Styling | SCSS + Angular Material (planned) |
| HTTP | Angular `HttpClient` with interceptors |
| State | Signals + services (no NgRx) |
| Tests | Jest (unit) · Playwright (e2e, Phase 6) |
| Build | Angular CLI 20 |

---

## Folder Structure

```
src/
├── app/
│   ├── core/                    ← singletons: auth, http, interceptors, guards
│   │   ├── services/
│   │   │   ├── auth.service.ts
│   │   │   └── api.service.ts
│   │   ├── interceptors/
│   │   │   ├── token.interceptor.ts
│   │   │   └── error.interceptor.ts
│   │   └── guards/
│   │       ├── auth.guard.ts
│   │       └── admin.guard.ts
│   │
│   ├── shared/                  ← reusable UI components, pipes, directives
│   │   ├── components/
│   │   └── pipes/
│   │
│   ├── features/                ← lazy-loaded feature modules, one folder per route
│   │   ├── booking/             ← public booking flow (services → employee → slot → confirm)
│   │   ├── auth/                ← login, register, password reset
│   │   ├── customer/            ← my appointments
│   │   └── admin/               ← admin dashboard, management pages
│   │
│   ├── models/                  ← TypeScript interfaces matching API responses
│   │   ├── service.model.ts
│   │   ├── employee.model.ts
│   │   ├── appointment.model.ts
│   │   ├── user.model.ts
│   │   └── slot.model.ts
│   │
│   ├── app.config.ts            ← provideHttpClient, provideRouter, interceptors
│   ├── app.routes.ts            ← top-level route definitions
│   └── app.ts                   ← root component (shell only, router-outlet)
│
├── environments/
│   ├── environment.ts           ← production: { apiUrl: '/api/v1' } (same domain as the API)
│   └── environment.development.ts ← { apiUrl: 'http://localhost:8000/api/v1' } (used by ng serve)
│
└── main.ts
```

---

## Routing Structure

```
/                       → BookingModule → service listing
/services/:id/employees → BookingModule → employee selection
/book/:empId/:svcId     → BookingModule → availability + booking form
/confirmation/:uuid     → BookingModule → success page
/login                  → AuthModule
/register               → AuthModule
/forgot-password        → AuthModule
/my/appointments        → CustomerModule (AuthGuard)
/my/appointments/:uuid  → CustomerModule (AuthGuard)
/admin                  → AdminModule (AdminGuard)
/admin/appointments     → AdminModule (AdminGuard)
/admin/employees        → AdminModule (AdminGuard)
/admin/services         → AdminModule (AdminGuard)
```

---

## API Communication

All API calls go through `ApiService` which wraps `HttpClient` and reads `environment.apiUrl`.

```ts
// Example usage in a feature service
getServices(): Observable<Service[]> {
  return this.api.get<Service[]>('/services');
}
```

`TokenInterceptor` reads the token from `localStorage` and appends `Authorization: Bearer {token}` automatically. No endpoint needs to know about auth headers.

---

## State Management

No store. Signals + service-level `signal()` for:
- `AuthService.currentUser` — user object or null
- `AuthService.isAuthenticated` — computed from above
- Page-level state stays inside the component

---

## API Models

All models mirror the backend API response shape exactly. See `docs/API.md` in `schedula-api` for field definitions.

```ts
// src/app/models/appointment.model.ts
export interface Appointment {
  uuid: string;
  status: 'pending' | 'confirmed' | 'canceled' | 'completed' | 'no_show';
  name: string;
  email: string;
  starts_at: string;
  ends_at: string;
  canceled_at: string | null;
  employee: Employee;
  service: Service;
}
```
