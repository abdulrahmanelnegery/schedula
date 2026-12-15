import { Component, effect, inject, input, output, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { BookingService } from '../core/booking.service';
import { BizDatePipe } from './biz-date.pipe';
import { toApiError } from './api-error';
import { isoDay, nextDays } from './dates';

/** A two-week day strip and the free start times for one employee and service. */
@Component({
  selector: 'app-slot-picker',
  imports: [DatePipe, BizDatePipe],
  template: `
    <div class="day-strip" role="tablist" aria-label="Choose a day">
      @for (day of days; track day.getTime()) {
        <button
          type="button"
          role="tab"
          class="day"
          [class.active]="isoDay(day) === selectedDay()"
          [attr.aria-selected]="isoDay(day) === selectedDay()"
          (click)="selectDay(day)"
        >
          <span class="dow">{{ day | date: 'EEE' }}</span>
          <span class="num">{{ day | date: 'd' }}</span>
          <span class="mon">{{ day | date: 'MMM' }}</span>
        </button>
      }
    </div>

    @if (loading()) {
      <p class="muted">Loading free times…</p>
    } @else if (error()) {
      <p class="alert error">{{ error() }}</p>
    } @else if (slots().length === 0) {
      <p class="muted">No free times on this day. Try another day.</p>
    } @else {
      <div class="slots" role="listbox" aria-label="Free start times">
        @for (slot of slots(); track slot) {
          <button
            type="button"
            role="option"
            class="slot"
            [class.active]="slot === selected()"
            [attr.aria-selected]="slot === selected()"
            (click)="choose(slot)"
          >
            {{ slot | bizDate: 'HH:mm' }}
          </button>
        }
      </div>
    }
  `,
})
export class SlotPickerComponent {
  private readonly booking = inject(BookingService);

  readonly employeeId = input.required<number>();
  readonly serviceId = input.required<number>();
  /** The chosen start time, or null when the choice is cleared by changing day. */
  readonly picked = output<string | null>();

  protected readonly days = nextDays(14);
  protected readonly isoDay = isoDay;
  protected readonly selectedDay = signal(isoDay(this.days[0]));
  protected readonly slots = signal<string[]>([]);
  protected readonly selected = signal<string | null>(null);
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);

  constructor() {
    effect((onCleanup) => {
      const employeeId = this.employeeId();
      const serviceId = this.serviceId();
      const day = this.selectedDay();
      this.loading.set(true);
      this.error.set(null);
      this.selected.set(null);
      const sub = this.booking.availability(employeeId, serviceId, day).subscribe({
        next: (res) => {
          this.slots.set(res.slots);
          this.loading.set(false);
        },
        error: (err: unknown) => {
          this.error.set(toApiError(err).message);
          this.slots.set([]);
          this.loading.set(false);
        },
      });
      onCleanup(() => sub.unsubscribe());
    });
  }

  protected selectDay(day: Date): void {
    this.selectedDay.set(isoDay(day));
    this.picked.emit(null);
  }

  protected choose(slot: string): void {
    this.selected.set(slot);
    this.picked.emit(slot);
  }
}
