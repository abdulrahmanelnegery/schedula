import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';

/** Guests enter their booking reference to reach the confirmation page. */
@Component({
  selector: 'app-lookup',
  imports: [FormsModule],
  template: `
    <section class="panel narrow">
      <h1>Find a booking</h1>
      <p class="muted">Use the reference from your confirmation email.</p>
      <form (ngSubmit)="go()">
        <label>
          Booking reference
          <input name="reference" [(ngModel)]="reference" required class="mono" />
        </label>
        <button class="btn primary" type="submit" [disabled]="!reference.trim()">Continue</button>
      </form>
    </section>
  `,
})
export class LookupPage {
  private readonly router = inject(Router);
  protected reference = '';

  protected go(): void {
    void this.router.navigate(['/confirmation', this.reference.trim()]);
  }
}
