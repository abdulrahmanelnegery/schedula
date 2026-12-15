import { Component, OnInit, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { toApiError } from '../../shared/api-error';
import { passwordsMatch } from './register.page';

/** Opened from the emailed link: /reset-password?token=...&email=... */
@Component({
  selector: 'app-reset-password',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <section class="panel narrow">
      <h1>Choose a new password</h1>
      @if (done()) {
        <p class="alert success" role="status">
          Your password is changed. You were signed out on other devices.
        </p>
        <p class="links"><a routerLink="/login">Sign in</a></p>
      } @else if (!token()) {
        <p class="alert error">This link is incomplete. Ask for a new one.</p>
        <p class="links"><a routerLink="/forgot-password">Send a new link</a></p>
      } @else {
        <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
          <label>
            Email
            <input formControlName="email" type="email" autocomplete="email" />
          </label>
          <label>
            New password <span class="muted small">(at least 8 characters)</span>
            <input formControlName="password" type="password" autocomplete="new-password" />
          </label>
          <label>
            Confirm new password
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
            {{ saving() ? 'Saving…' : 'Save password' }}
          </button>
        </form>
      }
    </section>
  `,
})
export class ResetPasswordPage implements OnInit {
  private readonly auth = inject(AuthService);

  readonly token = input<string>();
  readonly email = input<string>();

  protected readonly saving = signal(false);
  protected readonly done = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly form = inject(FormBuilder).nonNullable.group(
    {
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(8)]],
      password_confirmation: ['', Validators.required],
    },
    { validators: passwordsMatch },
  );

  ngOnInit(): void {
    this.form.controls.email.setValue(this.email() ?? '');
  }

  protected submit(): void {
    const token = this.token();
    if (!token || this.form.invalid) {
      return;
    }
    this.saving.set(true);
    this.error.set(null);
    this.auth.resetPassword({ token, ...this.form.getRawValue() }).subscribe({
      next: () => {
        this.auth.clearSession();
        this.done.set(true);
      },
      error: (err: unknown) => {
        this.error.set(toApiError(err).message);
        this.saving.set(false);
      },
    });
  }
}
