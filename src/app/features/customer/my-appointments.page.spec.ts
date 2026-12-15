import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../../environments/environment';
import { Appointment } from '../../models';
import { MyAppointmentsPage } from './my-appointments.page';

const api = environment.apiUrl;
const DAY = 24 * 60 * 60 * 1000;

function appointment(uuid: string, startsInDays: number, extra: Partial<Appointment> = {}) {
  const start = new Date(Date.now() + startsInDays * DAY);
  return {
    uuid,
    status: 'confirmed',
    name: 'Sara',
    email: 'sara@x.test',
    starts_at: start.toISOString(),
    ends_at: new Date(start.getTime() + 30 * 60 * 1000).toISOString(),
    canceled_at: null,
    rescheduled_at: null,
    employee: { id: 3, name: 'Omar' },
    service: { id: 7, title: 'Haircut' },
    ...extra,
  } as Appointment;
}

describe('MyAppointmentsPage', () => {
  let http: HttpTestingController;

  function create(list: Appointment[], lastPage = 1) {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [MyAppointmentsPage],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(MyAppointmentsPage);
    http
      .expectOne((r) => r.url === `${api}/my/appointments`)
      .flush({
        data: list,
        meta: { current_page: 1, last_page: lastPage, per_page: 10, total: 1 },
      });
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const buttons = () => Array.from(el.querySelectorAll('button')) as HTMLButtonElement[];
    const button = (label: string) => buttons().find((b) => b.textContent?.trim() === label);
    return { fixture, el, button };
  }

  afterEach(() => {
    http.verify();
    jest.restoreAllMocks();
  });

  it('offers actions on upcoming bookings only, and dims past and canceled ones', () => {
    const { el } = create([
      appointment('up', 2),
      appointment('past', -2),
      appointment('gone', 3, { status: 'canceled', canceled_at: new Date().toISOString() }),
    ]);
    const cards = Array.from(el.querySelectorAll('li.card'));
    expect(cards.map((c) => c.classList.contains('dim'))).toEqual([false, true, true]);
    expect(cards.map((c) => c.querySelectorAll('.actions button').length)).toEqual([2, 0, 0]);
  });

  it('cancels only after the customer confirms, then updates the row', () => {
    const { fixture, el, button } = create([appointment('up', 2)]);
    const confirm = jest.spyOn(window, 'confirm').mockReturnValueOnce(false);
    button('Cancel')!.click();
    http.expectNone(`${api}/my/appointments/up/cancel`);

    confirm.mockReturnValueOnce(true);
    button('Cancel')!.click();
    http
      .expectOne(`${api}/my/appointments/up/cancel`)
      .flush(appointment('up', 2, { status: 'canceled', canceled_at: new Date().toISOString() }));
    fixture.detectChanges();

    expect(el.querySelector('[role=status]')?.textContent).toContain('Appointment canceled');
    expect(el.querySelector('li.card')?.classList.contains('dim')).toBe(true);
  });

  it('moves a booking to the new time picked in the same slot picker', () => {
    const { fixture, el, button } = create([appointment('up', 2)]);
    button('Reschedule')!.click();
    fixture.detectChanges();
    const free = '2026-03-03T10:00:00+00:00';
    const avail = http.expectOne((r) => r.url === `${api}/employees/3/availability`);
    expect(avail.request.params.get('service_id')).toBe('7');
    avail.flush({ slots: [free] });
    fixture.detectChanges();

    (el.querySelector('.slot') as HTMLButtonElement).click();
    fixture.detectChanges();
    button('Move to Tue 3 Mar, 10:00')!.click();

    const req = http.expectOne(`${api}/my/appointments/up/reschedule`);
    expect(req.request.body).toEqual({ starts_at: free });
    req.flush(appointment('up', 3, { rescheduled_at: new Date().toISOString() }));
    fixture.detectChanges();
    expect(el.querySelector('[role=status]')?.textContent).toContain('Appointment moved');
    expect(el.querySelector('.reschedule')).toBeNull();
  });

  it('shows the API message when a cancel is refused', () => {
    const { fixture, el, button } = create([appointment('up', 2)]);
    jest.spyOn(window, 'confirm').mockReturnValue(true);
    button('Cancel')!.click();
    http
      .expectOne(`${api}/my/appointments/up/cancel`)
      .flush({ message: 'Cannot cancel a past appointment.' }, { status: 422, statusText: 'x' });
    fixture.detectChanges();
    expect(el.querySelector('[role=alert]')?.textContent).toContain('Cannot cancel a past');
  });

  it('pages through bookings', () => {
    const { fixture, button } = create([appointment('up', 2)], 3);
    button('Next')!.click();
    const req = http.expectOne((r) => r.url === `${api}/my/appointments`);
    expect(req.request.params.get('page')).toBe('2');
    req.flush({ data: [], meta: { current_page: 2, last_page: 3, per_page: 10, total: 21 } });
    fixture.detectChanges();
  });
});
