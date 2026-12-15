# Tests and Build

Measured on 2026-12-15 with Node 22.23.5, Angular 20.3.25 and Angular CLI 20.3.29. CI runs the same lint, format check, tests and production build on every push and pull request.

| Check | Result | Run with |
|---|---|---|
| Unit tests (Jest + jsdom) | **75 passed** in 10 files, 0 failed | `npm test` |
| ESLint (Angular and template accessibility rules) | 0 problems | `npm run lint` |
| Prettier | every file formatted | `npm run format:check` |
| Production build | first load **319.98 kB** raw, **91.81 kB** sent over the wire | `npm run build` |

Full test run time over three runs: 3.39 s, 3.30 s and 3.88 s. The production build took 2.72 s to 3.48 s across the builds measured that day.

## Screenshots

These are captures of the commands above, run on 2026-12-15. They are terminal captures on purpose: screenshots of the pages themselves need a browser pointed at the app running locally, and the environment this was prepared in can't open a local address in a browser. Taking them in CI with a headless browser is a possible next step.

![75 of 75 unit tests passed in 10 files](screenshots/tests.png)

![Lint and format check clean, production build with every page in its own chunk](screenshots/build.png)

## Tests per file

```mermaid
pie showData
    title Unit tests per file (75)
    "API contract" : 35
    "helpers (dates, errors, redirects)" : 7
    "guards" : 6
    "auth service" : 6
    "my appointments page" : 5
    "admin appointments page" : 4
    "interceptors" : 4
    "slot picker" : 3
    "booking page" : 3
    "app shell" : 2
```

| File | Tests | What it proves |
|---|---|---|
| `core/api-contract.spec.ts` | 35 | Each of the 32 calls in `BookingService`, `AdminService` and `AuthService` uses a method and path that `schedula-api` has (its route list as of 2026-12-15), with the right query parameters; logout revokes the token; the matcher itself rejects a wrong path |
| `shared/helpers.spec.ts` | 7 | Laravel `422` errors become per-field messages; network failures and bare status codes get plain messages; times show in the business's offset; `returnUrl` refuses other sites; password confirmation flags only a real mismatch |
| `core/guards.spec.ts` | 6 | Signed out goes to sign in with `returnUrl`; customers can't open admin; signed-in users skip sign in |
| `core/auth.service.spec.ts` | 6 | Starts signed out; a login keeps the token and user, a failed one doesn't; the session comes back after a reload only with a token; a corrupted stored user is ignored; sign out revokes the token |
| `features/customer/my-appointments.page.spec.ts` | 5 | Only upcoming bookings offer actions; cancel waits for a yes; reschedule sends the new time; API refusals shown; paging |
| `features/admin/appointments.page.spec.ts` | 4 | Opens filtered from the dashboard link with no empty filters; status changes in place; canceling asks first; a refused change puts the row back |
| `core/interceptors.spec.ts` | 4 | Token sent only to the API; a `401` ends the session and opens sign in |
| `shared/slot-picker.component.spec.ts` | 3 | Loads today's free times for the chosen employee and service; emits the pick and clears it when the day changes; shows the API's error |
| `features/booking/book.page.spec.ts` | 3 | Book button waits for a time and a valid form; the request body; the "slot taken" answer |
| `app.spec.ts` | 2 | Header links for guests and signed-in users |

The contract test was checked by breaking it on purpose: renaming the cancel path to `/cancell` made exactly that one test fail.

## Coverage

From `npm run test:ci` on 2026-12-15:

| | Lines | Statements | Functions | Branches |
|---|---|---|---|---|
| All files | 50.99 % | 49.13 % | 42 % | 54.32 % |

Every file in `core/` (services, guards, interceptors) and `shared/` helpers is at 100 % of lines. The pages with the most logic are covered: booking 88.7 %, my appointments 95.7 %, admin appointments 93.9 %. The admin employees, working hours and services pages, the dashboard, and the confirmation and lookup pages have no tests yet.

## Bundle size per page

Every page is a lazy chunk, so a visitor downloads only the pages they open. Raw size of each page's own chunk from the production build (`ng build --verbose`), in kB:

```mermaid
xychart-beta horizontal
    title "Page chunk size (kB, raw)"
    x-axis ["working hours", "admin appointments", "my appointments", "employees", "book", "services (admin)", "confirmation", "reset password", "employee select", "dashboard", "login", "forgot password", "services list", "lookup", "admin shell", "register"]
    y-axis "kB" 0 --> 7
    bar [6.51, 5.63, 5.61, 5.22, 4.23, 4.07, 3.73, 3.17, 2.51, 2.43, 2.23, 2.06, 1.86, 1.18, 0.93, 0.25]
```

The register page is small because it shares its form code with the sign-in page in a common chunk. The first load (Angular, the router, forms and the app shell) is 319.98 kB raw and 91.81 kB compressed, as the build estimates it.

## Not tested yet

- No browser end-to-end tests; pages are rendered in jsdom.
- No tests for the admin employees, working hours, services and dashboard pages, or for confirmation and lookup.
