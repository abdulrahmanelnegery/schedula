import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BookingService } from '../../core/booking.service';
import { Service } from '../../models';
import { toApiError } from '../../shared/api-error';

@Component({
  selector: 'app-services-list',
  imports: [RouterLink],
  template: `
    <section class="hero">
      <h1>Book an appointment</h1>
      <p>Pick a service, choose who you'd like to see, and grab a free time. No account needed.</p>
    </section>

    @if (loading()) {
      <p class="muted">Loading services…</p>
    } @else if (error()) {
      <p class="alert error">{{ error() }}</p>
    } @else if (services().length === 0) {
      <p class="muted">No services are available yet.</p>
    } @else {
      <ul class="card-grid">
        @for (service of services(); track service.id) {
          <li class="card service-card">
            <h2>{{ service.title }}</h2>
            <p class="meta">
              <span>{{ service.duration_minutes }} min</span>
              <span class="price">{{ service.price_formatted }}</span>
            </p>
            <a class="btn primary" [routerLink]="['/services', service.id, 'employees']">Book</a>
          </li>
        }
      </ul>
    }
  `,
})
export class ServicesListPage {
  private readonly booking = inject(BookingService);
  protected readonly services = signal<Service[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);

  constructor() {
    this.booking.services().subscribe({
      next: (services) => {
        this.services.set(services);
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.error.set(toApiError(err).message);
        this.loading.set(false);
      },
    });
  }
}
