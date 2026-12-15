# Frontend Roadmap

Mirrors the backend phases. Frontend work starts after Phase 1 (backend complete) is done.

---

## Where it stands

Phases 1 to 5 are built and covered by unit tests (Jest). Errors show inline next to the form or page instead of as toasts. What is left is deployment (6.6) and polish items 6.2 and 6.3.

---

## Phase 1 — Foundation

*Goal: project can talk to the API, navigate routes, and handle auth.*

### 1.1 Environments
- `src/environments/environment.ts` and `environment.prod.ts` with correct API URLs

### 1.2 HTTP layer
- `HttpClient` set up in `app.config.ts`
- `TokenInterceptor` — attaches Bearer token to all requests
- `ErrorInterceptor` — handles 401 redirect, 422 field errors, 500 toast

### 1.3 Auth service + storage
- `AuthService` with `currentUser` signal
- Token persisted in `localStorage`
- `isAuthenticated()`, `isAdmin()` helpers

### 1.4 Route setup
- Root route config with lazy loading per feature
- `AuthGuard`, `AdminGuard`, `GuestGuard`

### 1.5 Core models (TypeScript interfaces)
- `Service`, `Employee`, `Appointment`, `User`, `Slot` — match API response shapes exactly

---

## Phase 2 — Auth Pages

### 2.1 Login page (`/login`)
### 2.2 Register page (`/register`)
### 2.3 Forgot password (`/forgot-password`)
### 2.4 Reset password (`/reset-password`)

---

## Phase 3 — Public Booking Flow

*This is the primary user journey — most important to get right.*

### 3.1 Service listing (`/`)
- Fetch + display all services
- Each card: name, duration, price, "Book" button

### 3.2 Employee selection (`/services/:id/employees`)
- Filtered employee cards for the chosen service

### 3.3 Availability picker (`/book/:employeeId/:serviceId`)
- Date picker → fetch slots from API
- Display slots as time buttons
- On slot select → show booking form

### 3.4 Booking form + submit
- Name, email fields (pre-filled if logged in)
- Submit → `POST /appointments`
- On success → booking confirmation page

### 3.5 Confirmation page
- Appointment summary, UUID reference, "View my appointments" link

---

## Phase 4 — Customer Area

### 4.1 My appointments list (`/my/appointments`)
### 4.2 Appointment detail (`/my/appointments/:uuid`)
### 4.3 Cancel appointment flow (dialog → API call → status update)

---

## Phase 5 — Admin Dashboard

### 5.1 Layout — admin sidebar + shell
### 5.2 Dashboard stats page (`/admin`)
### 5.3 Appointments management (`/admin/appointments`)
- Filterable table, status update inline
### 5.4 Employees management (`/admin/employees`)
- List, create, edit, delete
### 5.5 Services management (`/admin/services`)
- List, create, edit, delete
### 5.6 Employee schedule management (`/admin/employees/:id/schedule`)
- Working hours per day, exclusion blocks

---

## Phase 6 — Polish & Deployment

### 6.1 Responsive layout — mobile-first booking flow
### 6.2 Loading states and skeleton screens
### 6.3 Toast notifications for all actions
### 6.4 Nginx config for Angular SPA (fallback to `index.html`)
### 6.5 GitHub Actions CI — `ng build` on push
### 6.6 GitHub Actions CD — deploy dist to droplet

---

## Milestone Summary

| Phase | Description | Status |
|-------|-------------|--------|
| Phase 1 | Foundation — HTTP, auth, routes | ✅ Done |
| Phase 2 | Auth pages | ✅ Done |
| Phase 3 | Public booking flow | ✅ Done |
| Phase 4 | Customer area | ✅ Done (details and reschedule open inline in the list; no separate detail page) |
| Phase 5 | Admin dashboard | ✅ Done (working hours at `/admin/employees/:id`) |
| Phase 6 | Polish + deployment | 🟡 Responsive layout, dark mode, CI and an nginx example done; toasts, skeleton screens and CD to a server pending |
