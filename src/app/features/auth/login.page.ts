import { Component, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { toApiError } from '../../shared/api-error';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <section class="panel narrow">
      <h1>Sign in</h1>
      <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
        <label>
          Email
          <input formControlName="email" type="email" autocomplete="email" />
        </label>
        <label>
          Password
          <input formControlName="password" type="password" autocomplete="current-password" />
        </label>
        @if (error()) {
          <p class="alert error" role="alert">{{ error() }}</p>
        }
        <button class="btn primary" type="submit" [disabled]="form.invalid || saving()">
          {{ saving() ? 'Signing in…' : 'Sign in' }}
        </button>
      </form>
      <p class="links">
        <a routerLink="/forgot-password">Forgot your password?</a>
        <a routerLink="/register">Create an account</a>
      </p>
    </section>
  `,
})
export class LoginPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  /** Where to go after signing in (?returnUrl=...). Only same-app paths are followed. */
  readonly returnUrl = input<string>();

  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly form = inject(FormBuilder).nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });

  protected submit(): void {
    if (this.form.invalid) {
      return;
    }
    this.saving.set(true);
    this.error.set(null);
    const { email, password } = this.form.getRawValue();
    this.auth.login(email, password).subscribe({
      next: ({ user }) => {
        const target = safeReturnUrl(this.returnUrl()) ?? (user.is_admin ? '/admin' : '/');
        void this.router.navigateByUrl(target);
      },
      error: (err: unknown) => {
        this.error.set(toApiError(err).message);
        this.saving.set(false);
      },
    });
  }
}

/** Accept only an in-app path, so a crafted link cannot send users to another site. */
export function safeReturnUrl(url: string | undefined): string | null {
  return url && url.startsWith('/') && !url.startsWith('//') && !url.startsWith('/\\') ? url : null;
}
