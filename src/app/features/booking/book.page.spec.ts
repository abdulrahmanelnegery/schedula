import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router, provideRouter } from '@angular/router';
import { environment } from '../../../environments/environment';
import { BookPage } from './book.page';

const api = environment.apiUrl;
const slot = '2026-03-02T09:00:00+00:00';

describe('BookPage', () => {
  let http: HttpTestingController;

  function create() {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [BookPage],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(BookPage);
    fixture.componentRef.setInput('empId', '3');
    fixture.componentRef.setInput('svcId', '7');
    fixture.detectChanges();
    http
      .expectOne(`${api}/services/7`)
      .flush({ id: 7, title: 'Haircut', duration_minutes: 30, price_formatted: '$25.00' });
    http.expectOne(`${api}/employees/3`).flush({ id: 3, name: 'Omar' });
    http.expectOne((r) => r.url === `${api}/employees/3/availability`).flush({ slots: [slot] });
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    return { fixture, el };
  }

  function fill(el: HTMLElement, name: string, email: string): void {
    const [nameInput, emailInput] = el.querySelectorAll(
      'form input',
    ) as NodeListOf<HTMLInputElement>;
    nameInput.value = name;
    nameInput.dispatchEvent(new Event('input'));
    emailInput.value = email;
    emailInput.dispatchEvent(new Event('input'));
  }

  afterEach(() => http.verify());

  it('keeps the book button off until a time is picked and the form is valid', () => {
    const { fixture, el } = create();
    const button = () => el.querySelector('button[type=submit]') as HTMLButtonElement;
    expect(el.querySelector('h1')?.textContent).toContain('Haircut with Omar');
    expect(button().disabled).toBe(true);

    (el.querySelector('.slot') as HTMLButtonElement).click();
    fill(el, 'Sara', 'not-an-email');
    fixture.detectChanges();
    expect(button().disabled).toBe(true);

    fill(el, 'Sara', 'sara@x.test');
    fixture.detectChanges();
    expect(button().disabled).toBe(false);
    expect(button().textContent).toContain('Book Mon 2 Mar, 09:00');
  });

  it('books the slot and opens the confirmation', () => {
    const { fixture, el } = create();
    const navigate = jest.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    (el.querySelector('.slot') as HTMLButtonElement).click();
    fill(el, 'Sara', 'sara@x.test');
    fixture.detectChanges();
    (el.querySelector('form') as HTMLFormElement).dispatchEvent(new Event('submit'));

    const req = http.expectOne(`${api}/appointments`);
    expect(req.request.body).toEqual({
      employee_id: 3,
      service_id: 7,
      starts_at: slot,
      name: 'Sara',
      email: 'sara@x.test',
    });
    const appointment = { uuid: 'abc-123', status: 'pending' };
    req.flush(appointment, { status: 201, statusText: 'Created' });
    expect(navigate).toHaveBeenCalledWith(['/confirmation', 'abc-123'], { state: { appointment } });
  });

  it('shows the API reason when the slot was taken meanwhile', () => {
    const { fixture, el } = create();
    (el.querySelector('.slot') as HTMLButtonElement).click();
    fill(el, 'Sara', 'sara@x.test');
    fixture.detectChanges();
    (el.querySelector('form') as HTMLFormElement).dispatchEvent(new Event('submit'));
    http
      .expectOne(`${api}/appointments`)
      .flush(
        { message: 'The selected time slot is not available.' },
        { status: 422, statusText: 'x' },
      );
    fixture.detectChanges();
    expect(el.querySelector('[role=alert]')?.textContent).toContain('not available');
  });
});
