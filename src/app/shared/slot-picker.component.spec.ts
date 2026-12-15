import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { environment } from '../../environments/environment';
import { isoDay } from './dates';
import { SlotPickerComponent } from './slot-picker.component';

const url = `${environment.apiUrl}/employees/3/availability`;

describe('SlotPickerComponent', () => {
  let http: HttpTestingController;

  function create() {
    TestBed.configureTestingModule({
      imports: [SlotPickerComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(SlotPickerComponent);
    fixture.componentRef.setInput('employeeId', 3);
    fixture.componentRef.setInput('serviceId', 7);
    const picked: (string | null)[] = [];
    fixture.componentInstance.picked.subscribe((v) => picked.push(v));
    fixture.detectChanges();
    return { fixture, picked, el: fixture.nativeElement as HTMLElement };
  }

  afterEach(() => http.verify());

  it('loads today’s free times for the chosen employee and service', () => {
    const { fixture, el } = create();
    const req = http.expectOne((r) => r.url === url);
    expect(req.request.params.get('service_id')).toBe('7');
    expect(req.request.params.get('date')).toBe(isoDay(new Date()));
    req.flush({ slots: ['2026-03-02T09:00:00+00:00', '2026-03-02T09:30:00+00:00'] });
    fixture.detectChanges();

    const slots = [...el.querySelectorAll('.slot')].map((b) => b.textContent?.trim());
    expect(slots).toEqual(['09:00', '09:30']);
    expect(el.querySelectorAll('.day')).toHaveLength(14);
  });

  it('emits the chosen slot, and clears it when the day changes', () => {
    const { fixture, picked, el } = create();
    http.expectOne((r) => r.url === url).flush({ slots: ['2026-03-02T09:00:00+00:00'] });
    fixture.detectChanges();

    (el.querySelector('.slot') as HTMLButtonElement).click();
    expect(picked).toEqual(['2026-03-02T09:00:00+00:00']);

    (el.querySelectorAll('.day')[1] as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(picked).toEqual(['2026-03-02T09:00:00+00:00', null]);
    const next = http.expectOne((r) => r.url === url);
    expect(next.request.params.get('date')).not.toBe(isoDay(new Date()));
    next.flush({ slots: [] });
    fixture.detectChanges();
    expect(el.textContent).toContain('No free times on this day');
  });

  it('shows the server error when availability fails', () => {
    const { fixture, el } = create();
    http
      .expectOne((r) => r.url === url)
      .flush(
        { message: 'This employee does not offer that service.' },
        { status: 422, statusText: 'x' },
      );
    fixture.detectChanges();
    expect(el.querySelector('.alert.error')?.textContent).toContain('does not offer');
  });
});
