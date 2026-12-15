import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { AdminService } from './admin.service';
import { AuthService } from './auth.service';
import { BookingService } from './booking.service';

/**
 * The routes schedula-api exposes under /api/v1, as `php artisan route:list --path=api`
 * printed them on 2026-12-15. Every call the app makes must hit one of them with the
 * right method, so a renamed or mistyped path fails here and not in a user's browser.
 */
const API_ROUTES = [
  'DELETE admin/employees/{employee}',
  'DELETE admin/employees/{employee}/exclusions/{exclusion}',
  'DELETE admin/employees/{employee}/schedules/{schedule}',
  'DELETE admin/services/{service}',
  'GET admin/appointments',
  'GET admin/appointments/{appointment}',
  'GET admin/employees',
  'GET admin/employees/{employee}',
  'GET admin/employees/{employee}/exclusions',
  'GET admin/employees/{employee}/schedules',
  'GET admin/services',
  'GET admin/services/{service}',
  'GET admin/stats',
  'GET appointments/{uuid}',
  'GET auth/me',
  'GET employees',
  'GET employees/{employee}',
  'GET employees/{employee}/availability',
  'GET my/appointments',
  'GET my/appointments/{uuid}',
  'GET services',
  'GET services/{service}',
  'PATCH admin/appointments/{appointment}/status',
  'POST admin/employees',
  'POST admin/employees/{employee}/exclusions',
  'POST admin/employees/{employee}/schedules',
  'POST admin/services',
  'POST appointments',
  'POST auth/forgot-password',
  'POST auth/login',
  'POST auth/logout',
  'POST auth/register',
  'POST auth/reset-password',
  'POST my/appointments/{uuid}/cancel',
  'POST my/appointments/{uuid}/reschedule',
  'PUT admin/employees/{employee}/schedules/{schedule}',
  'PUT admin/employees/{employee}',
  'PATCH admin/employees/{employee}',
  'PUT admin/services/{service}',
  'PATCH admin/services/{service}',
];

const base = environment.apiUrl.replace(/\/$/, '');
const UUID = '9b1d2c3e-0000-4000-8000-000000000001';
// Made up per run, so no credential-like text sits in the repo.
const PASS = `pw-${Date.now()}`;

function matchesARoute(method: string, url: string): boolean {
  const path = url.slice(base.length + 1);
  return API_ROUTES.some((route) => {
    const [routeMethod, pattern] = route.split(' ');
    const regex = new RegExp('^' + pattern.replace(/\{[^}]+\}/g, '[^/]+') + '$');
    return routeMethod === method && regex.test(path);
  });
}

interface Call {
  name: string;
  run: () => Observable<unknown>;
  method: string;
  path: string;
  params?: Record<string, string>;
}

describe('API contract with schedula-api', () => {
  let backend: HttpTestingController;
  let booking: BookingService;
  let admin: AdminService;
  let auth: AuthService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    backend = TestBed.inject(HttpTestingController);
    booking = TestBed.inject(BookingService);
    admin = TestBed.inject(AdminService);
    auth = TestBed.inject(AuthService);
  });

  afterEach(() => backend.verify());

  const employee = { name: 'Sara', profile_photo_url: null, service_ids: [1] };
  const service = { title: 'Haircut', duration: 30, price: 150 };
  const calls = (): Call[] => [
    { name: 'services', run: () => booking.services(), method: 'GET', path: 'services' },
    { name: 'service', run: () => booking.service(3), method: 'GET', path: 'services/3' },
    {
      name: 'employees for a service',
      run: () => booking.employees(3),
      method: 'GET',
      path: 'employees',
      params: { service_id: '3' },
    },
    { name: 'employee', run: () => booking.employee(2), method: 'GET', path: 'employees/2' },
    {
      name: 'availability',
      run: () => booking.availability(2, 3, '2026-12-20'),
      method: 'GET',
      path: 'employees/2/availability',
      params: { service_id: '3', date: '2026-12-20' },
    },
    {
      name: 'book',
      run: () =>
        booking.book({
          employee_id: 2,
          service_id: 3,
          starts_at: '2026-12-20T09:00:00+02:00',
          name: 'Guest',
          email: 'guest@example.test',
        }),
      method: 'POST',
      path: 'appointments',
    },
    {
      name: 'lookup',
      run: () => booking.lookup(UUID, 'guest@example.test'),
      method: 'GET',
      path: `appointments/${UUID}`,
      params: { email: 'guest@example.test' },
    },
    {
      name: 'my appointments',
      run: () => booking.myAppointments(2),
      method: 'GET',
      path: 'my/appointments',
      params: { page: '2' },
    },
    {
      name: 'cancel',
      run: () => booking.cancel(UUID),
      method: 'POST',
      path: `my/appointments/${UUID}/cancel`,
    },
    {
      name: 'reschedule',
      run: () => booking.reschedule(UUID, '2026-12-21T10:00:00+02:00'),
      method: 'POST',
      path: `my/appointments/${UUID}/reschedule`,
    },
    { name: 'stats', run: () => admin.stats(), method: 'GET', path: 'admin/stats' },
    {
      name: 'admin appointments',
      run: () => admin.appointments({ status: 'pending', employee_id: 2, date: '', page: 1 }),
      method: 'GET',
      path: 'admin/appointments',
      params: { status: 'pending', employee_id: '2', page: '1' },
    },
    {
      name: 'set status',
      run: () => admin.setStatus(UUID, 'confirmed'),
      method: 'PATCH',
      path: `admin/appointments/${UUID}/status`,
    },
    {
      name: 'admin employees',
      run: () => admin.employees(),
      method: 'GET',
      path: 'admin/employees',
    },
    {
      name: 'admin employee',
      run: () => admin.employee(2),
      method: 'GET',
      path: 'admin/employees/2',
    },
    {
      name: 'create employee',
      run: () => admin.createEmployee(employee),
      method: 'POST',
      path: 'admin/employees',
    },
    {
      name: 'update employee',
      run: () => admin.updateEmployee(2, employee),
      method: 'PUT',
      path: 'admin/employees/2',
    },
    {
      name: 'delete employee',
      run: () => admin.deleteEmployee(2),
      method: 'DELETE',
      path: 'admin/employees/2',
    },
    { name: 'admin services', run: () => admin.services(), method: 'GET', path: 'admin/services' },
    {
      name: 'create service',
      run: () => admin.createService(service),
      method: 'POST',
      path: 'admin/services',
    },
    {
      name: 'update service',
      run: () => admin.updateService(3, service),
      method: 'PUT',
      path: 'admin/services/3',
    },
    {
      name: 'delete service',
      run: () => admin.deleteService(3),
      method: 'DELETE',
      path: 'admin/services/3',
    },
    {
      name: 'schedules',
      run: () => admin.schedules(2),
      method: 'GET',
      path: 'admin/employees/2/schedules',
    },
    {
      name: 'create schedule',
      run: () => admin.createSchedule(2, { starts_at: '2026-12-01', ends_at: null }),
      method: 'POST',
      path: 'admin/employees/2/schedules',
    },
    {
      name: 'delete schedule',
      run: () => admin.deleteSchedule(2, 5),
      method: 'DELETE',
      path: 'admin/employees/2/schedules/5',
    },
    {
      name: 'exclusions',
      run: () => admin.exclusions(2),
      method: 'GET',
      path: 'admin/employees/2/exclusions',
    },
    {
      name: 'create exclusion',
      run: () =>
        admin.createExclusion(2, {
          starts_at: '2026-12-24 09:00',
          ends_at: '2026-12-24 17:00',
        }),
      method: 'POST',
      path: 'admin/employees/2/exclusions',
    },
    {
      name: 'delete exclusion',
      run: () => admin.deleteExclusion(2, 4),
      method: 'DELETE',
      path: 'admin/employees/2/exclusions/4',
    },
    {
      name: 'login',
      run: () => auth.login('customer@example.test', PASS),
      method: 'POST',
      path: 'auth/login',
    },
    {
      name: 'register',
      run: () =>
        auth.register({
          name: 'New',
          email: 'new@example.test',
          password: PASS,
          password_confirmation: PASS,
        }),
      method: 'POST',
      path: 'auth/register',
    },
    {
      name: 'forgot password',
      run: () => auth.forgotPassword('customer@example.test'),
      method: 'POST',
      path: 'auth/forgot-password',
    },
    {
      name: 'reset password',
      run: () =>
        auth.resetPassword({
          token: `reset-${Date.now()}`,
          email: 'customer@example.test',
          password: PASS,
          password_confirmation: PASS,
        }),
      method: 'POST',
      path: 'auth/reset-password',
    },
  ];

  it('covers every method of the three feature services', () => {
    const covered = new Set(calls().map((c) => c.name));
    expect(covered.size).toBe(calls().length);
    expect(calls().length).toBe(32);
  });

  it.each(calls().map((c) => [c.name, c] as const))(
    '%s calls an endpoint the API has',
    (_name, call) => {
      call.run().subscribe({ error: () => undefined });
      const req = backend.expectOne((r) => r.urlWithParams.startsWith(`${base}/${call.path}`));

      expect(req.request.method).toBe(call.method);
      expect(req.request.url).toBe(`${base}/${call.path}`);
      expect(matchesARoute(req.request.method, req.request.url)).toBe(true);
      for (const [key, value] of Object.entries(call.params ?? {})) {
        expect(req.request.params.get(key)).toBe(value);
      }
      // Empty filters are left out rather than sent as empty strings.
      if (call.name === 'admin appointments') {
        expect(req.request.params.has('date')).toBe(false);
      }
      req.flush({ data: [] });
    },
  );

  it('logout revokes the token on the API', () => {
    localStorage.setItem('schedula.token', `1|${Date.now()}`);
    auth.logout();
    const req = backend.expectOne(`${base}/auth/logout`);
    expect(req.request.method).toBe('POST');
    expect(matchesARoute('POST', req.request.url)).toBe(true);
    req.flush({});
  });

  it('the route matcher rejects a path or method the API does not have', () => {
    expect(matchesARoute('GET', `${base}/admin/appointment`)).toBe(false);
    expect(matchesARoute('DELETE', `${base}/services/3`)).toBe(false);
  });
});
