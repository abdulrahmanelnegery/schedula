# User Stories

What each kind of user can do in the web app, with the checks that show it works. Every story points at the page and the service call that carries it; the API side of each call is described in [schedula-api's user stories](https://github.com/abdulrahmanelnegery/schedula-api/blob/master/docs/USER-STORIES.md).

Three kinds of user:

| Who | Signed in? | Can open |
|---|---|---|
| Guest | No | Booking pages, find a booking, sign in, register, password reset |
| Customer | Yes | Everything a guest can, plus My appointments |
| Admin | Yes, with `is_admin` | Everything, plus `/admin` |

---

## Guest

### G1. Choose a service
As a guest, I want to see every service with its length and price, so that I know what I can book.

- `/` lists the services from `GET /services`.
- Each card shows the title, the length in minutes and the formatted price, and opens `/services/:id/employees`.

### G2. Choose who does it
As a guest, I want to pick the person who does the service, so that I book with someone I trust.

- `/services/:id/employees` lists only the employees who offer that service (`GET /employees?service_id=…`).
- Picking one opens `/book/:empId/:svcId`.

### G3. Pick a time that is really free
As a guest, I want to see only the times that are still free, so that I don't book a slot that is taken.

- The slot picker shows a strip of 14 days starting today.
- Picking a day loads `GET /employees/:id/availability?service_id=…&date=…` and shows its slots.
- Changing day clears the chosen time, so the form never sends a time from another day.
- Times are shown in the business's time zone, read from the offset the API sends, so 09:00 reads 09:00 for every visitor.

### G4. Book with my name and email
As a guest, I want to book without an account, so that booking takes a minute.

- Name is required (up to 255 characters) and email must be valid; the button stays disabled until a time is picked and the form is valid.
- `POST /appointments` sends the employee, service, start time, name and email.
- On success the app opens `/confirmation/:uuid` with the booking reference.
- If someone took the time first, the API answers `422` with a message; the page shows it and nothing is lost from the form.
- Laravel validation errors show under the field they belong to.

### G5. Find my booking later
As a guest, I want to look up a booking by its reference and my email, so that I can check it without an account.

- `/lookup` takes the reference and opens `/confirmation/:uuid`.
- The confirmation page asks for the email and calls `GET /appointments/:uuid?email=…`.
- A wrong reference or email shows "No appointment matches that reference and email."

### G6. Create an account, sign in, reset a password
As a guest, I want an account, so that I can manage my bookings.

- Register and sign in store the token and user, and the header switches to the signed-in links.
- After sign in the app goes to `returnUrl` if it is an in-app path, otherwise to `/admin` for admins and `/` for customers. Links to other sites (`https://…`, `//…`, `/\…`) are ignored.
- `/forgot-password` asks the API to email a link; `/reset-password?token=…&email=…` sets the new password.
- Sign in and register can't be opened while signed in (`guestGuard`).

---

## Customer

### C1. Book with my details filled in
As a customer, I want my name and email filled in on the booking form, so that I only pick a time.

- The form starts with the signed-in user's name and email.

### C2. See my bookings
As a customer, I want to see my upcoming and past bookings, so that I know what is coming.

- `/my/appointments` loads `GET /my/appointments` page by page.
- Past and canceled bookings are dimmed; only upcoming ones offer actions.
- Opening it while signed out goes to `/login?returnUrl=/my/appointments` (`authGuard`).

### C3. Cancel a booking
As a customer, I want to cancel a booking, so that the time is free for someone else.

- The app asks for confirmation, then calls `POST /my/appointments/:uuid/cancel`.
- The row updates in place and the page says a confirmation email is on its way.

### C4. Move a booking
As a customer, I want to move a booking to another free time, so that I don't have to cancel and book again.

- "Reschedule" opens the same slot picker for that employee and service.
- `POST /my/appointments/:uuid/reschedule` sends the new start time; the row updates and the page says the new time was emailed.

### C5. Stay safe when my session ends
As a customer, I want an expired session handled cleanly, so that I am not stuck on a broken page.

- The token is sent only to the API's own address, never to other hosts.
- A `401` from any call except sign in and register ends the session and opens sign in with a `returnUrl` back to the page.
- Signing out revokes the token on the API (`POST /auth/logout`) and clears it locally either way.

---

## Admin

### A1. See the day at a glance
As an admin, I want today's numbers, so that I know how the business is doing.

- `/admin` shows today's bookings, this week's bookings, this week's revenue, bookings waiting for confirmation and the busiest staff this month (`GET /admin/stats`).
- Non-admins who open `/admin` are sent to `/`; signed-out users to sign in (`adminGuard`).

### A2. Manage bookings
As an admin, I want to filter bookings and change their status, so that the calendar is accurate.

- Filters: status, employee and day. Empty filters are not sent to the API.
- Changing a status calls `PATCH /admin/appointments/:uuid/status`; the row updates in place.
- Canceling asks for confirmation first, because the customer gets an email. Saying no puts the row back.
- If the API refuses, the error is shown and the row goes back to its saved status.

### A3. Manage employees
As an admin, I want to add, edit and remove staff and choose what each person offers.

- Create and edit send the name, an optional photo URL and the chosen service ids.
- Deleting asks first, because the person's schedules go too. If the person already has bookings, the API refuses with `409` and the page shows its message.

### A4. Set working hours and time off
As an admin, I want weekly hours per date range and blocks of time off, so that only real free time is offered.

- A schedule has a date range and, per weekday, a start and end time or a day off. Sunday starts as a day off.
- Time off has a start and end date and time.
- Both can be listed, added and deleted on `/admin/employees/:id`.

### A5. Manage services
As an admin, I want to set each service's title, length and price.

- Create, edit and delete through `/admin/services`.

---

## Not built yet

- No end-to-end browser tests: pages are tested with Jest and jsdom, not in a real browser.
- No screenshots of the pages in this repo; see [Tests](TESTS.md#screenshots) for why.
- No production deployment yet; [`deploy/nginx.conf`](../deploy/nginx.conf) is an example site.
- Admins can't create other admins from the app.
