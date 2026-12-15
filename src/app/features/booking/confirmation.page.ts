import { Component, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { BookingService } from '../../core/booking.service';
import { Appointment } from '../../models';
import { BizDatePipe } from '../../shared/biz-date.pipe';
import { toApiError } from '../../shared/api-error';
import { StatusBadgeComponent } from '../../shared/status-badge.component';

/**
 * Shows a booked appointment. Right after booking it comes from navigation
 * state; otherwise (a refresh or a shared link) the guest proves it is theirs
 * with the email they booked with.
 */
@Component({
  selector: 'app-confirmation',
  imports: [FormsModule, RouterLink, BizDatePipe, StatusBadgeComponent],
  template: `
    @if (appointment(); as a) {
      <section class="panel confirm">
        @if (justBooked) {
          <p class="success-mark" aria-hidden="true">✓</p>
          <h1>You're booked</h1>
          <p class="muted">A confirmation email is on its way to {{ a.email }}.</p>
        } @else {
          <h1>Your appointment</h1>
        }
        <dl class="details">
          <dt>Service</dt>
          <dd>{{ a.service?.title }}</dd>
          <dt>With</dt>
          <dd>{{ a.employee?.name }}</dd>
          <dt>When</dt>
          <dd>{{ a.starts_at | bizDate }} to {{ a.ends_at | bizDate: 'HH:mm' }}</dd>
          <dt>Status</dt>
          <dd><app-status-badge [status]="a.status" /></dd>
          <dt>Reference</dt>
          <dd class="mono">{{ a.uuid }}</dd>
        </dl>
        <p class="muted small">Keep the reference to look this booking up later.</p>
        <div class="actions">
          @if (auth.isAuthenticated()) {
            <a class="btn" routerLink="/my/appointments">My appointments</a>
          }
          <a class="btn primary" routerLink="/">Book another</a>
        </div>
      </section>
    } @else {
      <section class="panel narrow">
        <h1>Find your appointment</h1>
        <form (ngSubmit)="lookup()">
          <label>
            Email used for the booking
            <input name="email" type="email" [(ngModel)]="email" required autocomplete="email" />
          </label>
          @if (error()) {
            <p class="alert error" role="alert">{{ error() }}</p>
          }
          <button class="btn primary" type="submit" [disabled]="!email || loading()">
            Show it
          </button>
        </form>
      </section>
    }
  `,
})
export class ConfirmationPage {
  private readonly booking = inject(BookingService);
  protected readonly auth = inject(AuthService);

  readonly uuid = input.required<string>();
  protected readonly appointment = signal<Appointment | null>(null);
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly justBooked: boolean;
  protected email = '';

  constructor() {
    const state = inject(Router).getCurrentNavigation()?.extras.state as
      { appointment?: Appointment } | undefined;
    this.justBooked = !!state?.appointment;
    if (state?.appointment) {
      this.appointment.set(state.appointment);
    }
  }

  protected lookup(): void {
    this.loading.set(true);
    this.error.set(null);
    this.booking.lookup(this.uuid(), this.email.trim()).subscribe({
      next: (a) => {
        this.appointment.set(a);
        this.loading.set(false);
      },
      error: (err: unknown) => {
        const apiError = toApiError(err);
        this.error.set(
          apiError.message === 'Not found.' || apiError.message.startsWith('No query results')
            ? 'No appointment matches that reference and email.'
            : apiError.message,
        );
        this.loading.set(false);
      },
    });
  }
}
