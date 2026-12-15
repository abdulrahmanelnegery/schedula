import { Component, effect, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { AuthService } from '../../core/auth.service';
import { BookingService } from '../../core/booking.service';
import { Employee, Service } from '../../models';
import { BizDatePipe } from '../../shared/biz-date.pipe';
import { toApiError } from '../../shared/api-error';
import { SlotPickerComponent } from '../../shared/slot-picker.component';
import { MoneyPipe } from '../../shared/money.pipe';

@Component({
  selector: 'app-book',
  imports: [ReactiveFormsModule, RouterLink, SlotPickerComponent, BizDatePipe, MoneyPipe],
  template: `
    <a [routerLink]="['/services', serviceId(), 'employees']" class="back">← Choose someone else</a>
    @if (service() && employee()) {
      <h1>{{ service()!.title }} with {{ employee()!.name }}</h1>
      <p class="muted">
        {{ service()!.duration_minutes }} min · {{ service()!.price_cents | money }}
      </p>
    } @else if (loadError()) {
      <p class="alert error">{{ loadError() }}</p>
    }

    <section class="panel">
      <h2>1. Pick a time</h2>
      <app-slot-picker
        [employeeId]="employeeId()"
        [serviceId]="serviceId()"
        (picked)="slot.set($event)"
      />
    </section>

    <section class="panel">
      <h2>2. Your details</h2>
      <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
        <label>
          Name
          <input formControlName="name" autocomplete="name" />
          @if (fieldError('name'); as msg) {
            <small class="field-error">{{ msg }}</small>
          }
        </label>
        <label>
          Email
          <input formControlName="email" type="email" autocomplete="email" />
          @if (fieldError('email'); as msg) {
            <small class="field-error">{{ msg }}</small>
          }
        </label>

        @if (error()) {
          <p class="alert error" role="alert">{{ error() }}</p>
        }

        <button class="btn primary" type="submit" [disabled]="!slot() || form.invalid || saving()">
          @if (slot(); as s) {
            {{ saving() ? 'Booking…' : 'Book ' + (s | bizDate: 'EEE d MMM, HH:mm') }}
          } @else {
            Pick a time first
          }
        </button>
      </form>
    </section>
  `,
})
export class BookPage {
  private readonly booking = inject(BookingService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);

  readonly empId = input.required<string>();
  readonly svcId = input.required<string>();
  protected readonly employeeId = () => Number(this.empId());
  protected readonly serviceId = () => Number(this.svcId());

  protected readonly service = signal<Service | null>(null);
  protected readonly employee = signal<Employee | null>(null);
  protected readonly slot = signal<string | null>(null);
  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly loadError = signal<string | null>(null);
  private readonly serverFields = signal<Record<string, string>>({});

  protected readonly form = this.fb.nonNullable.group({
    name: [this.auth.currentUser()?.name ?? '', [Validators.required, Validators.maxLength(255)]],
    email: [this.auth.currentUser()?.email ?? '', [Validators.required, Validators.email]],
  });

  constructor() {
    effect(() => {
      forkJoin([
        this.booking.service(this.serviceId()),
        this.booking.employee(this.employeeId()),
      ]).subscribe({
        next: ([service, employee]) => {
          this.service.set(service);
          this.employee.set(employee);
        },
        error: (err: unknown) => this.loadError.set(toApiError(err).message),
      });
    });
  }

  protected fieldError(field: 'name' | 'email'): string | null {
    const control = this.form.controls[field];
    if (this.serverFields()[field]) {
      return this.serverFields()[field];
    }
    if (!control.touched || control.valid) {
      return null;
    }
    if (control.hasError('required')) {
      return 'Required.';
    }
    return field === 'email' ? 'Enter a valid email.' : 'Too long.';
  }

  protected submit(): void {
    this.form.markAllAsTouched();
    const startsAt = this.slot();
    if (!startsAt || this.form.invalid) {
      return;
    }
    this.saving.set(true);
    this.error.set(null);
    this.serverFields.set({});
    const { name, email } = this.form.getRawValue();
    this.booking
      .book({
        employee_id: this.employeeId(),
        service_id: this.serviceId(),
        starts_at: startsAt,
        name,
        email,
      })
      .subscribe({
        next: (appointment) => {
          void this.router.navigate(['/confirmation', appointment.uuid], {
            state: { appointment },
          });
        },
        error: (err: unknown) => {
          const apiError = toApiError(err);
          this.error.set(apiError.message);
          this.serverFields.set(apiError.fields);
          this.saving.set(false);
        },
      });
  }
}
