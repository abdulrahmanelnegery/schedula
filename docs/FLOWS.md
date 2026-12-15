# Flows

How the main journeys move through the app, drawn from the code in `src/app`. Page names are the classes in `features/`; service names are the classes in `core/`.

## 1. Booking as a guest

```mermaid
sequenceDiagram
    actor G as Guest
    participant L as ServicesListPage
    participant E as EmployeeSelectPage
    participant B as BookPage
    participant SP as SlotPickerComponent
    participant BS as BookingService
    participant API as schedula-api

    G->>L: open /
    L->>BS: services()
    BS->>API: GET /services
    API-->>L: services
    G->>E: pick a service
    E->>BS: employees(serviceId)
    BS->>API: GET /employees?service_id=…
    API-->>E: employees who offer it
    G->>B: pick an employee
    B->>BS: service(id) and employee(id)
    SP->>BS: availability(employee, service, today)
    BS->>API: GET /employees/:id/availability?service_id=…&date=…
    API-->>SP: free slots
    G->>SP: pick a day, then a time
    SP-->>B: picked(slot)
    G->>B: name, email, Book
    B->>BS: book(request)
    BS->>API: POST /appointments
    alt slot still free
        API-->>B: 201 appointment
        B->>G: open /confirmation/:uuid
    else someone took it first, or a field is wrong
        API-->>B: 422 with a message, or with errors per field
        B->>G: message on the page, errors under each field
    end
```

## 2. Every request on its way to the API

```mermaid
flowchart LR
    P["Page"] --> S["BookingService / AdminService / AuthService"]
    S --> A["ApiService<br/>base URL + path, empty params dropped"]
    A --> T{"tokenInterceptor:<br/>is it our API?"}
    T -->|no| N["sent as is"]
    T -->|yes| H["add Accept: application/json<br/>and Bearer token if signed in"]
    H --> U["unauthorizedInterceptor"]
    N --> U
    U --> R{"401, and not<br/>login or register?"}
    R -->|no| OUT["result or error back to the page"]
    R -->|yes| C["clear the session"]
    C --> W{"was signed in?"}
    W -->|yes| LG["open /login?returnUrl=current page"]
    W -->|no| OUT
    LG --> OUT
```

## 3. Who may open a page

```mermaid
flowchart TD
    R["route"] --> K{"which guard?"}
    K -->|none| OPEN["page opens"]
    K -->|authGuard| A1{"signed in?"}
    A1 -->|yes| OPEN
    A1 -->|no| LOGIN["/login?returnUrl=…"]
    K -->|adminGuard| B1{"signed in?"}
    B1 -->|no| LOGIN
    B1 -->|yes| B2{"is_admin?"}
    B2 -->|yes| OPEN
    B2 -->|no| HOME["/"]
    K -->|guestGuard| C1{"signed in?"}
    C1 -->|no| OPEN
    C1 -->|yes| HOME
```

## 4. Sign in and the return address

```mermaid
sequenceDiagram
    actor U as User
    participant LP as LoginPage
    participant AS as AuthService
    participant API as schedula-api

    U->>LP: email, password
    LP->>AS: login()
    AS->>API: POST /auth/login
    API-->>AS: token and user
    AS->>AS: keep the token and user in localStorage, set signals
    LP->>LP: safeReturnUrl(returnUrl)
    alt returnUrl is an in-app path
        LP->>U: open returnUrl
    else missing or points to another site
        LP->>U: open /admin for admins, / for customers
    end
```

## 5. Cancel or move my booking

```mermaid
sequenceDiagram
    actor C as Customer
    participant MP as MyAppointmentsPage
    participant SP as SlotPickerComponent
    participant BS as BookingService
    participant API as schedula-api

    MP->>BS: myAppointments(page)
    BS->>API: GET /my/appointments?page=…
    API-->>MP: page of bookings
    alt cancel
        C->>MP: Cancel, then confirm
        MP->>BS: cancel(uuid)
        BS->>API: POST /my/appointments/:uuid/cancel
    else move
        C->>MP: Reschedule
        MP->>SP: same picker, same employee and service
        C->>SP: new time
        MP->>BS: reschedule(uuid, startsAt)
        BS->>API: POST /my/appointments/:uuid/reschedule
    end
    API-->>MP: updated booking
    MP->>C: row updated in place, notice about the email
```

## 6. Admin changes a booking's status

```mermaid
flowchart TD
    S["admin picks a new status"] --> SAME{"same as now?"}
    SAME -->|yes| END["nothing sent"]
    SAME -->|no| CAN{"canceled?"}
    CAN -->|yes| ASK{"confirm: the customer gets an email"}
    ASK -->|no| RESET["row back to its saved status"]
    ASK -->|yes| SEND
    CAN -->|no| SEND["PATCH /admin/appointments/:uuid/status"]
    SEND --> OK{"API answer"}
    OK -->|200| ROW["row updated in place"]
    OK -->|error| ERR["error shown, row back to its saved status"]
```

## 7. Working hours for one employee

```mermaid
sequenceDiagram
    actor A as Admin
    participant H as EmployeeHoursPage
    participant AD as AdminService
    participant API as schedula-api

    H->>AD: employee(id), schedules(id), exclusions(id)
    AD->>API: 3 GETs in parallel (forkJoin)
    API-->>H: employee, schedules, time off
    A->>H: date range + start/end per weekday (or day off)
    H->>AD: createSchedule(id, input)
    AD->>API: POST /admin/employees/:id/schedules
    API-->>H: new schedule added to the list
    A->>H: time off from … to …
    H->>AD: createExclusion(id, range)
    AD->>API: POST /admin/employees/:id/exclusions
    API-->>H: new block added to the list
```
