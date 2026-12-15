import { Component } from '@angular/core';

/**
 * The Schedula mark: a clock ring left open at the hour that is booked, with
 * a rose dot where the appointment starts. Wordmark set in Fraunces.
 */
@Component({
  selector: 'app-brand',
  template: `
    <span class="brand-lockup">
      <svg class="brand-mark" viewBox="0 0 32 32" aria-hidden="true">
        <rect width="32" height="32" rx="9" class="mark-tile" />
        <path d="M16 7.5a8.5 8.5 0 1 1-8.5 8.5" class="mark-ring" />
        <path d="M16 11v5l3.5 2.5" class="mark-hands" />
        <circle cx="7.5" cy="16" r="2.4" class="mark-dot" />
      </svg>
      <span class="brand-word">Schedula</span>
    </span>
  `,
})
export class BrandComponent {}
