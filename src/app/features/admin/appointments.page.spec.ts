import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../../environments/environment';
import { AdminAppointmentsPage } from './appointments.page';

const api = environment.apiUrl;
const row = {
  uuid: 'a-1',
  status: 'pending',
  name: 'Sara',
  email: 'sara@x.test',
  starts_at: '2026-03-02T09:00:00+00:00',
  ends_at: '2026-03-02T09:30:00+00:00',
  canceled_at: null,
  rescheduled_at: null,
  employee: { id: 3, name: 'Omar' },
  service: { id: 7, title: 'Haircut' },
};
const page = (data: unknown[]) => ({
  data,
  meta: { current_page: 1, last_page: 1, per_page: 15, total: data.length },
});

describe('AdminAppointmentsPage', () => {
  let http: HttpTestingController;

  async function create(status?: string) {
    TestBed.configureTestingModule({
      imports: [AdminAppointmentsPage],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(AdminAppointmentsPage);
    if (status) {
      fixture.componentRef.setInput('status', status);
    }
    fixture.detectChanges();
    http.expectOne(`${api}/admin/employees`).flush([{ id: 3, name: 'Omar' }]);
    const list = http.expectOne((r) => r.url === `${api}/admin/appointments`);
    const params = list.request.params;
    list.flush(page([row]));
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const rowSelect = () =>
      el.querySelector('select[aria-label="Change status for Sara"]') as HTMLSelectElement;
    const pick = async (value: string) => {
      rowSelect().value = value;
      rowSelect().dispatchEvent(new Event('change'));
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();
    };
    return { fixture, el, params, rowSelect, pick };
  }

  afterEach(() => {
    http.verify();
    jest.restoreAllMocks();
  });

  it('opens filtered by the status from the dashboard link and sends no empty filters', async () => {
    const { params } = await create('pending');
    expect(params.get('status')).toBe('pending');
    expect(params.get('page')).toBe('1');
    expect(params.has('date')).toBe(false);
    expect(params.has('employee_id')).toBe(false);
  });

  it('changes a status in place', async () => {
    const { fixture, el, pick } = await create();
    await pick('confirmed');
    const req = http.expectOne(`${api}/admin/appointments/a-1/status`);
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual({ status: 'confirmed' });
    req.flush({ ...row, status: 'confirmed' });
    fixture.detectChanges();
    expect(el.querySelector('app-status-badge')?.textContent?.toLowerCase()).toContain('confirmed');
  });

  it('asks before canceling, and puts the row back when the admin says no', async () => {
    const { rowSelect, pick } = await create();
    jest.spyOn(window, 'confirm').mockReturnValue(false);
    await pick('canceled');
    http.expectNone(`${api}/admin/appointments/a-1/status`);
    expect(window.confirm).toHaveBeenCalledWith(
      "Cancel Sara's appointment? They will get an email.",
    );
    expect(rowSelect().value).toBe('pending');
  });

  it('shows the error and puts the row back when the API refuses', async () => {
    const { fixture, el, rowSelect, pick } = await create();
    await pick('completed');
    http
      .expectOne(`${api}/admin/appointments/a-1/status`)
      .flush({ message: 'Not allowed.' }, { status: 422, statusText: 'x' });
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(el.querySelector('[role=alert]')?.textContent).toContain('Not allowed.');
    expect(rowSelect().value).toBe('pending');
  });
});
