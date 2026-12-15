// Records real answers from a running schedula-api that was seeded with its
// demo data (`php artisan migrate:fresh --seed`), so the screenshot job can
// replay them. The job cannot start the API itself: schedula-api is a separate
// private repository that this repository's CI token cannot read.
//
//   API_URL=http://127.0.0.1:8000/api/v1 DEMO_PASSWORD=<seeded demo password> \
//     node e2e/record-api.mjs
//
// Writes e2e/fixtures/api.json. Session tokens are replaced with a fixed
// placeholder; everything else is the API's own answer.
import { writeFile } from 'node:fs/promises';
import { key } from './api-key.mjs';

const API_URL = (process.env.API_URL ?? 'http://127.0.0.1:8000/api/v1').replace(/\/$/, '');
const DEMO_PASSWORD = process.env.DEMO_PASSWORD;
if (!DEMO_PASSWORD) {
  console.error('Set DEMO_PASSWORD to the password the schedula-api seeder gives the demo users.');
  process.exit(1);
}

const CUSTOMER_EMAIL = 'customer@demo.com';
const ADMIN_EMAIL = 'admin@demo.com';
const DAYS_SHOWN = 14; // shared/slot-picker.component.ts shows the next 14 days

const recordedAt = new Date();
const entries = {};

async function call(method, path, { params, body, token } = {}, attempt = 0) {
  const url = new URL(`${API_URL}/${path.replace(/^\//, '')}`);
  for (const [k, v] of Object.entries(params ?? {})) {
    if (v !== null && v !== undefined && v !== '') url.searchParams.set(k, String(v));
  }
  const res = await fetch(url, {
    method,
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (res.status === 429 && attempt < 5) {
    // The API rate-limits each client; wait as long as it asks and try again.
    const wait = Number(res.headers.get('retry-after') ?? 60);
    await new Promise((resolve) => setTimeout(resolve, (wait + 1) * 1000));
    return call(method, path, { params, body, token }, attempt + 1);
  }
  const text = await res.text();
  const json = text ? JSON.parse(text) : null;
  if (!res.ok) throw new Error(`${method} ${url} answered ${res.status}: ${text.slice(0, 200)}`);
  return { status: res.status, body: json };
}

async function record(method, path, opts = {}) {
  const answer = await call(method, path, opts);
  entries[key(method, path, opts.params)] = answer;
  return answer.body;
}

function utcDay(offset) {
  const d = new Date(
    Date.UTC(
      recordedAt.getUTCFullYear(),
      recordedAt.getUTCMonth(),
      recordedAt.getUTCDate() + offset,
    ),
  );
  return d.toISOString().slice(0, 10);
}

function withPlaceholderToken(auth, role) {
  return { ...auth, token: `fixture-${role}-session` };
}

// Public booking flow. Every service and person is recorded; the slots only
// for the pair the screenshot walk books (the first service, first person),
// to stay under the API's rate limit.
const services = await record('GET', '/services');
const slotsByDay = {};
for (const service of services) {
  await record('GET', `/services/${service.id}`);
  const employees = await record('GET', '/employees', { params: { service_id: service.id } });
  for (const employee of employees) {
    await record('GET', `/employees/${employee.id}`);
    if (service.id !== services[0].id || employee.id !== services[0].employees[0].id) continue;
    for (let i = 0; i < DAYS_SHOWN; i++) {
      const day = utcDay(i);
      const res = await record('GET', `/employees/${employee.id}/availability`, {
        params: { service_id: service.id, date: day },
      });
      slotsByDay[`${employee.id}/${service.id}/${day}`] = res.slots;
    }
  }
}

// One real booking: the first free slot of the first service with its first employee.
const firstService = services[0];
const firstEmployee = firstService.employees[0];
let firstSlot = null;
for (let i = 0; i < DAYS_SHOWN && !firstSlot; i++) {
  firstSlot = slotsByDay[`${firstEmployee.id}/${firstService.id}/${utcDay(i)}`]?.[0] ?? null;
}
if (!firstSlot) throw new Error('No free slot to book in the next two weeks.');
const guest = { name: 'Demo Guest', email: 'guest@example.com' };
const booked = await record('POST', '/appointments', {
  body: {
    employee_id: firstEmployee.id,
    service_id: firstService.id,
    starts_at: firstSlot,
    ...guest,
  },
});
await record('GET', `/appointments/${booked.uuid}`, { params: { email: guest.email } });

// Signed-in customer.
const customerLogin = await call('POST', '/auth/login', {
  body: { email: CUSTOMER_EMAIL, password: DEMO_PASSWORD },
});
const customer = customerLogin.body;
entries[key('POST', '/auth/login') + ' #customer'] = {
  status: customerLogin.status,
  body: withPlaceholderToken(customer, 'customer'),
};
await record('GET', '/auth/me', { token: customer.token });
await record('GET', '/my/appointments', { params: { page: 1 }, token: customer.token });

// Admin.
const adminLogin = await call('POST', '/auth/login', {
  body: { email: ADMIN_EMAIL, password: DEMO_PASSWORD },
});
const admin = adminLogin.body;
entries[key('POST', '/auth/login') + ' #admin'] = {
  status: adminLogin.status,
  body: withPlaceholderToken(admin, 'admin'),
};
const t = admin.token;
await record('GET', '/admin/stats', { token: t });
await record('GET', '/admin/appointments', { params: { page: 1 }, token: t });
await record('GET', '/admin/appointments', { params: { page: 1, status: 'pending' }, token: t });
const adminEmployees = await record('GET', '/admin/employees', { token: t });
await record('GET', '/admin/services', { token: t });
for (const employee of adminEmployees) {
  await record('GET', `/admin/employees/${employee.id}`, { token: t });
  await record('GET', `/admin/employees/${employee.id}/schedules`, { token: t });
  await record('GET', `/admin/employees/${employee.id}/exclusions`, { token: t });
}

// Sign the admin out last (it revokes the token used above).
await record('POST', '/auth/logout', { token: t });

await writeFile(
  new URL('./fixtures/api.json', import.meta.url),
  JSON.stringify({ recordedAt: recordedAt.toISOString(), source: API_URL, entries }, null, 2) +
    '\n',
);
console.log(`recorded ${Object.keys(entries).length} answers at ${recordedAt.toISOString()}`);
