import { Component, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { toApiError } from '../../shared/api-error';

export function passwordsMatch(group: AbstractControl): ValidationErrors | null {
  const password = group.get('password')?.value as string;
  const confirmation = group.get('password_confirmation')?.value as string;
  return password && confirmation && password !== confirmation ? { mismatch: true } : null;
}

@Component({
  selector: 'app-register',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <section class="panel narrow">
      <h1>Create an account</h1>
      <p class="muted">See and manage all your bookings in one place.</p>
      <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
        <label>
          Name
          <input formControlName="name" autocomplete="name" />
          @if (fields()['name']) {
            <small class="field-error">{{ fields()['name'] }}</small>
          }
        </label>
        <label>
          Email
          <input formControlName="email" type="email" autocomplete="email" />
          @if (fields()['email']) {
            <small class="field-error">{{ fields()['email'] }}</small>
          }
        </label>
        <label>
          Password <span class="muted small">(at least 8 characters)</span>
          <input formControlName="password" type="password" autocomplete="new-password" />
          @if (fields()['password']) {
            <small class="field-error">{{ fields()['password'] }}</small>
          }
        </label>
        <label>
          Confirm password
          <input
            formControlName="password_confirmation"
            type="password"
            autocomplete="new-password"
          />
          @if (form.hasError('mismatch') && form.controls.password_confirmation.touched) {
            <small class="field-error">Passwords do not match.</small>
          }
        </label>
        @if (error()) {
          <p class="alert error" role="alert">{{ error() }}</p>
        }
        <button class="btn primary" type="submit" [disabled]="form.invalid || saving()">
          {{ saving() ? 'Creating…' : 'Create account' }}
        </button>
      </form>
      <p class="links"><a routerLink="/login">I already have an account</a></p>
    </section>
  `,
})
export class RegisterPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly fields = signal<Record<string, string>>({});
  protected readonly form = inject(FormBuilder).nonNullable.group(
    {
      name: ['', [Validators.required, Validators.maxLength(255)]],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(8)]],
      password_confirmation: ['', Validators.required],
    },
    { validators: passwordsMatch },
  );

  protected submit(): void {
    if (this.form.invalid) {
      return;
    }
    this.saving.set(true);
    this.error.set(null);
    this.fields.set({});
    this.auth.register(this.form.getRawValue()).subscribe({
      next: () => void this.router.navigateByUrl('/my/appointments'),
      error: (err: unknown) => {
        const apiError = toApiError(err);
        this.error.set(apiError.message);
        this.fields.set(apiError.fields);
        this.saving.set(false);
      },
    });
  }
}
