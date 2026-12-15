import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BookingService } from '../../core/booking.service';
import { Service } from '../../models';
import { toApiError } from '../../shared/api-error';
import { initials } from '../../shared/initials';
import { MoneyPipe } from '../../shared/money.pipe';

@Component({
  selector: 'app-services-list',
  imports: [RouterLink, MoneyPipe],
  template: `
    <section class="hero">
      <p class="eyebrow">Online booking</p>
      <h1>Book your next appointment</h1>
      <p class="lede">
        Choose a service, the person you'd like to see, and a time that is really free. No account
        needed.
      </p>
      <ol class="steps" aria-label="How booking works">
        <li>Pick a service</li>
        <li>Choose who</li>
        <li>Book a free time</li>
      </ol>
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
            <div class="service-top">
              <h2>{{ service.title }}</h2>
              <span class="price">{{ service.price_cents | money }}</span>
            </div>
            <p class="meta">
              <span class="chip">{{ service.duration_minutes }} min</span>
            </p>
            @if (service.employees?.length) {
              <div class="team" [attr.aria-label]="'Offered by ' + names(service)">
                <span class="team-faces" aria-hidden="true">
                  @for (person of service.employees!.slice(0, 3); track person.id) {
                    <span class="face">{{ initials(person.name) }}</span>
                  }
                </span>
                <span class="muted small">{{ teamLine(service) }}</span>
              </div>
            }
            <a class="btn primary" [routerLink]="['/services', service.id, 'employees']"
              >Book {{ service.title }}</a
            >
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

  protected readonly initials = initials;

  protected names(service: Service): string {
    return (service.employees ?? []).map((e) => e.name).join(', ');
  }

  protected teamLine(service: Service): string {
    const people = service.employees ?? [];
    return people.length === 1 ? `With ${people[0].name}` : `${people.length} people offer this`;
  }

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
