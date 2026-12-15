import { formatDate } from '@angular/common';
import { Component, effect, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { AdminService, ScheduleInput } from '../../core/admin.service';
import { Employee, Schedule, ScheduleExclusion, WEEK_DAYS, WeekDay } from '../../models';
import { toApiError } from '../../shared/api-error';
import { BizDatePipe } from '../../shared/biz-date.pipe';

interface DayDraft {
  on: boolean;
  start: string;
  end: string;
}

/** Working hours (schedules) and time off (exclusions) for one employee. */
@Component({
  selector: 'app-employee-hours',
  imports: [FormsModule, RouterLink, BizDatePipe],
  template: `
    <a routerLink="/admin/employees" class="back">← Employees</a>
    <h1>{{ employee()?.name ?? 'Employee' }}: hours</h1>

    @if (error()) {
      <p class="alert error" role="alert">{{ error() }}</p>
    }

    <section class="panel">
      <h2>Working schedules</h2>
      @for (s of schedules(); track s.id) {
        <div class="schedule">
          <div class="row">
            <strong
              >{{ s.period_starts | bizDate: 'd MMM y' }} to
              {{ s.period_ends | bizDate: 'd MMM y' }}</strong
            >
            <button class="btn danger small" type="button" (click)="deleteSchedule(s)">
              Delete
            </button>
          </div>
          <ul class="week">
            @for (day of days; track day) {
              <li>
                <span class="dow">{{ day.slice(0, 3) }}</span>
                @if (s.days[day]; as h) {
                  <span class="hours"
                    >{{ h.starts_at.slice(0, 5) }}–{{ h.ends_at.slice(0, 5) }}</span
                  >
                } @else {
                  <span class="hours muted">off</span>
                }
              </li>
            }
          </ul>
        </div>
      } @empty {
        <p class="muted">No schedule yet, so no times can be booked with this person.</p>
      }

      <details>
        <summary>Add a schedule</summary>
        <form (ngSubmit)="addSchedule()" class="schedule-form">
          <div class="grid-2">
            <label>From <input type="date" name="from" [(ngModel)]="periodFrom" required /></label>
            <label>To <input type="date" name="to" [(ngModel)]="periodTo" required /></label>
          </div>
          @for (day of days; track day) {
            <div class="day-row">
              <label class="check">
                <input type="checkbox" [name]="day + '-on'" [(ngModel)]="draft[day].on" />
                {{ day }}
              </label>
              <input
                type="time"
                [name]="day + '-start'"
                [(ngModel)]="draft[day].start"
                [disabled]="!draft[day].on"
              />
              <input
                type="time"
                [name]="day + '-end'"
                [(ngModel)]="draft[day].end"
                [disabled]="!draft[day].on"
              />
            </div>
          }
          <button class="btn primary" type="submit" [disabled]="!periodFrom || !periodTo">
            Save schedule
          </button>
        </form>
      </details>
    </section>

    <section class="panel">
      <h2>Time off</h2>
      <ul class="list compact">
        @for (x of exclusions(); track x.id) {
          <li class="row">
            <span>{{ wallClock(x.starts_at) }} to {{ wallClock(x.ends_at) }}</span>
            <button class="btn danger small" type="button" (click)="deleteExclusion(x)">
              Remove
            </button>
          </li>
        } @empty {
          <li class="muted">No time off.</li>
        }
      </ul>
      <form (ngSubmit)="addExclusion()" class="grid-3">
        <label
          >From <input type="datetime-local" name="xfrom" [(ngModel)]="offFrom" required
        /></label>
        <label>To <input type="datetime-local" name="xto" [(ngModel)]="offTo" required /></label>
        <button class="btn primary" type="submit" [disabled]="!offFrom || !offTo">
          Add time off
        </button>
      </form>
    </section>
  `,
})
export class EmployeeHoursPage {
  private readonly admin = inject(AdminService);

  readonly id = input.required<string>();
  private readonly employeeId = () => Number(this.id());

  protected readonly days = WEEK_DAYS;

  /** Time off comes as the salon's wall clock ("2026-12-20 09:00:00", no zone): show it as is. */
  protected wallClock(value: string): string {
    return formatDate(value.replace(' ', 'T'), 'EEE d MMM y, HH:mm', 'en-US');
  }
  protected readonly employee = signal<Employee | null>(null);
  protected readonly schedules = signal<Schedule[]>([]);
  protected readonly exclusions = signal<ScheduleExclusion[]>([]);
  protected readonly error = signal<string | null>(null);

  protected periodFrom = '';
  protected periodTo = '';
  protected offFrom = '';
  protected offTo = '';
  protected draft: Record<WeekDay, DayDraft> = Object.fromEntries(
    WEEK_DAYS.map((d) => [d, { on: d !== 'sunday', start: '09:00', end: '17:00' }]),
  ) as Record<WeekDay, DayDraft>;

  constructor() {
    effect(() => {
      const id = this.employeeId();
      forkJoin([
        this.admin.employee(id),
        this.admin.schedules(id),
        this.admin.exclusions(id),
      ]).subscribe({
        next: ([employee, schedules, exclusions]) => {
          this.employee.set(employee);
          this.schedules.set(schedules);
          this.exclusions.set(exclusions);
        },
        error: (err: unknown) => this.error.set(toApiError(err).message),
      });
    });
  }

  protected addSchedule(): void {
    const input: ScheduleInput = { starts_at: this.periodFrom, ends_at: this.periodTo };
    for (const day of WEEK_DAYS) {
      const d = this.draft[day];
      input[`${day}_starts_at`] = d.on ? d.start : null;
      input[`${day}_ends_at`] = d.on ? d.end : null;
    }
    this.error.set(null);
    this.admin.createSchedule(this.employeeId(), input).subscribe({
      next: (s) => this.schedules.update((list) => [...list, s]),
      error: (err: unknown) => this.error.set(toApiError(err).message),
    });
  }

  protected deleteSchedule(s: Schedule): void {
    if (!confirm('Delete this schedule?')) {
      return;
    }
    this.admin.deleteSchedule(this.employeeId(), s.id).subscribe({
      next: () => this.schedules.update((list) => list.filter((x) => x.id !== s.id)),
      error: (err: unknown) => this.error.set(toApiError(err).message),
    });
  }

  protected addExclusion(): void {
    this.error.set(null);
    this.admin
      .createExclusion(this.employeeId(), {
        starts_at: this.offFrom.replace('T', ' '),
        ends_at: this.offTo.replace('T', ' '),
      })
      .subscribe({
        next: (x) => {
          this.exclusions.update((list) => [...list, x]);
          this.offFrom = '';
          this.offTo = '';
        },
        error: (err: unknown) => this.error.set(toApiError(err).message),
      });
  }

  protected deleteExclusion(x: ScheduleExclusion): void {
    this.admin.deleteExclusion(this.employeeId(), x.id).subscribe({
      next: () => this.exclusions.update((list) => list.filter((e) => e.id !== x.id)),
      error: (err: unknown) => this.error.set(toApiError(err).message),
    });
  }
}
