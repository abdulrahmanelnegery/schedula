import { Component, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AdminService } from '../../core/admin.service';
import { Stats } from '../../models';
import { toApiError } from '../../shared/api-error';

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink, DecimalPipe],
  template: `
    <h1>Dashboard</h1>
    @if (error()) {
      <p class="alert error">{{ error() }}</p>
    }
    @if (stats(); as s) {
      <div class="stats">
        <div class="stat">
          <span class="value">{{ s.today_count }}</span><span class="label">Today</span>
        </div>
        <div class="stat">
          <span class="value">{{ s.this_week_count }}</span><span class="label">This week</span>
        </div>
        <div class="stat">
          <span class="value">{{ s.this_week_revenue_cents / 100 | number: '1.2-2' }}</span>
          <span class="label">Revenue this week</span>
        </div>
        <a class="stat link" routerLink="/admin/appointments" [queryParams]="{ status: 'pending' }">
          <span class="value">{{ s.pending_count }}</span><span class="label"
            >Waiting for confirmation</span
          >
        </a>
      </div>

      <section class="panel">
        <h2>Busiest this month</h2>
        @if (s.busiest_employees_this_month.length === 0) {
          <p class="muted">No appointments this month yet.</p>
        } @else {
          <ol class="ranking">
            @for (e of s.busiest_employees_this_month; track e.id) {
              <li>
                <span>{{ e.name }}</span>
                <span class="bar" [style.width.%]="(e.appointment_count / max(s)) * 100"></span>
                <strong>{{ e.appointment_count }}</strong>
              </li>
            }
          </ol>
        }
      </section>
    } @else if (!error()) {
      <p class="muted">Loading…</p>
    }
  `,
})
export class DashboardPage {
  protected readonly stats = signal<Stats | null>(null);
  protected readonly error = signal<string | null>(null);

  constructor() {
    inject(AdminService)
      .stats()
      .subscribe({
        next: (s) => this.stats.set(s),
        error: (err: unknown) => this.error.set(toApiError(err).message),
      });
  }

  protected max(s: Stats): number {
    return Math.max(1, ...s.busiest_employees_this_month.map((e) => e.appointment_count));
  }
}
