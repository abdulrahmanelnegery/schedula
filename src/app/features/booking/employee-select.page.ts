import { Component, effect, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { BookingService } from '../../core/booking.service';
import { Employee, Service } from '../../models';
import { toApiError } from '../../shared/api-error';

@Component({
  selector: 'app-employee-select',
  imports: [RouterLink],
  template: `
    <a routerLink="/" class="back">← All services</a>
    @if (service(); as svc) {
      <h1>Who would you like for {{ svc.title }}?</h1>
      <p class="muted">{{ svc.duration_minutes }} min · {{ svc.price_formatted }}</p>
    }

    @if (loading()) {
      <p class="muted">Loading…</p>
    } @else if (error()) {
      <p class="alert error">{{ error() }}</p>
    } @else if (employees().length === 0) {
      <p class="muted">Nobody offers this service right now.</p>
    } @else {
      <ul class="card-grid">
        @for (employee of employees(); track employee.id) {
          <li class="card employee-card">
            <span class="avatar" aria-hidden="true">
              @if (employee.profile_photo_url) {
                <img [src]="employee.profile_photo_url" alt="" />
              } @else {
                {{ initials(employee.name) }}
              }
            </span>
            <h2>{{ employee.name }}</h2>
            <a class="btn primary" [routerLink]="['/book', employee.id, serviceId()]">See times</a>
          </li>
        }
      </ul>
    }
  `,
})
export class EmployeeSelectPage {
  private readonly booking = inject(BookingService);

  /** Route param :id (bound by withComponentInputBinding). */
  readonly id = input.required<string>();
  protected readonly serviceId = () => Number(this.id());

  protected readonly service = signal<Service | null>(null);
  protected readonly employees = signal<Employee[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);

  constructor() {
    effect(() => {
      const serviceId = this.serviceId();
      this.loading.set(true);
      forkJoin([this.booking.service(serviceId), this.booking.employees(serviceId)]).subscribe({
        next: ([service, employees]) => {
          this.service.set(service);
          this.employees.set(employees);
          this.loading.set(false);
        },
        error: (err: unknown) => {
          this.error.set(toApiError(err).message);
          this.loading.set(false);
        },
      });
    });
  }

  protected initials(name: string): string {
    return name
      .split(/\s+/)
      .map((part) => part[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();
  }
}
