import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { toApiError } from '../../shared/api-error';

@Component({
  selector: 'app-forgot-password',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <section class="panel narrow">
      <h1>Reset your password</h1>
      @if (sent()) {
        <p class="alert success" role="status">{{ sent() }}</p>
        <p class="links"><a routerLink="/login">Back to sign in</a></p>
      } @else {
        <p class="muted">We'll email you a link to set a new password.</p>
        <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
          <label>
            Email
            <input formControlName="email" type="email" autocomplete="email" />
          </label>
          @if (error()) {
            <p class="alert error" role="alert">{{ error() }}</p>
          }
          <button class="btn primary" type="submit" [disabled]="form.invalid || saving()">
            {{ saving() ? 'Sending…' : 'Send reset link' }}
          </button>
        </form>
      }
    </section>
  `,
})
export class ForgotPasswordPage {
  private readonly auth = inject(AuthService);
  protected readonly saving = signal(false);
  protected readonly sent = signal<string | null>(null);
  protected readonly error = signal<string | null>(null);
  protected readonly form = inject(FormBuilder).nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
  });

  protected submit(): void {
    this.saving.set(true);
    this.error.set(null);
    this.auth.forgotPassword(this.form.getRawValue().email).subscribe({
      next: (res) => this.sent.set(res.message),
      error: (err: unknown) => {
        this.error.set(toApiError(err).message);
        this.saving.set(false);
      },
    });
  }
}
