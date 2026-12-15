import { Component, inject, input, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AdminService } from '../../core/admin.service';
import { APPOINTMENT_STATUSES, Appointment, AppointmentStatus, Employee } from '../../models';
import { BizDatePipe } from '../../shared/biz-date.pipe';
import { toApiError } from '../../shared/api-error';
import { StatusBadgeComponent } from '../../shared/status-badge.component';

@Component({
  selector: 'app-admin-appointments',
  imports: [FormsModule, BizDatePipe, StatusBadgeComponent],
  template: `
    <h1>Appointments</h1>
    <form class="filters" (ngSubmit)="load(1)">
      <label>
        Status
        <select name="status" [(ngModel)]="filterStatus" (ngModelChange)="load(1)">
          <option value="">All</option>
          @for (s of statuses; track s) {
            <option [value]="s">
              {{ (s.charAt(0).toUpperCase() + s.slice(1)).replace('_', ' ') }}
            </option>
          }
        </select>
      </label>
      <label>
        Employee
        <select name="employee" [(ngModel)]="filterEmployee" (ngModelChange)="load(1)">
          <option [ngValue]="null">All</option>
          @for (e of employees(); track e.id) {
            <option [ngValue]="e.id">{{ e.name }}</option>
          }
        </select>
      </label>
      <label>
        Date
        <input type="date" name="date" [(ngModel)]="filterDate" (ngModelChange)="load(1)" />
      </label>
    </form>

    @if (error()) {
      <p class="alert error" role="alert">{{ error() }}</p>
    }

    @if (loading()) {
      <p class="muted">Loading…</p>
    } @else if (appointments().length === 0) {
      <p class="muted">No appointments match these filters.</p>
    } @else {
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>When</th>
              <th>Customer</th>
              <th>Service</th>
              <th>Employee</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            @for (a of appointments(); track a) {
              <tr>
                <td>{{ a.starts_at | bizDate: 'EEE d MMM, HH:mm' }}</td>
                <td>
                  {{ a.name }}<br /><span class="muted small">{{ a.email }}</span>
                </td>
                <td>{{ a.service?.title }}</td>
                <td>{{ a.employee?.name }}</td>
                <td>
                  <div class="status-cell">
                    <app-status-badge [status]="a.status" />
                    <select
                      [attr.aria-label]="'Change status for ' + a.name"
                      [ngModel]="a.status"
                      (ngModelChange)="changeStatus(a, $event)"
                      [disabled]="saving() === a.uuid"
                    >
                      @for (s of statuses; track s) {
                        <option [value]="s">
                          {{ (s.charAt(0).toUpperCase() + s.slice(1)).replace('_', ' ') }}
                        </option>
                      }
                    </select>
                  </div>
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
      <nav class="pager" aria-label="Pages">
        <button class="btn" type="button" [disabled]="page() <= 1" (click)="load(page() - 1)">
          Previous
        </button>
        <span>Page {{ page() }} of {{ lastPage() }} · {{ total() }} total</span>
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
  `,
})
export class AdminAppointmentsPage implements OnInit {
  private readonly admin = inject(AdminService);

  /** Optional ?status= from the dashboard's "waiting" card. */
  readonly status = input<string>();

  protected readonly statuses = APPOINTMENT_STATUSES;
  protected readonly appointments = signal<Appointment[]>([]);
  protected readonly employees = signal<Employee[]>([]);
  protected readonly page = signal(1);
  protected readonly lastPage = signal(1);
  protected readonly total = signal(0);
  protected readonly loading = signal(true);
  protected readonly saving = signal<string | null>(null);
  protected readonly error = signal<string | null>(null);

  protected filterStatus = '';
  protected filterEmployee: number | null = null;
  protected filterDate = '';

  ngOnInit(): void {
    this.filterStatus = this.status() ?? '';
    this.admin.employees().subscribe((list) => this.employees.set(list));
    this.load(1);
  }

  protected load(page: number): void {
    this.loading.set(true);
    this.error.set(null);
    this.admin
      .appointments({
        status: this.filterStatus,
        employee_id: this.filterEmployee,
        date: this.filterDate,
        page,
      })
      .subscribe({
        next: (res) => {
          this.appointments.set(res.data);
          this.page.set(res.meta.current_page);
          this.lastPage.set(res.meta.last_page);
          this.total.set(res.meta.total);
          this.loading.set(false);
        },
        error: (err: unknown) => {
          this.error.set(toApiError(err).message);
          this.loading.set(false);
        },
      });
  }

  protected changeStatus(a: Appointment, status: AppointmentStatus): void {
    if (status === a.status) {
      return;
    }
    if (
      status === 'canceled' &&
      !confirm(`Cancel ${a.name}'s appointment? They will get an email.`)
    ) {
      this.resetRow(a);
      return;
    }
    this.saving.set(a.uuid);
    this.admin.setStatus(a.uuid, status).subscribe({
      next: (updated) => {
        this.appointments.update((list) =>
          list.map((x) => (x.uuid === updated.uuid ? { ...x, ...updated } : x)),
        );
        this.saving.set(null);
      },
      error: (err: unknown) => {
        this.error.set(toApiError(err).message);
        this.resetRow(a);
        this.saving.set(null);
      },
    });
  }

  /**
   * Put the row's select back on its saved status. Rows are tracked by object, so a new
   * object re-creates the row and its select shows the saved status again. (Tracking by
   * uuid kept the old select, which went on showing the status that was refused.)
   */
  private resetRow(a: Appointment): void {
    this.appointments.update((list) => list.map((x) => (x.uuid === a.uuid ? { ...x } : x)));
  }
}
