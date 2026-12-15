import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BookingService } from '../../core/booking.service';
import { Appointment } from '../../models';
import { BizDatePipe } from '../../shared/biz-date.pipe';
import { toApiError } from '../../shared/api-error';
import { SlotPickerComponent } from '../../shared/slot-picker.component';
import { StatusBadgeComponent } from '../../shared/status-badge.component';

@Component({
  selector: 'app-my-appointments',
  imports: [RouterLink, BizDatePipe, SlotPickerComponent, StatusBadgeComponent],
  template: `
    <div class="page-head">
      <h1>My appointments</h1>
      <a class="btn primary" routerLink="/">Book new</a>
    </div>

    @if (notice()) {
      <p class="alert success" role="status">{{ notice() }}</p>
    }
    @if (error()) {
      <p class="alert error" role="alert">{{ error() }}</p>
    }

    @if (loading()) {
      <p class="muted">Loading…</p>
    } @else if (appointments().length === 0) {
      <section class="panel empty">
        <p>You have no appointments yet.</p>
        <a class="btn primary" routerLink="/">Book your first one</a>
      </section>
    } @else {
      <ul class="list">
        @for (a of appointments(); track a.uuid) {
          <li class="card appointment" [class.dim]="!isUpcoming(a)">
            <div class="row">
              <div>
                <h2>{{ a.service?.title }}</h2>
                <p class="muted">with {{ a.employee?.name }}</p>
              </div>
              <app-status-badge [status]="a.status" />
            </div>
            <p class="when">{{ a.starts_at | bizDate }} to {{ a.ends_at | bizDate: 'HH:mm' }}</p>
            @if (a.rescheduled_at) {
              <p class="muted small">Rescheduled {{ a.rescheduled_at | bizDate: 'd MMM' }}</p>
            }

            @if (isUpcoming(a)) {
              @if (rescheduling() === a.uuid) {
                <div class="reschedule">
                  <h3>Pick a new time</h3>
                  <app-slot-picker
                    [employeeId]="a.employee!.id"
                    [serviceId]="a.service!.id"
                    (picked)="newSlot.set($event)"
                  />
                  <div class="actions">
                    <button class="btn" type="button" (click)="rescheduling.set(null)">
                      Keep current time
                    </button>
                    <button
                      class="btn primary"
                      type="button"
                      [disabled]="!newSlot() || busy()"
                      (click)="reschedule(a)"
                    >
                      @if (newSlot(); as s) {
                        Move to {{ s | bizDate: 'EEE d MMM, HH:mm' }}
                      } @else {
                        Choose a time
                      }
                    </button>
                  </div>
                </div>
              } @else {
                <div class="actions">
                  <button class="btn" type="button" (click)="startReschedule(a)">Reschedule</button>
                  <button class="btn danger" type="button" [disabled]="busy()" (click)="cancel(a)">
                    Cancel
                  </button>
                </div>
              }
            }
          </li>
        }
      </ul>

      @if (lastPage() > 1) {
        <nav class="pager" aria-label="Pages">
          <button class="btn" type="button" [disabled]="page() <= 1" (click)="load(page() - 1)">
            Previous
          </button>
          <span>Page {{ page() }} of {{ lastPage() }}</span>
          <button
            class="btn"
            type="button"
            [disabled]="page() >= lastPage()"
            (click)="load(page() + 1)"
          >
            Next
          </button>
        </nav>
      }
    }
  `,
})
export class MyAppointmentsPage {
  private readonly booking = inject(BookingService);

  protected readonly appointments = signal<Appointment[]>([]);
  protected readonly page = signal(1);
  protected readonly lastPage = signal(1);
  protected readonly loading = signal(true);
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly notice = signal<string | null>(null);
  protected readonly rescheduling = signal<string | null>(null);
  protected readonly newSlot = signal<string | null>(null);

  constructor() {
    this.load(1);
  }

  protected load(page: number): void {
    this.loading.set(true);
    this.booking.myAppointments(page).subscribe({
      next: (res) => {
        this.appointments.set(res.data);
        this.page.set(res.meta.current_page);
        this.lastPage.set(res.meta.last_page);
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.error.set(toApiError(err).message);
        this.loading.set(false);
      },
    });
  }

  protected isUpcoming(a: Appointment): boolean {
    return (
      a.status !== 'canceled' && !a.canceled_at && new Date(a.starts_at).getTime() > Date.now()
    );
  }

  protected startReschedule(a: Appointment): void {
    this.newSlot.set(null);
    this.notice.set(null);
    this.rescheduling.set(a.uuid);
  }

  protected cancel(a: Appointment): void {
    if (!confirm(`Cancel ${a.service?.title ?? 'this appointment'}?`)) {
      return;
    }
    this.run(
      this.booking.cancel(a.uuid),
      'Appointment canceled. A confirmation email is on its way.',
    );
  }

  protected reschedule(a: Appointment): void {
    const slot = this.newSlot();
    if (slot) {
      this.run(
        this.booking.reschedule(a.uuid, slot),
        'Appointment moved. We emailed you the new time.',
      );
    }
  }

  private run(request: ReturnType<BookingService['cancel']>, message: string): void {
    this.busy.set(true);
    this.error.set(null);
    request.subscribe({
      next: (updated) => {
        this.appointments.update((list) =>
          list.map((x) => (x.uuid === updated.uuid ? updated : x)),
        );
        this.rescheduling.set(null);
        this.notice.set(message);
        this.busy.set(false);
      },
      error: (err: unknown) => {
        this.error.set(toApiError(err).message);
        this.busy.set(false);
      },
    });
  }
}
